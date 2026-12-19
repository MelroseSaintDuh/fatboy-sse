"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";
import { v2 as cloudinary } from "cloudinary";
import { z } from "zod";
import { AuthError, logActivity, loginUser, logoutUser, requireActionPermission } from "@/lib/auth";
import { RESOURCES } from "@/lib/admin-resources";
import { validateResourceInput } from "@/lib/resource-validation";
import { one, query } from "@/lib/db";
import { getSiteSettings } from "@/lib/repository";
import { bookingStatusSchema, emailSchema, userCreateSchema } from "@/lib/validation";
import { ROLE_LABEL, isRole } from "@/lib/permissions";
import { isCloudinaryConfigured } from "@/lib/storage";
import { slugify } from "@/lib/slug";
import { YOUTUBE_CHANNEL_ID } from "@/lib/constants";
import type { AdminUser, MediaAsset, SeoSettings } from "@/lib/types";

export interface ActionState {
  ok: boolean;
  message?: string;
  error?: string;
  errors?: Record<string, string>;
}

function str(formData: FormData, key: string): string {
  const v = formData.get(key);
  return typeof v === "string" ? v : "";
}

function revalidateSite() {
  try {
    revalidatePath("/", "layout");
  } catch {
    /* revalidation is best-effort; pages are dynamic */
  }
}

function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : "Something went wrong.";
}

/* --------------------------------- auth ---------------------------------- */

export async function loginAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const email = str(formData, "email").trim().toLowerCase();
  const password = str(formData, "password");
  const result = await loginUser({ email, password });
  if (!result.ok) return { ok: false, error: result.error };
  redirect("/admin");
}

export async function logoutAction(): Promise<void> {
  await logoutUser();
  redirect("/admin/login");
}

/* ------------------------------ generic resources ------------------------ */

export async function saveResourceAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const resourceKey = str(formData, "__resource");
  const id = str(formData, "__id");
  const resource = RESOURCES[resourceKey];
  if (!resource) return { ok: false, error: "Unknown module." };

  let user: AdminUser;
  try {
    user = await requireActionPermission(resource.writePermission);
  } catch (err) {
    return { ok: false, error: err instanceof AuthError ? err.message : "Not allowed." };
  }

  const raw: Record<string, unknown> = {};
  for (const field of resource.fields) {
    raw[field.name] = field.type === "checkbox" ? formData.get(field.name) === "on" : str(formData, field.name);
  }
  const parsed = validateResourceInput(resource, raw);
  if (!parsed.success || !parsed.data) {
    return { ok: false, error: "Please fix the highlighted fields.", errors: parsed.errors || {} };
  }

  const data = parsed.data;
  // Guard: never let a release select be empty on tracks.
  const cols = resource.fields.map((f) => f.name);
  const values = cols.map((c) => data[c] ?? null);
  let savedId = id;

  try {
    if (id) {
      if (!/^[0-9a-f-]{36}$/i.test(id)) return { ok: false, error: "Invalid record ID." };
      const setSql = cols.map((c, i) => `${c} = $${i + 1}`).join(", ");
      const row = await one<{ id: string }>(`update ${resource.table} set ${setSql}, updated_at = now() where id = $${cols.length + 1} returning id`, [...values, id]);
      if (!row) return { ok: false, error: "That record no longer exists." };
      await logActivity({ actor: user, action: `${resource.key}_update`, entityType: resource.key, entityId: id, summary: `Updated ${resource.singular.toLowerCase()} “${String(data[resource.titleField] ?? id).slice(0, 120)}”` });
    } else {
      const placeholders = cols.map((_, i) => `$${i + 1}`).join(", ");
      const row = await one<{ id: string }>(`insert into ${resource.table} (${cols.join(", ")}) values (${placeholders}) returning id`, values);
      if (!row) return { ok: false, error: "The record could not be created." };
      savedId = row.id;
      await logActivity({ actor: user, action: `${resource.key}_create`, entityType: resource.key, entityId: row.id, summary: `Created ${resource.singular.toLowerCase()} “${String(data[resource.titleField] ?? row.id).slice(0, 120)}”` });
    }
  } catch (err) {
    const pgErr = err as { code?: string; detail?: string };
    if (pgErr.code === "23505") {
      return { ok: false, error: "That value is already used by another record.", errors: { slug: "This slug is already in use. Choose a different one." } };
    }
    if (pgErr.code === "23503") {
      return { ok: false, error: "A linked record (for example the selected release) does not exist.", errors: { release_id: "Choose an existing release." } };
    }
    console.error("[admin] save failed:", pgErr.code, pgErr.detail || errorMessage(err));
    return { ok: false, error: "The record could not be saved. Check the fields and try again." };
  }

  revalidateSite();
  if (!id && savedId) redirect(`/admin/${resource.key}/${savedId}?saved=1`);
  return { ok: true, message: "Changes saved." };
}

