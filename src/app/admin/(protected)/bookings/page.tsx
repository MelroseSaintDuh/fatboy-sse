import Link from "next/link";
import { requirePermission } from "@/lib/auth";
import { query } from "@/lib/db";
import { BOOKING_CATEGORY_LABEL, BOOKING_STATUSES, BOOKING_STATUS_LABEL } from "@/lib/constants";
import { formatDate, formatDateTime } from "@/lib/format";
import type { Booking } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function AdminBookingsPage({ searchParams }: { searchParams: Promise<{ status?: string; notice?: string }> }) {
  await requirePermission("bookings:read");
  const sp = await searchParams;
  const status = BOOKING_STATUSES.includes(sp.status as (typeof BOOKING_STATUSES)[number]) ? String(sp.status) : "";
  const [bookingsRes, countsRes] = await Promise.all([
    status
      ? query<Booking>("select * from bookings where status = $1 order by created_at desc limit 250", [status])
      : query<Booking>("select * from bookings order by created_at desc limit 250"),
    query<{ status: string; c: number }>("select status, count(*)::int as c from bookings group by status"),
  ]);
  const counts = Object.fromEntries(countsRes.rows.map((r) => [r.status, r.c]));
  const total = countsRes.rows.reduce((sum, r) => sum + r.c, 0);
  const bookings = bookingsRes.rows;

  return (
    <>
      <div className="admin-page-head">
        <div>
          <p className="admin-kicker"><span>HQ</span> / Business / Bookings</p>
          <h1 className="admin-title">Booking desk</h1>
          <p className="admin-sub">Every inquiry from the public booking form lands here. Submitting the form never confirms a booking — set the status and record your decision in the notes.</p>
        </div>
        <div className="admin-page-head__actions">
          <Link href="/booking" target="_blank" rel="noreferrer" className="admin-btn admin-btn--ghost">Open public form ↗</Link>
        </div>
      </div>

      {sp.notice ? <div className="admin-alert admin-alert--info" role="status">{sp.notice}</div> : null}

      <nav aria-label="Filter bookings by status" style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 18 }}>
        <Link href="/admin/bookings" className={`admin-btn admin-btn--sm${status === "" ? " admin-btn--primary" : " admin-btn--ghost"}`}>All · {total}</Link>
        {BOOKING_STATUSES.map((s) => (
          <Link key={s} href={`/admin/bookings?status=${s}`} className={`admin-btn admin-btn--sm${status === s ? " admin-btn--primary" : " admin-btn--ghost"}`}>
            {BOOKING_STATUS_LABEL[s]} · {counts[s] || 0}
          </Link>
        ))}
      </nav>

      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th scope="col">Reference</th><th scope="col">From</th><th scope="col">Category</th><th scope="col">Event date</th>
              <th scope="col">Location</th><th scope="col">Status</th><th scope="col">Email alert</th><th scope="col">Received</th>
            </tr>
          </thead>
          <tbody>
            {bookings.length === 0 ? (
              <tr><td colSpan={8} className="admin-table__empty">{status ? `No ${BOOKING_STATUS_LABEL[status].toLowerCase()} inquiries.` : "No booking inquiries yet."} When someone uses the booking desk, the inquiry appears here immediately.</td></tr>
            ) : bookings.map((b) => (
              <tr key={b.id}>
                <td><Link href={`/admin/bookings/${b.id}`} className="admin-link">{b.reference}</Link></td>
                <td className="admin-table__cell--clip"><span>{b.name}{b.company ? ` · ${b.company}` : ""}</span></td>
                <td>{BOOKING_CATEGORY_LABEL[b.category] || b.category}</td>
                <td style={{ whiteSpace: "nowrap" }}>{b.event_date ? formatDate(b.event_date) || b.event_date : "Flexible / not set"}</td>
                <td className="admin-table__cell--clip"><span>{b.location || "—"}</span></td>
                <td><span className={`admin-badge admin-badge--${b.status}`}>{BOOKING_STATUS_LABEL[b.status] || b.status}</span></td>
                <td><span className={`admin-badge admin-badge--${b.notification_status}`}>{b.notification_status.replace("_", " ")}</span></td>
                <td style={{ whiteSpace: "nowrap" }}>{formatDateTime(b.created_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="admin-kicker" style={{ marginTop: 12 }}>{bookings.length} shown{status ? ` · filtered: ${BOOKING_STATUS_LABEL[status]}` : ""}</p>
    </>
  );
}
