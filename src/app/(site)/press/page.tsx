import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRightIcon, CheckIcon, DownloadIcon } from "@/components/ui/Icons";
import { getPressItems, getSiteSettings } from "@/lib/repository";
import { buildPageMetadata } from "@/lib/seo";
import { formatDate } from "@/lib/format";

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata("/press");
}

const KIND_LABEL: Record<string, string> = {
  interview: "Interview",
  article: "Article",
  appearance: "Appearance",
  press_release: "Press release",
  bio: "Bio",
  other: "Coverage",
};

function downloadUrl(url: string): string {
  return url.replace("/image/upload/", "/image/upload/fl_attachment/");
}

export default async function PressPage() {
  const [press, settings] = await Promise.all([getPressItems(), getSiteSettings()]);
  const approved = settings.pressBioStatus === "approved";

  return (
    <>
      <header className="page-intro page-intro--ink">
        <div className="wrap">
          <p className="index"><span>CH. 24</span> Press room</p>
          <h1 className="page-intro__title">The press <em>room.</em></h1>
          <p className="page-intro__lead">
            Verified interviews, articles and appearances, each linked to its original publisher. For requests, use the booking desk and
            choose &ldquo;Media&rdquo; or &ldquo;Interviews.&rdquo; Private management contacts are not published on this site.
          </p>
          <p className="page-intro__meta">
            <span>{press.length} verified items</span>
            <span>Original sources only</span>
            <span>Working bio · cited</span>
          </p>
        </div>
        <span className="page-intro__line" aria-hidden="true">Press room · Verified sources only</span>
      </header>

      <section className="chapter chapter--chalk chapter--flush-top" aria-labelledby="coverage-title">
        <div className="wrap press-layout">
          <div>
            <div className="section-head">
              <div>
                <p className="index"><span>01</span> Verified coverage</p>
                <h2 id="coverage-title" className="display section-title">What has been written.</h2>
              </div>
            </div>

            {press.length === 0 ? (
              <div className="empty-state">
                <span className="mono">No verified press yet</span>
                <h2>The press list is being built.</h2>
                <p>Only verified coverage appears here. The team can add items in Admin → Press.</p>
              </div>
            ) : (
              <div className="press-list">
                {press.map((p) => (
                  <article key={p.id} className="press-item">
                    <div className="press-item__outlet">
                      <strong>{p.outlet}</strong>
                      <span>{formatDate(p.published_at)}</span>
                    </div>
                    <div className="press-item__body">
                      <span className="press-item__kind">{KIND_LABEL[p.kind] || p.kind}{p.verified && <span className="verified-tag"><CheckIcon width={10} height={10} /> Verified source</span>}</span>
                      <h3>
                        <a href={p.url} target="_blank" rel="noopener noreferrer">{p.title} <ArrowUpRightIcon width={16} height={16} style={{ display: "inline", verticalAlign: "-1px" }} /></a>
                      </h3>
                      {p.excerpt && <p>{p.excerpt}</p>}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>

          <aside className="press-kit" aria-label="Press kit">
            <div className="press-kit__card">
              <span className="mono">For media · Press kit</span>
              <h2>Bio &amp; assets.</h2>
              <div className={`press-kit__status ${approved ? "press-kit__status--ok" : ""}`}>
                {approved ? <CheckIcon width={18} height={18} /> : <span aria-hidden="true" style={{ fontFamily: "var(--font-mono)", fontWeight: 700 }}>!</span>}
                <div>
                  <strong>{approved ? "Owner-approved bio" : "Working bio — owner approval pending"}</strong>
                  {approved ? "The owner has approved this biography for press use." : "This biography is built only from cited sources. The owner has not signed it off yet. Confirm final wording before publication."}
                </div>
              </div>
              <p>{settings.pressBio}</p>
              <a href="/api/press/bio" download className="btn btn--lime"><DownloadIcon width={16} height={16} /> Download working bio (.txt)</a>
              <div className="press-kit__assets">
                {settings.heroSlides.map((s, i) => (
                  <a key={s.image} href={downloadUrl(s.image)} target="_blank" rel="noopener noreferrer">
                    <span>Official still {String(i + 1).padStart(2, "0")} — {s.kicker}</span>
                    <span className="mono">JPG ↓</span>
                  </a>
                ))}
              </div>
            </div>
            <p className="press-kit__note">
              Image credit: FATBOY SSE official YouTube channel. Stills are provided for editorial coverage of Fatboy SSE and may not be used
              to imply endorsement. For artwork, interview requests or a higher-resolution asset, send a Media inquiry.
            </p>
            <p className="press-kit__note" style={{ color: "var(--ink)" }}>
              <strong>Not published here:</strong> private phone numbers, personal email addresses, unverified quotes, invented awards or
              streaming totals. <Link href="/booking" style={{ color: "var(--cobalt)", fontWeight: 700 }}>Contact the team through booking</Link>.
            </p>
          </aside>
        </div>
      </section>
    </>
  );
}