export async function deleteResourceAction(formData: FormData): Promise<void> {
  const resourceKey = str(formData, "resource");
  const id = str(formData, "id");
  const resource = RESOURCES[resourceKey];
  if (!resource) redirect("/admin");
  let user: AdminUser;
  try {
    user = await requireActionPermission(resource.writePermission);
  } catch {
    redirect(`/admin/${resource.key}?error=Not+allowed`);
  }
  if (!/^[0-9a-f-]{36}$/i.test(id)) redirect(`/admin/${resource.key}?error=Invalid+record`);
  try {
    const deleted = await one<{ id: string }>(`delete from ${resource.table} where id = $1 returning id`, [id]);
    if (deleted) {
      await logActivity({ actor: user, action: `${resource.key}_delete`, entityType: resource.key, entityId: id, summary: `Deleted ${resource.singular.toLowerCase()} ${id}` });
    }
  } catch (err) {
    console.error("[admin] delete failed:", errorMessage(err));
    redirect(`/admin/${resource.key}?error=The+record+could+not+be+deleted`);
  }
  revalidateSite();
  redirect(`/admin/${resource.key}?deleted=1`);
}

/* ------------------------------- bookings -------------------------------- */

export async function updateBookingAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  let user: AdminUser;
  try {
    user = await requireActionPermission("bookings:write");
  } catch (err) {
    return { ok: false, error: err instanceof AuthError ? err.message : "Not allowed." };
  }
  const id = str(formData, "id");
  if (!/^[0-9a-f-]{36}$/i.test(id)) return { ok: false, error: "Invalid booking." };
  const parsed = bookingStatusSchema.safeParse({ status: str(formData, "status"), internal_notes: str(formData, "internal_notes") });
  if (!parsed.success) {
    const errors: Record<string, string> = {};
    for (const issue of parsed.error.issues) errors[String(issue.path[0] ?? "form")] = issue.message;
    return { ok: false, error: "Choose a valid status.", errors };
  }
  try {
    const row = await one<{ reference: string }>("update bookings set status = $1, internal_notes = $2, updated_at = now() where id = $3 returning reference", [parsed.data.status, parsed.data.internal_notes || null, id]);
    if (!row) return { ok: false, error: "That booking no longer exists." };
    await logActivity({ actor: user, action: "booking_update", entityType: "booking", entityId: id, summary: `Booking ${row.reference} set to ${parsed.data.status}`, meta: { status: parsed.data.status } });
  } catch (err) {
    console.error("[admin] booking update failed:", errorMessage(err));
    return { ok: false, error: "The booking could not be updated." };
  }
  revalidateSite();
  return { ok: true, message: "Booking updated." };
}

/* ------------------------------ site settings ---------------------------- */

