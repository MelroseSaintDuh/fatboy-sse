import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRightIcon, ArrowUpRightIcon, CalendarIcon, PinIcon } from "@/components/ui/Icons";
import { getAnnouncements, getUpcomingEvents } from "@/lib/repository";
import { buildPageMetadata } from "@/lib/seo";
import { formatDate, formatDateTime } from "@/lib/format";
import { EVENT_STATUS_LABEL } from "@/lib/constants";

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata("/events");
}

export default async function EventsPage() {
  const [announcements, events] = await Promise.all([getAnnouncements(), getUpcomingEvents()]);

  return (
    <>
      <header className="page-intro page-intro--ink">
        <div className="wrap">
          <p className="index"><span>CH. 24</span> Dates &amp; bulletins</p>
          <h1 className="page-intro__title">On the <em>calendar.</em></h1>
          <p className="page-intro__lead">
            Confirmed appearances and official announcements, posted by the team. If a date is not on this page, it is not confirmed.
            For availability and bookings, use the booking desk.
          </p>
        </div>
      </header>

      <section className="chapter chapter--chalk chapter--flush-top" aria-labelledby="dates-title">
        <div className="wrap">
          <div className="section-head">
            <div>
              <p className="index"><span>01</span> Confirmed dates</p>
              <h2 id="dates-title" className="display section-title">Where to catch him.</h2>
            </div>
            <Link href="/booking" className="section-link">Request a date <ArrowRightIcon width={18} height={18} /></Link>
          </div>

          {events.length === 0 ? (
            <div className="dates-empty">
              <div>
                <span className="mono">No confirmed public dates are listed right now</span>
                <h2>Nothing is on sale here yet.</h2>
                <p>
                  New dates appear here only after they are confirmed and published by the team. Follow the official channels for the first word,
                  or send a booking inquiry if you want to bring Fatboy SSE to your city.
                </p>
              </div>
              <Link href="/booking" className="btn btn--lime btn--big">Start a booking inquiry <ArrowRightIcon width={18} height={18} /></Link>
            </div>
          ) : (
            <div className="event-list">
              {events.map((e) => (
                <article key={e.id} className="event-card">
                  <div className="event-card__date">
                    {new Date(e.starts_at).toLocaleDateString("en-US", { month: "short", day: "2-digit", timeZone: "UTC" }).replace(",", "")}
                    <span>{new Date(e.starts_at).getUTCFullYear()} · {EVENT_STATUS_LABEL[e.event_status] || e.event_status}</span>
                  </div>
                  <div>
                    <h3>{e.title}</h3>
                    {e.description && <p>{e.description}</p>}
                    <div className="event-card__when">
                      <span><CalendarIcon width={13} height={13} style={{ display: "inline", verticalAlign: "-2px" }} /> {formatDateTime(e.starts_at)}</span>
                      <span><PinIcon width={13} height={13} style={{ display: "inline", verticalAlign: "-2px" }} /> {[e.venue, e.city, e.region].filter(Boolean).join(", ")}</span>
                    </div>
                  </div>
                  {e.ticket_url ? (
                    <a href={e.ticket_url} className="btn btn--lime" target="_blank" rel="noopener noreferrer">Tickets <ArrowUpRightIcon width={15} height={15} /></a>
                  ) : (
                    <span className="fact">No ticket link yet</span>
                  )}
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="chapter chapter--ink" aria-labelledby="bulletins-title">
        <div className="wrap">
          <div className="section-head section-head--dark">
            <div>
              <p className="index"><span>02</span> Bulletins</p>
              <h2 id="bulletins-title" className="display section-title">Latest announcements.</h2>
            </div>
          </div>
          {announcements.length === 0 ? (
            <p style={{ color: "var(--chalk-muted)" }}>No announcements have been published yet. Check back soon.</p>
          ) : (
            <div className="bulletin-list bulletin-list--dark">
              {announcements.map((a) => (
                <article key={a.id} id={a.slug} className="bulletin">
                  <div className="bulletin__meta">
                    <span>{formatDate(a.published_at)}</span>
                    <span>{a.category}</span>
                    {a.pinned && <span className="bulletin__pin">Pinned</span>}
                  </div>
                  <div className="bulletin__body">
                    <h2>{a.title}</h2>
                    {a.excerpt && <p className="bulletin__excerpt">{a.excerpt}</p>}
                    {a.body && a.body.split("\n").filter(Boolean).map((p, i) => <p key={i}>{p}</p>)}
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
