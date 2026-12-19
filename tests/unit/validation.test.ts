import { describe, expect, it } from "vitest";
import { bookingSchema, bookingStatusSchema, isSpamTiming, userCreateSchema, validateEventDate } from "@/lib/validation";

const valid = {
  name: "Jordan Booker",
  company: "Example Live",
  email: "Booking@Example.com",
  phone: "+1 (555) 010-2020",
  category: "club_show",
  event_date: "2031-07-04",
  location: "Newark, NJ",
  description: "We are planning a late-night club show with a live DJ and a 45 minute set.",
  budget_range: "5000_10000",
  extra_info: "Sold out room of 600 capacity.",
  website: "",
  form_started_at: String(Date.now() - 10_000),
};

describe("booking schema", () => {
  it("accepts a complete inquiry and normalises the email", () => {
    const parsed = bookingSchema.safeParse(valid);
    expect(parsed.success).toBe(true);
    if (parsed.success) expect(parsed.data.email).toBe("booking@example.com");
  });

  it("rejects missing name, email, category, location and short briefs", () => {
    for (const field of ["name", "email", "category", "location", "description"] as const) {
      const parsed = bookingSchema.safeParse({ ...valid, [field]: "" });
      expect(parsed.success, field).toBe(false);
    }
    const parsed = bookingSchema.safeParse({ ...valid, description: "too short" });
    expect(parsed.success).toBe(false);
  });

  it("allows optional fields to be blank", () => {
    const parsed = bookingSchema.safeParse({ ...valid, company: "", phone: "", event_date: "", budget_range: "", extra_info: "", form_started_at: "" });
    expect(parsed.success).toBe(true);
  });

  it("rejects malformed emails, phones, categories, dates and budgets", () => {
    expect(bookingSchema.safeParse({ ...valid, email: "not-an-email" }).success).toBe(false);
    expect(bookingSchema.safeParse({ ...valid, phone: "abc" }).success).toBe(false);
    expect(bookingSchema.safeParse({ ...valid, category: "free_show" }).success).toBe(false);
    expect(bookingSchema.safeParse({ ...valid, event_date: "07/04/2031" }).success).toBe(false);
    expect(bookingSchema.safeParse({ ...valid, budget_range: "a_billion" }).success).toBe(false);
  });

  it("rejects the honeypot field when a bot fills it", () => {
    expect(bookingSchema.safeParse({ ...valid, website: "https://spam.example" }).success).toBe(false);
  });

  it("validates all twelve booking categories", () => {
    const categories = ["club_show", "hosting", "performance", "concert", "festival", "private_event", "brand_partnership", "sponsorship", "interview", "media", "acting", "business"];
    for (const category of categories) expect(bookingSchema.safeParse({ ...valid, category }).success, category).toBe(true);
  });
});

describe("spam and date helpers", () => {
  it("flags forms sent too fast, too late, or without a timestamp", () => {
    const now = 1_800_000_000_000;
    expect(isSpamTiming("", now)).toBe(true);
    expect(isSpamTiming("not-a-number", now)).toBe(true);
    expect(isSpamTiming(String(now - 1_000), now)).toBe(true);
    expect(isSpamTiming(String(now - 5_000), now)).toBe(false);
    expect(isSpamTiming(String(now - 1000 * 60 * 60 * 72), now)).toBe(true);
  });

  it("accepts today and future dates, rejects past and invalid dates", () => {
    const today = new Date("2026-12-19T12:00:00Z");
    expect(validateEventDate("2026-12-19", today)).toBeNull();
    expect(validateEventDate("2027-01-15", today)).toBeNull();
    expect(validateEventDate(undefined, today)).toBeNull();
    expect(validateEventDate("2026-12-18", today)).toMatch(/past/i);
    expect(validateEventDate("2026-13-99", today)).toMatch(/valid/i);
  });
});

describe("admin validation schemas", () => {
  it("validates booking statuses", () => {
    expect(bookingStatusSchema.safeParse({ status: "approved", internal_notes: "Terms sent." }).success).toBe(true);
    expect(bookingStatusSchema.safeParse({ status: "confirmed", internal_notes: "" }).success).toBe(false);
    expect(bookingStatusSchema.safeParse({ status: "new", internal_notes: "x".repeat(6001) }).success).toBe(false);
  });

  it("requires strong passwords and valid roles for new users", () => {
    const base = { email: "Editor@Example.com", name: "Editor One", role: "editor", password: "correct-horse-battery" };
    expect(userCreateSchema.safeParse(base).success).toBe(true);
    expect(userCreateSchema.safeParse({ ...base, password: "short" }).success).toBe(false);
    expect(userCreateSchema.safeParse({ ...base, role: "superuser" }).success).toBe(false);
    expect(userCreateSchema.safeParse({ ...base, email: "nope" }).success).toBe(false);
  });
});
