import type { Metadata } from "next";
import Link from "next/link";
import { buildPageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata("/privacy");
}

export default function PrivacyPage() {
  return (
    <>
      <header className="page-intro page-intro--ink">
        <div className="wrap">
          <p className="index"><span>CH. 24</span> Privacy notes</p>
          <h1 className="page-intro__title">What this channel <em>stores.</em></h1>
          <p className="page-intro__lead">
            This site collects only what it needs to answer booking inquiries and let the team run the control room. No advertising
            trackers, no data resale, no pretend-live widgets.
          </p>
          <p className="page-intro__meta">
            <span>Last updated December 19, 2026</span>
            <span>Plain-language summary</span>
          </p>
        </div>
      </header>

      <section className="chapter chapter--chalk chapter--flush-top" aria-label="Privacy details">
        <div className="wrap legal">
          <div className="legal__block">
            <h2>Booking inquiries</h2>
            <p>
              When you submit the <Link href="/booking">booking desk</Link>, the form fields you enter are stored in our database so the
              team can review your request: your name, email, optional company and phone, inquiry category, event or project date,
              location, budget range, description and any extra notes. We also store a one-way hash of your IP address for rate limiting
              and abuse prevention, not your raw IP address. If email notifications are switched on, the inquiry is passed to our email
              provider (Resend) only to deliver the internal notification. Submitting the form starts a conversation; it is not a
              confirmed booking and it does not create a public listing.
            </p>
          </div>

          <div className="legal__block">
            <h2>Admin sign-in</h2>
            <p>
              Team accounts are created by the owner. Signing in sets a single HTTP-only session cookie that expires after eight hours.
              Passwords are stored as bcrypt hashes. Sign-in attempts are rate limited, and admin actions (content changes, uploads,
              booking status updates, account changes) are recorded in an internal activity log.
            </p>
          </div>

          <div className="legal__block">
            <h2>Embedded media and links</h2>
            <p>
              YouTube videos on this site use the privacy-enhanced <code>youtube-nocookie.com</code> embed and load only after you press
              play. Apple Music previews stream from Apple&apos;s servers when you start a preview. Links to Instagram, TikTok, Facebook,
              YouTube and press outlets open on those platforms. Once you interact with or visit them, their own privacy policies apply.
            </p>
          </div>

          <div className="legal__block">
            <h2>Analytics and cookies</h2>
            <p>
              This site does not run third-party advertising pixels or analytics scripts. The only cookie it sets is the admin session
              cookie. Our hosting provider (Vercel) and database provider (Supabase) process basic technical logs, such as request time,
              page path, browser type and IP address, to operate and protect the service.
            </p>
          </div>

          <div className="legal__block">
            <h2>Your choices</h2>
            <p>
              You can ask us to access, correct or delete the details you sent through the booking desk. Use the booking desk and mention
              &ldquo;privacy request&rdquo; with the reference from your inquiry, or the name and email you used. We may need to keep a
              minimal record where the law requires it or to resolve a dispute. This page is a plain-language description of current
              practice, not legal advice.
            </p>
          </div>

          <div className="legal__block">
            <h2>Changes</h2>
            <p>
              If this site&apos;s data practices change, this page will be updated and the date at the top will change. Questions about
              how the site works can go through the booking desk under &ldquo;Media&rdquo; or &ldquo;Other&rdquo;.
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