const slideSchema = z.object({
  image: z.string().trim().url("Each slide needs an image URL.").refine((u) => /^https?:\/\//i.test(u) || u.startsWith("/"), "Image must be an http(s) URL or a site path."),
  alt: z.string().trim().min(2, "Each slide needs alt text.").max(240),
  kicker: z.string().trim().min(1, "Each slide needs a kicker.").max(60),
  line: z.string().trim().min(1, "Each slide needs a headline line.").max(80),
});

const socialLinkSchema = z.object({
  platform: z.string().trim().min(2).max(40),
  handle: z.string().trim().min(1).max(80),
  url: z.string().trim().url("Each social link needs a full URL.").refine((u) => /^https:\/\//i.test(u), "Social links must use https://."),
  note: z.string().trim().max(80).optional().default(""),
});

function parseJsonField(value: string): { ok: true; value: unknown } | { ok: false } {
  try { return { ok: true, value: JSON.parse(value) }; } catch { return { ok: false }; }
}

const settingsSchema = z.object({
  name: z.string().trim().min(2).max(80),
  tagline: z.string().trim().min(2).max(160),
  heroKicker: z.string().trim().min(2).max(80),
  heroLine: z.string().trim().min(2).max(120),
  featuredReleaseSlug: z.string().trim().max(120),
  featuredVideoSlug: z.string().trim().max(120),
  featuredVideoId: z.string().trim().max(20),
  bookingNotificationEmail: z.preprocess((v) => (typeof v === "string" && v.trim() === "" ? undefined : v), emailSchema.optional()),
  bioShort: z.string().trim().min(20).max(800),
  bioLong: z.string().trim().min(40).max(7000),
  pressBio: z.string().trim().min(40).max(4000),
  pressBioStatus: z.enum(["pending_owner_approval", "approved"]),
  bookingIntro: z.string().trim().min(10).max(800),
  bookingResponseNote: z.string().trim().min(5).max(400),
});

export async function saveSiteSettingsAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  let user: AdminUser;
  try {
    user = await requireActionPermission("settings:write");
  } catch (err) {
    return { ok: false, error: err instanceof AuthError ? err.message : "Not allowed." };
  }
  const parsed = settingsSchema.safeParse({
    name: str(formData, "name"), tagline: str(formData, "tagline"), heroKicker: str(formData, "heroKicker"),
    heroLine: str(formData, "heroLine"), featuredReleaseSlug: str(formData, "featuredReleaseSlug"),
    featuredVideoSlug: str(formData, "featuredVideoSlug"), featuredVideoId: str(formData, "featuredVideoId"),
    bookingNotificationEmail: str(formData, "bookingNotificationEmail"), bioShort: str(formData, "bioShort"),
    bioLong: str(formData, "bioLong"), pressBio: str(formData, "pressBio"), pressBioStatus: str(formData, "pressBioStatus"),
    bookingIntro: str(formData, "bookingIntro"), bookingResponseNote: str(formData, "bookingResponseNote"),
  });
  const errors: Record<string, string> = {};
  if (!parsed.success) {
    for (const issue of parsed.error.issues) if (!errors[String(issue.path[0] ?? "form")]) errors[String(issue.path[0] ?? "form")] = issue.message;
  }

  const slidesParsed = parseJsonField(str(formData, "heroSlides"));
  const slides = slidesParsed.ok ? slideSchema.array().min(1, "Add at least one hero slide.").max(6, "Use at most six hero slides.").safeParse(slidesParsed.value) : null;
  if (!slides || !slides.success) errors.heroSlides = slidesParsed.ok ? (slides?.error.issues[0]?.message || "Check the hero slides.") : "Hero slides must be valid JSON.";

  const socialParsed = parseJsonField(str(formData, "socialLinks"));
  const social = socialParsed.ok ? socialLinkSchema.array().min(1, "Add at least one social link.").max(14, "Use at most fourteen social links.").safeParse(socialParsed.value) : null;
  if (!social || !social.success) errors.socialLinks = socialParsed.ok ? (social?.error.issues[0]?.message || "Check the social links.") : "Social links must be valid JSON.";

  if (!parsed.success || !slides?.success || !social?.success) {
    return { ok: false, error: "Please fix the highlighted fields.", errors };
  }

  try {
    const current = await getSiteSettings();
    const next = {
      ...current,
      ...parsed.data,
      bookingNotificationEmail: parsed.data.bookingNotificationEmail || "",
      heroSlides: slides.data,
      socialLinks: social.data.map((s) => ({ ...s, note: s.note || undefined })),
    };
    await query(
      "insert into site_settings(key, value, updated_at) values ('site', $1::jsonb, now()) on conflict (key) do update set value = excluded.value, updated_at = now()",
      [JSON.stringify(next)]
    );
    await logActivity({ actor: user, action: "settings_update", entityType: "settings", summary: "Updated site settings, homepage content and social links" });
  } catch (err) {
    console.error("[admin] settings save failed:", errorMessage(err));
    return { ok: false, error: "Settings could not be saved." };
  }
  revalidateSite();
  return { ok: true, message: "Site settings saved and live." };
}

/* ---------------------------------- SEO ---------------------------------- */

const seoSettingsSchema = z.object({
  defaultTitle: z.string().trim().min(5).max(160),
  titleTemplate: z.string().trim().min(3).max(80),
  defaultDescription: z.string().trim().min(30).max(320),
  keywords: z.string().trim().max(500),
  ogImageUrl: z.string().trim().url("Enter a valid Open Graph image URL.").refine((u) => /^https?:\/\//i.test(u), "Use an http(s) URL."),
  twitterHandle: z.string().trim().max(40),
});

export async function saveSeoAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  let user: AdminUser;
  try {
    user = await requireActionPermission("seo:write");
  } catch (err) {
    return { ok: false, error: err instanceof AuthError ? err.message : "Not allowed." };
  }
  const parsed = seoSettingsSchema.safeParse({
    defaultTitle: str(formData, "defaultTitle"), titleTemplate: str(formData, "titleTemplate"),
    defaultDescription: str(formData, "defaultDescription"), keywords: str(formData, "keywords"),
    ogImageUrl: str(formData, "ogImageUrl"), twitterHandle: str(formData, "twitterHandle"),
  });
  const errors: Record<string, string> = {};
  if (!parsed.success) {
    for (const issue of parsed.error.issues) if (!errors[String(issue.path[0] ?? "form")]) errors[String(issue.path[0] ?? "form")] = issue.message;
  }

  // Collect page overrides: keys look like title__/music or description__/story.
  const pages = new Map<string, { title?: string; description?: string; og_image_url?: string; keywords?: string; noindex?: boolean }>();
  for (const [key] of formData.entries()) {
    const m = key.match(/^(title|description|og_image_url|keywords|noindex)__(.+)$/);
    if (!m) continue;
    const path = m[2];
    if (!/^\/[a-z0-9\-/]*$/i.test(path) || path.length > 120) continue;
    const entry = pages.get(path) || {};
    if (m[1] === "noindex") entry.noindex = true;
    else (entry as Record<string, string>)[m[1]] = str(formData, key).trim();
    pages.set(path, entry);
  }

  for (const [path, entry] of pages) {
    if (entry.title && entry.title.length > 120) errors[`title__${path}`] = "Keep page titles under 120 characters.";
    if (entry.description && entry.description.length > 320) errors[`description__${path}`] = "Keep page descriptions under 320 characters.";
    if (entry.og_image_url && !/^https?:\/\//i.test(entry.og_image_url)) errors[`og_image_url__${path}`] = "Enter an http(s) image URL.";
  }
  if (!parsed.success || Object.keys(errors).length > 0) {
    return { ok: false, error: "Please fix the highlighted fields.", errors };
  }

  try {
    const next: SeoSettings = parsed.data;
    await query(
      "insert into site_settings(key, value, updated_at) values ('seo', $1::jsonb, now()) on conflict (key) do update set value = excluded.value, updated_at = now()",
      [JSON.stringify(next)]
    );
    for (const [path, entry] of pages) {
      await query(
        `insert into seo_entries(path, title, description, og_image_url, keywords, noindex)
         values ($1,$2,$3,$4,$5,$6)
         on conflict (path) do update set title = excluded.title, description = excluded.description,
           og_image_url = excluded.og_image_url, keywords = excluded.keywords, noindex = excluded.noindex, updated_at = now()`,
        [path, entry.title || null, entry.description || null, entry.og_image_url || null, entry.keywords || null, Boolean(entry.noindex)]
      );
    }
    await logActivity({ actor: user, action: "seo_update", entityType: "seo", summary: `Updated global SEO and ${pages.size} page override(s)` });
  } catch (err) {
    console.error("[admin] SEO save failed:", errorMessage(err));
    return { ok: false, error: "SEO settings could not be saved." };
  }
  revalidateSite();
  return { ok: true, message: "SEO settings saved and live." };
}

/* ------------------------------- navigation ------------------------------ */

export async function saveNavigationAction(formData: FormData): Promise<void> {
  let user: AdminUser;
  try {
    user = await requireActionPermission("settings:write");
  } catch {
    redirect("/admin/settings?nav_error=Not+allowed#navigation");
  }
  const ids = new Set<string>();
  for (const [key] of formData.entries()) {
    const m = key.match(/^nav_([0-9a-f-]{36})_(label|href|location|position|visible|is_external)$/i);
    if (m) ids.add(m[1]);
  }
  try {
    for (const id of ids) {
      const label = str(formData, `nav_${id}_label`).trim().slice(0, 60);
      const href = str(formData, `nav_${id}_href`).trim();
      const location = str(formData, `nav_${id}_location`) === "footer" ? "footer" : "primary";
      const positionRaw = Number(str(formData, `nav_${id}_position`));
      const position = Number.isFinite(positionRaw) ? Math.trunc(positionRaw) : 0;
      const visible = formData.get(`nav_${id}_visible`) === "on";
      const isExternal = /^https?:\/\//i.test(href);
      if (!label || !(href.startsWith("/") || isExternal)) redirect("/admin/settings?nav_error=Every+item+needs+a+label+and+a+path+or+https+URL#navigation");
      await query("update navigation_items set label=$1, href=$2, location=$3, position=$4, visible=$5, is_external=$6 where id=$7", [label, href, location, position, visible, isExternal, id]);
    }
    await logActivity({ actor: user, action: "navigation_update", entityType: "navigation", summary: `Updated ${ids.size} navigation item(s)` });
  } catch (err) {
    if (err instanceof Error && err.message === "NEXT_REDIRECT") throw err;
    console.error("[admin] navigation save failed:", errorMessage(err));
    redirect("/admin/settings?nav_error=Navigation+could+not+be+saved#navigation");
  }
  revalidateSite();
  redirect("/admin/settings?nav_saved=1#navigation");
}

export async function saveNavItemAction(formData: FormData): Promise<void> {
  let user: AdminUser;
  try {
    user = await requireActionPermission("settings:write");
  } catch {
    redirect("/admin/settings?nav_error=Not+allowed#navigation");
  }
  const id = str(formData, "id");
  const label = str(formData, "label").trim().slice(0, 60);
  const href = str(formData, "href").trim().slice(0, 300);
  const location = str(formData, "location") === "footer" ? "footer" : "primary";
  const posRaw = Number(str(formData, "position"));
  const position = Number.isFinite(posRaw) ? Math.trunc(posRaw) : 0;
  const visible = formData.get("visible") === "on";
  const isExternal = /^https?:\/\//i.test(href);
  if (!/^[0-9a-f-]{36}$/i.test(id) || !label || !(href.startsWith("/") || isExternal)) {
    redirect("/admin/settings?nav_error=Every+item+needs+a+label+and+a+path+or+https+URL#navigation");
  }
  try {
    await query("update navigation_items set label=$1, href=$2, location=$3, position=$4, visible=$5, is_external=$6 where id=$7", [label, href, location, position, visible, isExternal, id]);
    await logActivity({ actor: user, action: "navigation_update", entityType: "navigation", entityId: id, summary: `Updated navigation item “${label}”` });
  } catch (err) {
    console.error("[admin] navigation item save failed:", errorMessage(err));
    redirect("/admin/settings?nav_error=Navigation+item+could+not+be+saved#navigation");
  }
  revalidateSite();
  redirect("/admin/settings?nav_saved=1#navigation");
}

export async function addNavigationItemAction(formData: FormData): Promise<void> {
  let user: AdminUser;
  try {
    user = await requireActionPermission("settings:write");
  } catch {
    redirect("/admin/settings?nav_error=Not+allowed#navigation");
  }
  const label = str(formData, "label").trim().slice(0, 60);
  const href = str(formData, "href").trim().slice(0, 300);
  const location = str(formData, "location") === "footer" ? "footer" : "primary";
  const posRaw = Number(str(formData, "position"));
  const position = Number.isFinite(posRaw) ? Math.trunc(posRaw) : 50;
  const visible = formData.get("visible") === "on";
  const isExternal = /^https?:\/\//i.test(href);
  if (!label || !(href.startsWith("/") || isExternal)) {
    redirect("/admin/settings?nav_error=Enter+a+label+and+a+path+(starting+with+%2F)+or+an+https+URL#navigation");
  }
  try {
    await query("insert into navigation_items(label, href, location, position, visible, is_external) values ($1,$2,$3,$4,$5,$6)", [label, href, location, position, visible, isExternal]);
    await logActivity({ actor: user, action: "navigation_create", entityType: "navigation", summary: `Added navigation item “${label}”` });
  } catch (err) {
    console.error("[admin] navigation add failed:", errorMessage(err));
    redirect("/admin/settings?nav_error=Navigation+item+could+not+be+added#navigation");
  }
  revalidateSite();
  redirect("/admin/settings?nav_saved=1#navigation");
}

export async function deleteNavigationItemAction(formData: FormData): Promise<void> {
  let user: AdminUser;
  try {
    user = await requireActionPermission("settings:write");
  } catch {
    redirect("/admin/settings?nav_error=Not+allowed#navigation");
  }
  const id = str(formData, "id");
  if (!/^[0-9a-f-]{36}$/i.test(id)) redirect("/admin/settings?nav_error=Invalid+item#navigation");
  try {
    await query("delete from navigation_items where id = $1", [id]);
    await logActivity({ actor: user, action: "navigation_delete", entityType: "navigation", entityId: id, summary: "Removed a navigation item" });
  } catch (err) {
    console.error("[admin] navigation delete failed:", errorMessage(err));
    redirect("/admin/settings?nav_error=Navigation+item+could+not+be+removed#navigation");
  }
  revalidateSite();
  redirect("/admin/settings?nav_saved=1#navigation");
}

/* --------------------------------- users --------------------------------- */

export async function createUserAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  let actor: AdminUser;
  try {
    actor = await requireActionPermission("users:write");
  } catch (err) {
    return { ok: false, error: err instanceof AuthError ? err.message : "Not allowed." };
  }
  if (actor.role !== "owner") return { ok: false, error: "Only the owner can create accounts." };
  const parsed = userCreateSchema.safeParse({
    email: str(formData, "email"), name: str(formData, "name"), role: str(formData, "role"), password: str(formData, "new_password") || str(formData, "password"),
  });
  if (!parsed.success) {
    const errors: Record<string, string> = {};
    for (const issue of parsed.error.issues) if (!errors[String(issue.path[0] ?? "form")]) errors[String(issue.path[0] ?? "form")] = issue.message;
    return { ok: false, error: "Please fix the highlighted fields.", errors };
  }
  try {
    const existing = await one<{ id: string }>("select id from admin_users where email = $1", [parsed.data.email]);
    if (existing) return { ok: false, error: "An account with that email already exists.", errors: { email: "This email is already registered." } };
    const hash = await bcrypt.hash(parsed.data.password, 12);
    const row = await one<{ id: string }>(
      "insert into admin_users(email, name, role, password_hash, is_active) values ($1,$2,$3,$4,true) returning id",
      [parsed.data.email, parsed.data.name, parsed.data.role, hash]
    );
    await logActivity({ actor, action: "user_create", entityType: "user", entityId: row?.id, summary: `Created ${ROLE_LABEL[parsed.data.role]} account for ${parsed.data.email}` });
  } catch (err) {
    console.error("[admin] user create failed:", errorMessage(err));
    return { ok: false, error: "The account could not be created." };
  }
  return { ok: true, message: "Account created. Share the password securely; it is never shown again." };
}

export async function updateUserAction(formData: FormData): Promise<void> {
  let actor: AdminUser;
  try {
    actor = await requireActionPermission("users:write");
  } catch {
    redirect("/admin/users?notice=Not+allowed");
  }
  if (actor.role !== "owner") redirect("/admin/users?notice=Only+the+owner+can+change+accounts");
  const id = str(formData, "id");
  const role = str(formData, "role");
  const isActive = formData.get("is_active") === "on";
  const newPassword = str(formData, "new_password");
  if (!/^[0-9a-f-]{36}$/i.test(id) || !isRole(role)) redirect("/admin/users?notice=Invalid+account+details");
  if (id === actor.id && !isActive) redirect("/admin/users?notice=You+cannot+deactivate+your+own+account");
  if (newPassword && newPassword.length < 12) redirect("/admin/users?notice=New+passwords+must+be+at+least+12+characters");

  try {
    const target = await one<{ id: string; email: string; role: string; is_active: boolean }>("select id,email,role,is_active from admin_users where id = $1", [id]);
    if (!target) redirect("/admin/users?notice=Account+not+found");
    if (target.role === "owner" && (role !== "owner" || !isActive)) {
      const owners = await one<{ c: number }>("select count(*)::int as c from admin_users where role = 'owner' and is_active = true and id <> $1", [id]);
      if ((owners?.c ?? 0) === 0) redirect("/admin/users?notice=Keep+at+least+one+active+owner");
    }
    if (newPassword) {
      const hash = await bcrypt.hash(newPassword, 12);
      await query("update admin_users set role=$1, is_active=$2, password_hash=$3 where id=$4", [role, isActive, hash, id]);
    } else {
      await query("update admin_users set role=$1, is_active=$2 where id=$3", [role, isActive, id]);
    }
    if (!isActive || newPassword) await query("delete from admin_sessions where user_id = $1", [id]);
    await logActivity({ actor, action: "user_update", entityType: "user", entityId: id, summary: `Updated ${target.email}: ${ROLE_LABEL[role]}, ${isActive ? "active" : "deactivated"}${newPassword ? ", password reset" : ""}` });
  } catch (err) {
    if (err instanceof Error && err.message === "NEXT_REDIRECT") throw err;
    console.error("[admin] user update failed:", errorMessage(err));
    redirect("/admin/users?notice=Account+could+not+be+updated");
  }
  redirect("/admin/users?notice=Account+updated");
}

/* --------------------------------- media --------------------------------- */

export async function addMediaFromUrlAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  let user: AdminUser;
  try {
    user = await requireActionPermission("media:write");
  } catch (err) {
    return { ok: false, error: err instanceof AuthError ? err.message : "Not allowed." };
  }
  const url = str(formData, "url").trim();
  const alt = str(formData, "alt").trim();
  const folder = str(formData, "folder").trim().slice(0, 60) || "links";
  if (!/^https:\/\/.+/i.test(url) || url.length > 700) return { ok: false, error: "Enter a full https:// image URL." };
  try {
    const row = await one<MediaAsset>("insert into media_assets(url, resource_type, format, alt, folder, source, original_name) values ($1,'image',null,$2,$3,'url',$4) returning *", [url, alt || null, folder, url.split("/").pop()?.slice(0, 100) || null]);
    await logActivity({ actor: user, action: "media_add", entityType: "media", entityId: row?.id, summary: `Added media link ${url.slice(0, 100)}` });
  } catch (err) {
    console.error("[admin] media add failed:", errorMessage(err));
    return { ok: false, error: "The media link could not be saved." };
  }
  return { ok: true, message: "Image added to the media library." };
}

