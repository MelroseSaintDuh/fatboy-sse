"use server";

import { headers } from "next/headers";
import { one, query } from "@/lib/db";
import { getSiteSettings } from "@/lib/repository";
import { sendBookingNotification } from "@/lib/email";
import { hitRateLimit } from "@/lib/rate-limit";
import { bookingSchema, isSpamTiming, validateEventDate } from "@/lib/validation";
import { makeReference } from "@/lib/slug";
import { hashIp, logActivity } from "@/lib/auth";
import { BOOKING_CATEGORY_LABEL } from "@/lib/constants";
import type { Booking } from "@/lib/types";
import type { BookingActionState } from "@/lib/booking-types";

function str(formData: FormData, key: string): string {
  const v = formData.get(key);
  return typeof v === "string" ? v : "";
}

export async function submitBookingAction(_prev: BookingActionState, formData: FormData): Promise<BookingActionState> {
  try {
    const raw = {
      name: str(formData, "name"),
      company: str(formData, "company"),
      email: str(formData, "email"),
      phone: str(formData, "phone"),
      category: str(formData, "category"),
      event_date: str(formData, "event_date"),
      location: str(formData, "location"),
      description: str(formData, "description"),
      budget_range: str(formData, "budget_range"),
      extra_info: str(formData, "extra_info"),
      website: str(formData, "website"),
      form_started_at: str(formData, "form_started_at"),
    };

    if (raw.website.trim().length > 0) {
      return { status: "error", message: "Your inquiry could not be sent. Refresh the page and try again." };
    }
    // Validate the fields first so a blank or incomplete form always gets clear field
    // errors. The timing gate then still blocks a complete form that is sent too fast.
    const parsed = bookingSchema.safeParse(raw);
    const fieldErrors: Record<string, string> = {};
    if (!parsed.success) {
      for (const [key, msgs] of Object.entries(parsed.error.flatten().fieldErrors)) {
        const first = Array.isArray(msgs) ? msgs[0] : msgs;
        if (first) fieldErrors[key] = String(first);
      }
      return { status: "error", message: "Please fix the highlighted fields.", fieldErrors };
    }
    if (isSpamTiming(raw.form_started_at)) {
      return { status: "error", message: "This form was sent too quickly or has expired. Refresh the page and try again." };
    }
    const data = parsed.data;

    const dateError = validateEventDate(data.event_date);
    if (dateError) return { status: "error", message: dateError, fieldErrors: { event_date: dateError } };

    const h = await headers();
    const forwarded = h.get("x-forwarded-for") || "";
    const ip = (forwarded.split(",")[0] || h.get("x-real-ip") || "0.0.0.0").trim().slice(0, 80);
    const userAgent = (h.get("user-agent") || "").slice(0, 300);

    const limit = await hitRateLimit("booking-ip", ip, 4, 60 * 60, process.env.SESSION_SECRET);
    if (!limit.allowed) {
      return { status: "error", message: "Too many inquiries from this connection. Please wait an hour or email the team through the official channels." };
    }

    let booking: Booking | null = null;
    for (let attempt = 0; attempt < 5 && !booking; attempt++) {
      const reference = makeReference();
      try {
        booking = await one<Booking>(
          `insert into bookings(reference,name,company,email,phone,category,event_date,location,description,budget_range,extra_info,ip_hash,user_agent)
           values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
           returning *`,
          [
            reference, data.name, data.company || null, data.email, data.phone || null, data.category,
            data.event_date || null, data.location, data.description, data.budget_range || null,
            data.extra_info || null, hashIp(ip), userAgent,
          ]
        );
      } catch (err) {
        const code = (err as { code?: string }).code;
        if (code !== "23505") throw err;
      }
    }
    if (!booking) return { status: "error", message: "We could not save your inquiry. Please try again." };

    const settings = await getSiteSettings();
    const email = await sendBookingNotification(booking, settings.bookingNotificationEmail || null);
    await query("update bookings set notification_status = $1, notification_error = $2 where id = $3", [
      email.status,
      email.error || null,
      booking.id,
    ]);

    await logActivity({
      actor: null,
      action: "booking_submitted",
      entityType: "booking",
      entityId: booking.id,
      summary: `New booking inquiry ${booking.reference} — ${BOOKING_CATEGORY_LABEL[booking.category] || booking.category}`,
      meta: { reference: booking.reference, notification: email.status },
    });

    return { status: "success", reference: booking.reference };
  } catch (err) {
    console.error("[booking] failed:", err instanceof Error ? err.message : err);
    return { status: "error", message: "The booking desk is temporarily unavailable. Please try again shortly." };
  }
}
