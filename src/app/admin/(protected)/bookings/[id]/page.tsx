import Link from "next/link";
import { notFound } from "next/navigation";
import { requirePermission } from "@/lib/auth";
import { one } from "@/lib/db";
import { can } from "@/lib/permissions";
import { BUDGET_LABEL, BOOKING_CATEGORY_LABEL, BOOKING_STATUS_LABEL } from "@/lib/constants";
import { formatDate, formatDateTime } from "@/lib/format";
import { BookingStatusForm } from "@/components/admin/BookingStatusForm";
import type { Booking } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function AdminBookingDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requirePermission("bookings:read");
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const booking = await one<Booking>("select * from bookings where id = $1", [id]);
  if (!booking) notFound();
  const canWrite = can(user.role, "bookings:write");

  return (
    <>
      <p className="admin-crumbs"><Link href="/admin">HQ</Link> / <Link href="/admin/bookings">Bookings</Link> / <span>{booking.reference}</span></p>
      <div className="admin-page-head">
        <div>
          <p className="admin-kicker"><span>HQ</span> / Bookings / Inquiry</p>
          <h1 className="admin-title">{booking.reference}</h1>
          <p className="admin-sub">
            Received {formatDateTime(booking.created_at)} · Current status: <span className={`admin-badge admin-badge--${booking.status}`}>{BOOKING_STATUS_LABEL[booking.status] || booking.status}</span>
          </p>
        </div>
        <div className="admin-page-head__actions">
          <a className="admin-btn admin-btn--primary" href={`mailto:${booking.email}?subject=${encodeURIComponent(`Re: your booking inquiry ${booking.reference}`)}`}>Reply by email</a>
        </div>
      </div>

      <div className="booking-grid">
        <div>
          <section className="admin-panel">
            <div className="admin-panel__head"><h2>Enquiry details</h2><span className="admin-badge admin-badge--no">Inquiry · not confirmed</span></div>
            <div className="admin-panel__body">
              <dl className="booking-facts">
                <div><dt>Name</dt><dd>{booking.name}</dd></div>
                <div><dt>Company / organisation</dt><dd>{booking.company || "—"}</dd></div>
                <div><dt>Email</dt><dd><a className="admin-link" href={`mailto:${booking.email}`}>{booking.email}</a></dd></div>
                <div><dt>Phone</dt><dd>{booking.phone || "—"}</dd></div>
                <div><dt>Category</dt><dd>{BOOKING_CATEGORY_LABEL[booking.category] || booking.category}</dd></div>
                <div><dt>Event / project date</dt><dd>{booking.event_date ? formatDate(booking.event_date) || booking.event_date : "Flexible / not set"}</dd></div>
                <div><dt>Location</dt><dd>{booking.location || "—"}</dd></div>
                <div><dt>Budget range</dt><dd>{booking.budget_range ? BUDGET_LABEL[booking.budget_range] || booking.budget_range : "Not stated"}</dd></div>
              </dl>
              <div className="booking-brief">
                <h3>Brief</h3>
                <p>{booking.description}</p>
                {booking.extra_info ? <><h3>Extra information</h3><p>{booking.extra_info}</p></> : null}
              </div>
            </div>
          </section>

          <section className="admin-panel">
            <div className="admin-panel__head"><h2>Notification &amp; security record</h2></div>
            <dl className="booking-facts" style={{ borderTop: 0 }}>
              <div><dt>Internal email alert</dt><dd><span className={`admin-badge admin-badge--${booking.notification_status}`}>{booking.notification_status.replace("_", " ")}</span></dd></div>
              <div><dt>Email detail</dt><dd>{booking.notification_error || (booking.notification_status === "sent" ? "Accepted by Resend." : booking.notification_status === "not_configured" ? "Resend key or sender is not set in this environment." : "—")}</dd></div>
              <div><dt>Enquiry reference</dt><dd>{booking.reference}</dd></div>
              <div><dt>Last updated</dt><dd>{formatDateTime(booking.updated_at)}</dd></div>
              <div><dt>Source</dt><dd>Public booking form (/booking)</dd></div>
              <div><dt>Abuse guard</dt><dd>Rate-limited + spam-trapped; IP stored only as a one-way hash.</dd></div>
            </dl>
          </section>
        </div>

        <div className="admin-sticky">
          <BookingStatusForm bookingId={booking.id} initialStatus={booking.status} initialNotes={booking.internal_notes || ""} canWrite={canWrite} />
          <div className="admin-alert admin-alert--info" style={{ marginTop: 14 }}>
            Changing the status here is an internal workflow step. It does not email the enquirer and does not confirm the booking. Contact them directly with terms and confirmation.
          </div>
        </div>
      </div>
    </>
  );
}