export async function deleteMediaAction(formData: FormData): Promise<void> {
  let user: AdminUser;
  try {
    user = await requireActionPermission("media:write");
  } catch {
    redirect("/admin/media?notice=Not+allowed");
  }
  const id = str(formData, "id");
  if (!/^[0-9a-f-]{36}$/i.test(id)) redirect("/admin/media?notice=Invalid+asset");
  try {
    const asset = await one<MediaAsset>("select * from media_assets where id = $1", [id]);
    if (!asset) redirect("/admin/media?notice=Asset+not+found");
    await query("delete from media_assets where id = $1", [id]);
    if (asset.source === "cloudinary" && asset.public_id && isCloudinaryConfigured()) {
      try {
        cloudinary.config({ cloud_name: process.env.CLOUDINARY_CLOUD_NAME, api_key: process.env.CLOUDINARY_API_KEY, api_secret: process.env.CLOUDINARY_API_SECRET, secure: true });
        await cloudinary.uploader.destroy(asset.public_id);
      } catch {
        /* the library record is removed even if the CDN copy cannot be deleted */
      }
    }
    await logActivity({ actor: user, action: "media_delete", entityType: "media", entityId: id, summary: `Removed media asset ${asset.original_name || id}` });
  } catch (err) {
    if (err instanceof Error && err.message === "NEXT_REDIRECT") throw err;
    console.error("[admin] media delete failed:", errorMessage(err));
    redirect("/admin/media?notice=Asset+could+not+be+removed");
  }
  redirect("/admin/media?deleted=1");
}

