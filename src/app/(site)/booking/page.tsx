import type { Metadata } from "next";
import { BookingForm } from "@/components/site/BookingForm";
import { getSiteSettings } from "@/lib/repository";
import { buildPageMetadata } from "@/lib/seo";
import { BOOKING_CATEGORIES, BOOKING_CATEGORY_VALUES } from "@/lib/constants";

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata("/booking");
}

export default async function BookingPage({ searchParams }: { searchParams: Promise<{ category?: string }> }) {
  const [settings, sp] = await Promise.all([getSiteSettings(), searchParams]);
  const requested = typeof sp.category === "string" && BOOKING_CATEGORY_VALUES.includes(sp.category) ? sp.category : "";

  return (
    <>
      <header className="page-intro page-intro--ink">
        <div className="wrap">
          <p className="index"><span>CH. 24</span> Booking desk</p>
          <h1 className="page-intro__title">Book the <em>next one.</em></h1>
          <p className="page-intro__lead">{settings.bookingIntro}</p>
          <p className="page-intro__meta">
            <span>12 inquiry categories</span>
            <span>Reviewed by the team</span>
            <span>No private contacts published</span>
          </p>
        </div>
      </header>

      <section className="chapter chapter--chalk chapter--flush-top" aria-labelledby="booking-form-title">
        <div className="wrap booking-layout">
          <aside aria-label="Booking categories and process">
            <p className="index"><span>01</span> What are you booking?</p>
            <div className="booking-cats">
              {BOOKING_CATEGORIES.map((c, i) => (
                <div key={c.value} className="booking-cat">
                  <span className="mono">{String(i + 1).padStart(2, "0")}</span>
                  <div><strong>{c.label}</strong><span>{c.blurb}</span></div>
                </div>
              ))}
            </div>
            <div className="booking-steps">
              <span className="mono">How this works</span>
              <h2>A form is a start, not a handshake.</h2>
              <ol>
                <li><span className="mono">01</span><span>You send the brief. It is saved for the team and nothing is charged.</span></li>
                <li><span className="mono">02</span><span>The team checks the date, the fit and availability. {settings.bookingResponseNote}</span></li>
                <li><span className="mono">03</span><span>Only a written agreement from the team confirms a booking. This page never confirms one automatically.</span></li>
              </ol>
            </div>
          </aside>

          <div className="booking-form-wrap">
            <span className="mono">02 · Inquiry form</span>
            <h2 id="booking-form-title">Tell us the plan.</h2>
            <BookingForm defaultCategory={requested} />
          </div>
        </div>
      </section>
    </>
  );
}
