import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRightIcon, ArrowUpRightIcon } from "@/components/ui/Icons";
import { getPortfolioItems, getSiteSettings } from "@/lib/repository";
import { buildPageMetadata } from "@/lib/seo";
import { CATEGORY_LABEL } from "@/lib/constants";

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata("/story");
}

export default async function StoryPage() {
  const [settings, items] = await Promise.all([getSiteSettings(), getPortfolioItems()]);
  const photo = settings.heroSlides[2]?.image || settings.heroSlides[0]?.image;

  return (
    <>
      <header className="page-intro page-intro--ink">
        <div className="wrap">
          <p className="index"><span>CH. 24</span> Story &amp; career record</p>
          <h1 className="page-intro__title">Irvington <em>made.</em></h1>
          <p className="page-intro__lead">
            Tyriq Thomas Kimbrough — Fatboy SSE — is a rapper, comedian and entertainer from Irvington, New Jersey. This is the verified record:
            what he released, where he performed, what the press wrote, and what the team still needs to confirm.
          </p>
          <p className="page-intro__meta">
            <span>Born November 16, 1993</span>
            <span>Irvington, New Jersey</span>
            <span>Rapper · comedian · entertainer</span>
          </p>
        </div>
        <span className="page-intro__line" aria-hidden="true">The verified record · Updated by the team</span>
      </header>

      <section className="chapter chapter--chalk" aria-labelledby="bio-title">
        <div className="wrap story-bio__grid">
          <div className="story-bio__copy">
            <p className="index"><span>01</span> Biography</p>
            <h2 id="bio-title" className="display section-title" style={{ marginBottom: 26 }}>Laugh first.<br />Then press repeat.</h2>
            <p>{settings.bioLong}</p>
            <p>
              Comedy came first, but music was not a side quest. In February 2018 he was on the road with Fetty Wap and sat down with HOT 97
              to explain how he turned a social following into a touring career. That November, <em>Boobie From The Block</em> arrived via
              FatboyGang / EMPIRE with Lil Yachty, YFN Lucci, Lil Tjay, Jadakiss, Drama and more. He followed it with the 16-track album
              <em> TYRIQ</em> in 2019, naming it after his own first name.
            </p>
            <p>
              The 2020s kept the output steady: <em>More than Friends</em>, <em>Fly Away</em> and its Blueface remix, then the 14-track
              <em> Good Hearts Never Die</em> in November 2024. In 2026 he released <em>Me Myself &amp; I</em> with Caché Capri and closed the
              year with <em>Julio Dreams</em> and its official &ldquo;Fight Drinking Depression&rdquo; video. On stage he does not pick one lane:
              a Fatboy SSE night can be a rap set, a comedy show, or both.
            </p>
          </div>
          <aside className="story-bio__visual">
            {photo && (
              <figure>
                <Image src={photo} alt="Fatboy SSE and his crew on the staircase in the OUUWEEE official video" width={1280} height={960} sizes="(max-width: 980px) 92vw, 42vw" className="story-bio__img" />
                <figcaption>Still from the official &ldquo;OUUWEEE&rdquo; video · FATBOY SSE YouTube channel</figcaption>
              </figure>
            )}
            <div className="pull-quote">
              <blockquote>&ldquo;I named my project Tyriq, because it&apos;s the real me. I&apos;m growing as a man and I wanted to give people the real me.&rdquo;</blockquote>
              <cite>— Fatboy SSE to XXL, October 2019</cite>
            </div>
          </aside>
        </div>
      </section>

      <section className="chapter chapter--chalk2" aria-labelledby="timeline-title">
        <div className="wrap">
          <div className="section-head">
            <div>
              <p className="index"><span>02</span> Career timeline</p>
              <h2 id="timeline-title" className="display section-title">The record,<br />in order.</h2>
            </div>
            <Link href="/press" className="section-link">Press coverage <ArrowRightIcon width={18} height={18} /></Link>
          </div>

          <div className="story-timeline-grid">
            {items.length === 0 ? (
              <p>The career timeline is being assembled. Check back soon.</p>
            ) : (
              <ol className="timeline">
                {items.map((item) => (
                  <li key={item.id} className={`timeline__item ${item.category === "music" ? "timeline__item--accent" : ""}`}>
                    <span className="timeline__date">{item.date_label || item.year}</span>
                    <h3 className="timeline__title">{item.title}</h3>
                    <span className="timeline__tags">{CATEGORY_LABEL[item.category] || item.category}</span>
                    {item.description && <p className="timeline__desc">{item.description}</p>}
                    {item.link_url && (
                      <a href={item.link_url} target="_blank" rel="noopener noreferrer" className="timeline__link">Source <ArrowUpRightIcon width={14} height={14} /></a>
                    )}
                  </li>
                ))}
              </ol>
            )}

            <aside className="open-slots" aria-labelledby="open-title">
              <span className="mono">Open items · owner confirmation needed</span>
              <h2 id="open-title">What this page does not claim yet.</h2>
              <p>
                We only publish career facts that can be checked against a release, a ticket, a published article or the owner. These slots are
                ready in the CMS and will appear on the timeline once the owner confirms them:
              </p>
              <ul>
                <li>Film, TV and scripted acting credits</li>
                <li>Brand endorsements and paid partnerships</li>
                <li>Philanthropy, foundation or charity work</li>
                <li>Current management, agency and booking reps</li>
                <li>Upcoming tour dates and festival slots</li>
                <li>Awards, nominations and chart positions</li>
              </ul>
              <p style={{ marginTop: 16, marginBottom: 0 }}>
                <Link href="/booking" className="section-link">Work with the team <ArrowRightIcon width={18} height={18} /></Link>
              </p>
            </aside>
          </div>
        </div>
      </section>
    </>
  );
}