/* ------------------------------ YouTube import --------------------------- */

export async function syncYoutubeAction(_formData: FormData): Promise<void> {
  let user: AdminUser;
  try {
    user = await requireActionPermission("videos:write");
  } catch {
    redirect("/admin/videos?notice=Not+allowed");
  }
  const key = process.env.YOUTUBE_API_KEY;
  if (!key) redirect("/admin/videos?notice=YouTube+Data+API+key+is+not+configured.+Add+YOUTUBE_API_KEY+to+enable+import.");
  const uploads = `UU${YOUTUBE_CHANNEL_ID.slice(2)}`;
  let inserted = 0;
  try {
    const res = await fetch(`https://www.googleapis.com/youtube/v3/playlistItems?part=snippet,contentDetails&maxResults=25&playlistId=${uploads}&key=${encodeURIComponent(key)}`, { cache: "no-store" });
    if (!res.ok) throw new Error(`YouTube API returned ${res.status}`);
    const json = (await res.json()) as { items?: Array<{ snippet?: { title?: string; description?: string; publishedAt?: string; resourceId?: { videoId?: string }; thumbnails?: { maxres?: { url?: string }; high?: { url?: string } } } }> };
    for (const item of json.items || []) {
      const s = item.snippet;
      const vid = s?.resourceId?.videoId;
      if (!s || !vid || !/^[A-Za-z0-9_-]{11}$/.test(vid)) continue;
      const exists = await one<{ id: string }>("select id from videos where youtube_id = $1", [vid]);
      if (exists) continue;
      const title = (s.title || "Untitled video").slice(0, 240);
      const isShort = /#shorts?\b/i.test(title + " " + (s.description || "")) || /#shorts?\b/i.test(title);
      let slug = slugify(title) || "video";
      let n = 1;
      while (await one("select id from videos where slug = $1", [slug])) { n += 1; slug = `${slug.slice(0, 80)}-${n}`; }
      await query(
        `insert into videos(slug, youtube_id, title, description, category, collection, thumbnail_url, published_at, duration, source_name, source_url, status, featured, sort_order)
         values ($1,$2,$3,$4,$5,$6,$7,$8,null,'YouTube · @FATBOYSSE',$9,'draft',false,200)`,
        [slug, vid, title, (s.description || "").slice(0, 2000) || null, isShort ? "short_form" : "interview", isShort ? "Short-form" : "Channel uploads", s.thumbnails?.maxres?.url || s.thumbnails?.high?.url || null, s.publishedAt || null, `https://www.youtube.com/watch?v=${vid}`]
      );
      inserted += 1;
    }
    await logActivity({ actor: user, action: "youtube_import", entityType: "videos", summary: `Imported ${inserted} new draft video(s) from YouTube` });
  } catch (err) {
    console.error("[admin] YouTube import failed:", errorMessage(err));
    redirect("/admin/videos?notice=YouTube+import+failed.+Check+YOUTUBE_API_KEY+and+try+again.");
  }
  revalidateSite();
  redirect(`/admin/videos?notice=Imported+${inserted}+new+draft+video(s).+Review+each+one+before+publishing.`);
}

