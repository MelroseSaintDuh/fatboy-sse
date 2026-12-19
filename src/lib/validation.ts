import { z } from "zod";
import { BOOKING_CATEGORY_VALUES, BUDGET_RANGES } from "./constants";

const emptyToUndefined = (v: unknown) => (typeof v === "string" && v.trim() === "" ? undefined : v);
const optionalText = (max: number) => z.preprocess(emptyToUndefined, z.string().trim().max(max).optional());

export const emailSchema = z
  .string()
  .trim()
  .min(5, "Enter a valid email address.")
  .max(254, "Email address is too long.")
  .email("Enter a valid email address.")
  .transform((v) => v.toLowerCase());

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Enter your password.").max(200, "Password is too long."),
});

const budgetValues = BUDGET_RANGES.map((b) => b.value).filter(Boolean) as [string, ...string[]];

export const bookingSchema = z.object({
  name: z.string().trim().min(2, "Please enter your name.").max(120, "Name is too long."),
  company: optionalText(160),
  email: emailSchema,
  phone: z.preprocess(
    emptyToUndefined,
    z.string().trim().regex(/^[0-9+().\-\s]{6,32}$/, "Enter a valid phone number or leave it blank.").optional()
  ),
  category: z.enum(BOOKING_CATEGORY_VALUES, { errorMap: () => ({ message: "Choose an inquiry category." }) }),
  event_date: z.preprocess(
    emptyToUndefined,
    z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Enter a valid event date.").optional()
  ),
  location: z.string().trim().min(2, "Tell us where the event or project will take place.").max(180, "Location is too long."),
  description: z
    .string()
    .trim()
    .min(20, "Please give us at least 20 characters of detail.")
    .max(4000, "Please keep the brief under 4,000 characters."),
  budget_range: z.preprocess(emptyToUndefined, z.enum(budgetValues).optional()),
  extra_info: optionalText(2000),
  // Spam protection fields (never shown to real users).
  website: z.string().max(0, "Spam detected.").optional().default(""),
  form_started_at: z.string().optional().default(""),
});

export type BookingInput = z.infer<typeof bookingSchema>;

export function validateEventDate(date: string | undefined, today = new Date()): string | null {
  if (!date) return null;
  const d = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return "Enter a valid event date.";
  const startOfToday = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());
  if (d.getTime() < startOfToday) return "The event date cannot be in the past.";
  return null;
}

export function isSpamTiming(formStartedAt: string, now = Date.now()): boolean {
  if (!formStartedAt) return true;
  const t = Number(formStartedAt);
  if (!Number.isFinite(t)) return true;
  const elapsed = now - t;
  return elapsed < 2500 || elapsed > 1000 * 60 * 60 * 24 * 2;
}

export const bookingStatusSchema = z.object({
  status: z.enum(["new", "pending", "reviewed", "approved", "declined", "archived"]),
  internal_notes: optionalText(6000),
});

export const userCreateSchema = z.object({
  email: emailSchema,
  name: z.string().trim().min(2, "Enter a name.").max(120),
  role: z.enum(["owner", "admin", "editor", "booker", "viewer"]),
  password: z.string().min(12, "Use at least 12 characters.").max(200),
});

export const socialUrlSchema = z
  .string()
  .trim()
  .url("Enter a full URL.")
  .refine((u) => /^https:\/\//i.test(u), "Use an https:// URL.");

export const safeHttpUrl = (v: string) => /^https?:\/\//i.test(v.trim());
