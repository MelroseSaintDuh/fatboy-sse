import { describe, expect, it } from "vitest";
import { buildBookingEmail } from "@/lib/email";
import { formatBytes, formatDate, formatDateTime, formatDuration, formatSeconds, getSiteUrl } from "@/lib/format";
import { cleanSocialCaption, makeReference, slugify } from "@/lib/slug";
import { createMemoryLimiter } from "@/lib/rate-limit";
import type { Booking } from "@/lib/types";

const booking: Booking = {
  id: "b1", reference: "FBS-2026-ABCDE", name: "Jordan <script>alert(1)</script>", company: "Live & Co",
  email: "jordan@example.com", phone: null, category: "private_event", event_date: "2027-06-01", location: "Newark, NJ",
  description: "Party brief with <b>bold</b> claims & \"quotes\".\nSecond line.", budget_range: "5000_10000", extra_info: null,
  status: "new", internal_notes: null, notification_status: "not_configured", notification_error: null, ip_hash: null, user_agent: null,
  created_at: "2026-12-19T00:00:00.000Z", updated_at: "2026-12-19T00:00:00.000Z",
};

describe("booking notification email", () => {
  it("escapes untrusted values in the HTML body and keeps the plain text readable", () => {
    const { html, text, subject } = buildBookingEmail(booking);
    expect(subject).toContain("FBS-2026-ABCDE");
    expect(subject).toContain("Private events");
    expect(html).not.toContain("<script>alert(1)</script>");
    expect(html).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
    expect(html).not.toContain("<b>bold</b>");
    expect(html).toContain("&lt;b&gt;bold&lt;/b&gt;");
    expect(html).toContain("&amp;");
    expect(html).toContain("<br>");
    expect(text).toContain("FBS-2026-ABCDE");
    expect(text).toContain("Jordan <script>alert(1)</script>");
  });

  it("states that the inquiry is not a confirmed booking", () => {
    const { html, text } = buildBookingEmail(booking);
    expect(text).toMatch(/not a confirmed booking/i);
    expect(html).toMatch(/not a confirmed booking/i);
    expect(text).not.toMatch(/booking confirmed/i);
  });

  it("omits empty optional fields", () => {
    const { text } = buildBookingEmail(booking);
    expect(text).not.toContain("Phone:");
    expect(text).not.toContain("Extra information:");
  });

  it("uses the approved palette only (no warm cream, gold or purple in the email)", () => {
    const { html } = buildBookingEmail(booking);
    const banned = ["e9e3d7", "f5f1e8", "fffdf8", "f4efe6", "d4af37", "c9a227", "ffd700", "7c3aed", "8b5cf6", "a855f7"];
    for (const hex of banned) expect(html.toLowerCase()).not.toContain(`#${hex}`);
    expect(html).toContain("#0C1113");
    expect(html).toContain("#2F4BFF");
  });
});

describe("formatting and slugs", () => {
  it("formats durations, seconds and bytes", () => {
    expect(formatDuration(176000)).toBe("2:56");
    expect(formatDuration(null)).toBe("");
    expect(formatDuration(0)).toBe("");
    expect(formatSeconds(65)).toBe("1:05");
    expect(formatSeconds(-3)).toBe("0:00");
    expect(formatBytes(512)).toBe("512 B");
    expect(formatBytes(2048)).toBe("2 KB");
    expect(formatBytes(3 * 1024 * 1024)).toBe("3.0 MB");
  });

  it("formats dates in UTC so server and client agree", () => {
    expect(formatDate("2018-11-16T00:00:00.000Z")).toBe("Nov 16, 2018");
    expect(formatDate("2026-01-02T23:30:00.000Z", { month: "long", year: false })).toBe("January 2");
    expect(formatDateTime("2026-01-02T03:04:00.000Z")).toBe("Jan 2, 2026, 3:04 AM UTC");
    expect(formatDate("not-a-date")).toBe("");
  });

  it("builds clean slugs", () => {
    expect(slugify("Fatboy SSE — Fly Away (Official Video)")).toBe("fatboy-sse-fly-away-official-video");
    expect(slugify("  & Café's  ")).toBe("and-cafes");
    expect(slugify("!!!")).toBe("");
    expect(slugify("a".repeat(200)).length).toBeLessThanOrEqual(90);
    expect(cleanSocialCaption("  hello   world \n again ")).toBe("hello world again");
  });

  it("creates references in the documented format", () => {
    expect(makeReference(new Date("2026-12-19T00:00:00Z"))).toMatch(/^FBS-2026-[A-Z0-9]{5}$/);
  });

  it("normalises the site URL without a trailing slash", () => {
    const prev = process.env.NEXT_PUBLIC_SITE_URL;
    process.env.NEXT_PUBLIC_SITE_URL = "https://fatboy-sse.vercel.app///";
    expect(getSiteUrl()).toBe("https://fatboy-sse.vercel.app");
    if (prev === undefined) delete process.env.NEXT_PUBLIC_SITE_URL;
    else process.env.NEXT_PUBLIC_SITE_URL = prev;
  });
});

describe("fixed-window memory limiter (reference implementation)", () => {
  it("allows up to the limit inside a window and resets after it", () => {
    const hit = createMemoryLimiter();
    const t0 = 1_000_000;
    for (let i = 0; i < 4; i++) expect(hit("ip", 4, 60_000, t0 + i * 100)).toMatchObject({ allowed: true });
    const blocked = hit("ip", 4, 60_000, t0 + 1_000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);
    expect(hit("ip", 4, 60_000, t0 + 60_001).allowed).toBe(true);
    expect(hit("other-ip", 4, 60_000, t0 + 1_000).allowed).toBe(true);
  });
});
