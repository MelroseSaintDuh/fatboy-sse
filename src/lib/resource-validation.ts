import { z } from "zod";
import type { FieldDef, ResourceDef } from "./admin-resources";
import { slugify } from "./slug";

export interface ResourceValidationResult {
  success: boolean;
  data?: Record<string, unknown>;
  errors?: Record<string, string>;
}

const emptyToUndefined = (v: unknown) => (typeof v === "string" && v.trim() === "" ? undefined : v);

function fieldSchema(field: FieldDef): z.ZodTypeAny {
  const requiredMsg = `${field.label} is required.`;
  switch (field.type) {
    case "checkbox":
      return z.preprocess((v) => v === true || v === "true" || v === "on" || v === "1", z.boolean());
    case "tags":
      return z.preprocess((v) => {
        if (Array.isArray(v)) return v.map((s) => String(s).trim()).filter(Boolean);
        if (typeof v === "string") return v.split(",").map((s) => s.trim()).filter(Boolean);
        return [];
      }, z.array(z.string().min(1).max(100)).max(40, "Too many tags."));
    case "json":
      return z.preprocess((v) => {
        if (typeof v === "string") {
          if (!v.trim()) return {};
          try { return JSON.parse(v); } catch { return "__INVALID_JSON__"; }
        }
        return v ?? {};
      }, z.unknown()).superRefine((val, ctx) => {
        if (val === "__INVALID_JSON__") {
          ctx.addIssue({ code: z.ZodIssueCode.custom, message: `${field.label} must be valid JSON. Check for missing quotes, commas or brackets.` });
          return;
        }
        if (typeof val !== "object" || val === null || Array.isArray(val)) {
          ctx.addIssue({ code: z.ZodIssueCode.custom, message: `${field.label} must be a JSON object like {"spotify":"https://…"}.` });
          return;
        }
        for (const [key, value] of Object.entries(val as Record<string, unknown>)) {
          if (!/^[a-z0-9_]+$/i.test(key)) {
            ctx.addIssue({ code: z.ZodIssueCode.custom, path: [key], message: "Use lowercase keys with letters, numbers and underscores only." });
            continue;
          }
          if (typeof value !== "string") {
            ctx.addIssue({ code: z.ZodIssueCode.custom, path: [key], message: "Every value must be a URL string." });
            continue;
          }
          const trimmed = value.trim();
          if (trimmed.length > 0 && (!/^https?:\/\//i.test(trimmed) || trimmed.length > 600)) {
            ctx.addIssue({ code: z.ZodIssueCode.custom, path: [key], message: "Every link must start with http:// or https:// and be under 600 characters." });
          }
        }
      });
    case "number":
      return z.preprocess((v) => (v === "" || v === null || v === undefined ? undefined : Number(v)), z.number({ invalid_type_error: "Enter a number." }).int("Use a whole number.").min(-1000000).max(100000000).optional());
    case "datetime": {
      const base = field.required
        ? z.string({ required_error: requiredMsg, invalid_type_error: requiredMsg }).refine((s) => s !== "__INVALID_DATE__", "Enter a valid date and time.")
        : z.string().refine((s) => s !== "__INVALID_DATE__", "Enter a valid date and time.").optional();
      return z.preprocess((v) => {
        if (typeof v !== "string" || !v.trim()) return undefined;
        const iso = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(v) ? `${v}:00Z` : v;
        const d = new Date(iso);
        return Number.isNaN(d.getTime()) ? "__INVALID_DATE__" : d.toISOString();
      }, base);
    }
    case "date": {
      const base = field.required
        ? z.string({ required_error: requiredMsg, invalid_type_error: requiredMsg }).regex(/^\d{4}-\d{2}-\d{2}$/, "Enter a valid date (YYYY-MM-DD).")
        : z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Enter a valid date (YYYY-MM-DD).").optional();
      return z.preprocess(emptyToUndefined, base);
    }
    case "url":
      return z.preprocess(emptyToUndefined, (field.required
        ? z.string().trim().min(1, requiredMsg).max(600).url("Enter a valid URL.")
        : z.string().trim().max(600).url("Enter a valid URL.").optional()
      ).refine((s) => s === undefined || /^https?:\/\//i.test(s as string), "Use an http:// or https:// URL."));
    case "select":
    case "release": {
      const values = (field.options?.map((o) => o.value) ?? []) as [string, ...string[]];
      if (field.type === "release") {
        return field.required
          ? z.string().trim().min(1, requiredMsg).uuid("Choose a valid release.")
          : z.preprocess(emptyToUndefined, z.string().uuid().optional());
      }
      return field.required ? z.enum(values, { errorMap: () => ({ message: `Choose a valid ${field.label.toLowerCase()}.` }) }) : z.preprocess(emptyToUndefined, z.enum(values).optional());
    }
    case "image":
    case "textarea":
    case "text":
    default: {
      const max = field.max ?? (field.type === "textarea" ? 4000 : 300);
      if (field.required) return z.string({ required_error: requiredMsg }).trim().min(1, requiredMsg).max(max, `${field.label} is too long.`);
      return z.preprocess(emptyToUndefined, z.string().trim().max(max, `${field.label} is too long.`).optional());
    }
  }
}

export function validateResourceInput(resource: ResourceDef, raw: Record<string, unknown>): ResourceValidationResult {
  const shape: Record<string, z.ZodTypeAny> = {};
  const editable = resource.fields.filter((f) => !(f.name === "slug" && !resource.slugFrom));
  for (const field of resource.fields) shape[field.name] = fieldSchema(field);

  const parsed = z.object(shape).safeParse(raw);
  if (!parsed.success) {
    const errors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "form");
      if (!errors[key]) errors[key] = issue.message;
    }
    return { success: false, errors };
  }

  const data: Record<string, unknown> = { ...parsed.data };

  // Slugs: derive from the title when left blank; otherwise normalise what was typed.
  if (editable.some((f) => f.name === "slug")) {
    const typed = typeof data.slug === "string" ? data.slug : "";
    const from = resource.slugFrom ? String(data[resource.slugFrom] ?? "") : "";
    data.slug = slugify(typed || from);
    if (!data.slug) {
      return { success: false, errors: { slug: "Enter a slug, or fill the title so one can be built." } };
    }
  }

  // Clean JSON links: drop empty values.
  for (const field of resource.fields) {
    if (field.type === "json" && data[field.name] && typeof data[field.name] === "object") {
      const clean: Record<string, string> = {};
      for (const [k, v] of Object.entries(data[field.name] as Record<string, string>)) {
        if (v && String(v).trim()) clean[k.toLowerCase()] = String(v).trim();
      }
      data[field.name] = clean;
    }
    // Optional empty strings become null for Postgres.
    if (!field.required && data[field.name] === undefined && !["checkbox", "tags", "json", "number"].includes(field.type)) {
      data[field.name] = null;
    }
    if (field.type === "number" && data[field.name] === undefined) data[field.name] = null;
  }

  if (resource.statusField) {
    const status = String(data.status || "draft");
    if (status === "scheduled" && resource.publishedField && !data.published_at) {
      return { success: false, errors: { published_at: "Set a publish date and time for scheduled content." } };
    }
    if (status === "published" && resource.publishedField && !data.published_at) {
      data.published_at = new Date().toISOString();
    }
    if (status === "draft" && resource.publishedField) {
      data.published_at = null;
    }
  }

  return { success: true, data };
}

export function formValuesFromObject(resource: ResourceDef, obj: Record<string, unknown>): Record<string, string | boolean> {
  const out: Record<string, string | boolean> = {};
  for (const field of resource.fields) {
    const value = obj[field.name];
    if (field.type === "checkbox") {
      out[field.name] = Boolean(value);
    } else if (field.type === "tags") {
      out[field.name] = Array.isArray(value) ? value.join(", ") : "";
    } else if (field.type === "json") {
      out[field.name] = value ? JSON.stringify(value, null, 2) : "";
    } else if (field.type === "datetime") {
      out[field.name] = typeof value === "string" && value ? toLocalInput(value) : "";
    } else {
      out[field.name] = value === null || value === undefined ? "" : String(value);
    }
  }
  return out;
}

export function toLocalInput(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().slice(0, 16);
}
