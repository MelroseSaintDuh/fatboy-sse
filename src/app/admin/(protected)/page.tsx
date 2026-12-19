import Link from "next/link";
import { requirePermission } from "@/lib/auth";
import { query } from "@/lib/db";
import { can } from "@/lib/permissions";
import { getIntegrationStatus, getSiteSettings } from "@/lib/repository";
import { BOOKING_CATEGORY_LABEL, BOOKING_STATUS_LABEL, BOOKING_STATUSES } from "@/lib/constants";
import { formatDateTime } from "@/lib/format";
import type { ActivityLog, Booking } from "@/lib/types";

export const dynamic = "force-dynamic";

type Counts = {
  releases: number; releases_published: number; tracks: number; videos: number; videos_draft: number;
  social: number; announcements: number; events: number; press: number; press_unverified: number;
  portfolio: number; photos: number; media: number; users: number; bookings_new: number; bookings_total: number; bookings_week: number;
};

export default async function AdminDashboard({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const user = await requirePermission("dashboard:read");
  const sp = await searchParams;
  const [countsRes, recentBookings, recentLogs, settings] = await Promise.all([
    query<Counts>(`select
      (select count(*)::int from releases) as releases,
      (select count(*)::int from releases where status = 'published') as releases_published,
      (select count(*)::int from tracks) as tracks,
      (select count(*)::int from videos) as videos,
      (select count(*)::int from videos where status = 'draft') as videos_draft,
      (select count(*)::int from social_posts) as social,
      (select count(*)::int from announcements) as announcements,
      (select count(*)::int from events) as events,
      (select count(*)::int from press_items) as press,
      (select count(*)::int from press_items where verified = false) as press_unverified,
      (select count(*)::int from portfolio_items) as portfolio,
      (select count(*)::int from photos) as photos,
      (select count(*)::int from media_assets) as media,
      (select count(*)::int from admin_users where is_active = true) as users,
      (select count(*)::int from bookings where status = 'new') as bookings_new,
      (select count(*)::int from bookings) as bookings_total,
      (select count(*)::int from bookings where created_at > now() - interval '7 days') as bookings_week`),
    query<Booking>("select * from bookings order by created_at desc limit 5"),
    query<ActivityLog>("select * from activity_logs order by created_at desc limit 8"),
    getSiteSettings(),
  ]);
  const c = countsRes.rows[0];
  const integrations = getIntegrationStatus();
  const now = new Date();

  const stats: Array<{ label: string; value: number | string; note: string; href: string; show: boolean }> = [
    { label: "Releases", value: c.releases, note: `${c.releases_published} published · ${c.tracks} tracks`, href: "/admin/releases", show: can(user.role, "music:read") },
    { label: "Videos", value: c.videos, note: `${c.videos_draft} draft awaiting review`, href: "/admin/videos", show: can(user.role, "videos:read") },
    { label: "Booking inquiries", value: c.bookings_total, note: `${c.bookings_new} new · ${c.bookings_week} in last 7 days`, href: "/admin/bookings", show: can(user.role, "bookings:read") },
    { label: "The Wire", value: c.social, note: "Curated official post links", href: "/admin/social", show: can(user.role, "social:read") },
    { label: "Press", value: c.press, note: `${c.press_unverified} unverified (hidden)`, href: "/admin/press", show: can(user.role, "press:read") },
    { label: "Portfolio", value: c.portfolio, note: "Timeline records", href: "/admin/portfolio", show: can(user.role, "portfolio:read") },
    { label: "Events", value: c.events, note: "Only confirmed dates", href: "/admin/events", show: can(user.role, "events:read") },
    { label: "Media library", value: c.media, note: `${c.photos} press photos`, href: "/admin/media", show: can(user.role, "media:read") },
  ];

  const statusCounts = await query<{ status: string; c: number }>("select status, count(*)::int as c from bookings group by status");
  const statusMap = Object.fromEntries(statusCounts.rows.map((r) => [r.status, r.c]));

  return (
    <>
      <div className="admin-page-head">
        <div>
          <p className="admin-kicker"><span>HQ</span> / Overview</p>
          <h1 className="admin-title">Good to see you, {user.name?.split(" ")[0] || "team"}.</h1>
          <p className="admin-sub">Everything on the public site comes from this control room. Changes made here are written to Postgres and shown live.</p>
        </div>
        <div className="admin-page-head__actions">
          {can(user.role, "bookings:read") ? <Link className="admin-btn admin-btn--primary" href="/admin/bookings?status=new">New inquiries ({c.bookings_new})</Link> : null}
          <Link className="admin-btn admin-btn--ghost" href="/" target="_blank" rel="noreferrer">View public site ↗</Link>
        </div>
      </div>

      {sp.denied ? <div className="admin-alert admin-alert--error" role="alert">Your role does not allow that page. Ask the owner if you need access.</div> : null}

      <div className="admin-stats">
        {stats.filter((s) => s.show).map((s) => (
          <Link key={s.href} href={s.href} className="admin-stat">
            <span className="admin-stat__label">{s.label}</span>
            <span className="admin-stat__value">{s.value}</span>
            <span className="admin-stat__note">{s.note}</span>
          </Link>
        ))}
      </div>

      <div className="admin-grid">
        <div>
          <section className="admin-panel">
            <div className="admin-panel__head">
              <h2>Recent booking inquiries</h2>
              {can(user.role, "bookings:read") ? <Link href="/admin/bookings" className="admin-link" style={{ fontSize: 12.5 }}>All bookings →</Link> : null}
            </div>
            <div className="admin-panel__body admin-panel__body--flush">
              <div className="admin-table-wrap" style={{ border: 0 }}>
                <table className="admin-table">
                  <thead><tr><th>Reference</th><th>Name</th><th>Category</th><th>Status</th><th>Received</th></tr></thead>
                  <tbody>
                    {recentBookings.rows.length === 0 ? (
                      <tr><td colSpan={5} className="admin-table__empty">No booking inquiries yet. Submissions from the public booking desk appear here.</td></tr>
                    ) : recentBookings.rows.map((b) => (
                      <tr key={b.id}>
                        <td><Link className="admin-link" href={`/admin/bookings/${b.id}`}>{b.reference}</Link></td>
                        <td>{b.name}{b.company ? <span style={{ color: "#5a696f" }}> · {b.company}</span> : null}</td>
                        <td>{BOOKING_CATEGORY_LABEL[b.category] || b.category}</td>
                        <td><span className={`admin-badge admin-badge--${b.status}`}>{BOOKING_STATUS_LABEL[b.status] || b.status}</span></td>
                        <td>{formatDateTime(b.created_at)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>

          <section className="admin-panel">
            <div className="admin-panel__head"><h2>Booking pipeline</h2></div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, padding: 16 }}>
              {BOOKING_STATUSES.map((s) => (
                <Link key={s} href={`/admin/bookings?status=${s}`} className="admin-badge admin-badge--${s}" style={{ textDecoration: "none", padding: "7px 10px" }}>
                  {BOOKING_STATUS_LABEL[s]} · {statusMap[s] || 0}
                </Link>
              ))}
            </div>
          </section>

          <section className="admin-panel">
            <div className="admin-panel__head">
              <h2>Latest activity</h2>
              {can(user.role, "activity:read") ? <Link href="/admin/activity" className="admin-link" style={{ fontSize: 12.5 }}>Full log →</Link> : null}
            </div>
            <div className="admin-panel__body admin-panel__body--flush">
              <ul className="admin-checks">
                {recentLogs.rows.length === 0 ? <li>No activity recorded yet.</li> : recentLogs.rows.map((l) => (
                  <li key={l.id}>
                    <span>{l.summary}<small>{l.actor_email} · {formatDateTime(l.created_at)}</small></span>
                    <span className="admin-badge admin-badge--no">{l.action}</span>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        </div>

        <div>
          <section className="admin-panel">
            <div className="admin-panel__head"><h2>Integration status</h2></div>
            <ul className="admin-checks">
              <li><span>Database<small>Supabase Postgres · pooler connection</small></span><span className="admin-pill admin-pill--on">Connected</span></li>
              <li><span>Resend email<small>{integrations.resend && integrations.resendFrom ? "Inquiry notifications enabled" : "Needs RESEND_API_KEY and BOOKING_FROM"}</small></span><span className={`admin-pill ${integrations.resend && integrations.resendFrom ? "admin-pill--on" : "admin-pill--off"}`}>{integrations.resend && integrations.resendFrom ? "Connected" : "Not configured"}</span></li>
              <li><span>Cloudinary<small>{integrations.cloudinary ? "Uploads go to your Cloudinary account" : "Needs CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET. Uploads currently use the site database."}</small></span><span className={`admin-pill ${integrations.cloudinary ? "admin-pill--on" : "admin-pill--off"}`}>{integrations.cloudinary ? "Connected" : "Not configured"}</span></li>
              <li><span>YouTube Data API<small>{integrations.youtube ? "Channel import enabled" : "Needs YOUTUBE_API_KEY. Channel videos are already curated."}</small></span><span className={`admin-pill ${integrations.youtube ? "admin-pill--on" : "admin-pill--off"}`}>{integrations.youtube ? "Connected" : "Not configured"}</span></li>
              <li><span>Social APIs<small>{integrations.socialApis ? "Token present" : "Instagram, TikTok and Facebook tokens are not set. The Wire is curated manually."}</small></span><span className={`admin-pill ${integrations.socialApis ? "admin-pill--on" : "admin-pill--off"}`}>{integrations.socialApis ? "Connected" : "Not configured"}</span></li>
            </ul>
          </section>

          <section className="admin-panel">
            <div className="admin-panel__head"><h2>Owner confirmations</h2></div>
            <ul className="admin-checks">
              <li><span>Press bio wording<small>Status: {settings.pressBioStatus === "approved" ? "Approved for press" : "Working draft — pending owner approval"}. Edit in Site settings.</small></span><span className={`admin-pill ${settings.pressBioStatus === "approved" ? "admin-pill--on" : "admin-pill--off"}`}>{settings.pressBioStatus === "approved" ? "Approved" : "Pending"}</span></li>
              <li><span>Unverified press items<small>Only verified + published items appear on the public Press page.</small></span><span className="admin-pill admin-pill--off">{c.press_unverified} hidden</span></li>
              <li><span>Draft videos<small>Drafts stay off the public Videos page until published.</small></span><span className="admin-pill admin-pill--off">{c.videos_draft} draft</span></li>
              <li><span>Events<small>{c.events === 0 ? "No confirmed dates yet. Add events only once confirmed." : `${c.events} event record(s). Publish only confirmed dates.`}</small></span><span className="admin-pill admin-pill--off">{c.events} total</span></li>
            </ul>
          </section>

          <section className="admin-panel">
            <div className="admin-panel__head"><h2>Need still open</h2></div>
            <div className="admin-panel__body" style={{ fontSize: 13.5, lineHeight: 1.6, color: "#38474c" }}>
              <p style={{ marginTop: 0 }}>The owner should confirm: Amazon Music artist URL, acting/film credits, brand partnerships, philanthropy, current management contacts and any confirmed upcoming dates. Add each item here once verified.</p>
              <p style={{ marginBottom: 0 }}>Signed in as <strong>{user.email}</strong>. {now.getUTCFullYear()} records are written to the live database.</p>
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
