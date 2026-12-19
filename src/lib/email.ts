import { Resend } from "resend";
import { BUDGET_LABEL, BOOKING_CATEGORY_LABEL } from "./constants";
import type { Booking } from "./types";

export type EmailResult = { status: "sent" | "not_configured" | "failed"; error?: string };

function escapeHtml(value: string | null | undefined): string {
  return (value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function buildBookingEmail(booking: Booking): { subject: string; html: string; text: string } {
  const subject = `New booking inquiry ${booking.reference} — ${BOOKING_CATEGORY_LABEL[booking.category] || booking.category}`;
  const rows: Array<[string, string | null]> = [
    ["Reference", booking.reference],
    ["Name", booking.name],
    ["Company", booking.company],
    ["Email", booking.email],
    ["Phone", booking.phone],
    ["Category", BOOKING_CATEGORY_LABEL[booking.category] || booking.category],
    ["Event / project date", booking.event_date],
    ["Location", booking.location],
    ["Budget range", booking.budget_range ? BUDGET_LABEL[booking.budget_range] || booking.budget_range : null],
    ["Brief", booking.description],
    ["Extra information", booking.extra_info],
  ];
  const visible = rows.filter(([, v]) => v && String(v).trim().length > 0);
  const text = [
    "New booking inquiry received through fatboy-sse HQ.",
    "This is an inquiry, not a confirmed booking.",
    "",
    ...visible.map(([k, v]) => `${k}: ${v}`),
    "",
    "Review it in Admin → Bookings. Do not reply to this address as the enquirer.",
  ].join("\n");
  const trs = visible
    .map(
      ([k, v]) =>
        `<tr><td style="padding:10px 14px;border-bottom:1px solid #C6CDD0;font:600 11px/1.4 ui-monospace,Menlo,monospace;letter-spacing:.06em;text-transform:uppercase;color:#4B585D;vertical-align:top;white-space:nowrap">${escapeHtml(k)}</td><td style="padding:10px 14px;border-bottom:1px solid #2A3438;font:15px/1.55 Arial,Helvetica,sans-serif;color:#F2F5F5">${escapeHtml(v).replace(/\n/g, "<br>")}</td></tr>`
    )
    .join("");
  const html = `<!doctype html><html><body style="margin:0;background:#0C1113;padding:24px">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:680px;margin:0 auto;background:#131B1F;border:1px solid #2A3438">
    <tr><td style="padding:22px 24px;border-bottom:4px solid #2F4BFF">
      <div style="font:700 12px/1.4 ui-monospace,Menlo,monospace;letter-spacing:.14em;text-transform:uppercase;color:#D8F25A">FATBOY SSE HQ / BOOKINGS</div>
      <div style="font:700 28px/1.1 Arial,Helvetica,sans-serif;color:#F2F5F5;margin-top:8px">New booking inquiry</div>
      <div style="font:15px/1.5 Arial,Helvetica,sans-serif;color:#9BA7AC;margin-top:6px">${escapeHtml(booking.reference)} · This is an inquiry, not a confirmed booking.</div>
    </td></tr>
    <tr><td style="padding:4px 10px 8px"><table role="presentation" width="100%" cellspacing="0" cellpadding="0">${trs}</table></td></tr>
    <tr><td style="padding:18px 24px 24px;font:14px/1.5 Arial,Helvetica,sans-serif;color:#9BA7AC">Review and set a status in Admin → Bookings. Reply directly to the enquirer's email above.</td></tr>
  </table></body></html>`;
  return { subject, html, text };
}

/**
 * Sends the internal new-inquiry notification. Never claims success unless
 * Resend accepts the message. If the key or recipient is missing, returns
 * "not_configured" so the booking is still saved and the admin can see why.
 */
export async function sendBookingNotification(booking: Booking, recipientOverride?: string | null): Promise<EmailResult> {
  const apiKey = process.env.RESEND_API_KEY;
  const to = (recipientOverride || process.env.BOOKING_NOTIFICATION_EMAIL || "").trim();
  if (!apiKey || !to) return { status: "not_configured", error: "RESEND_API_KEY or BOOKING_NOTIFICATION_EMAIL is not configured." };
  const from = (process.env.BOOKING_FROM || "Fatboy SSE HQ <onboarding@resend.dev>").trim();
  try {
    const resend = new Resend(apiKey);
    const { subject, html, text } = buildBookingEmail(booking);
    const result = await resend.emails.send({ from, to: [to], replyTo: booking.email, subject, html, text });
    if (result.error) return { status: "failed", error: result.error.message?.slice(0, 400) || "Resend rejected the message." };
    return { status: "sent" };
  } catch (err) {
    return { status: "failed", error: err instanceof Error ? err.message.slice(0, 400) : "Email send failed." };
  }
}
