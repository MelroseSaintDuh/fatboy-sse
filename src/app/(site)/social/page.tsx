import type { Metadata } from "next";
import Link from "next/link";
import { SocialGrid } from "@/components/site/SocialGrid";
import { ArrowUpRightIcon } from "@/components/ui/Icons";
import { getSiteSettings, getSocialPosts } from "@/lib/repository";
import { buildPageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata("/social");
}

export default async function SocialPage() {
  const [posts, settings] = await Promise.all([getSocialPosts(), getSiteSettings()]);
  const linked = new Set(posts.map((p) => p.platform));

  return (
    <>
      <header className="page-intro page-intro--ink">
        <div className="wrap">
          <p className="index"><span>CH. 24</span> The wire</p>
          <h1 className="page-intro__title">Straight from <em>the source.</em></h1>
          <p className="page-intro__lead">
            Curated posts from Fatboy SSE&apos;s official channels. We do not scrape Instagram, TikTok or Facebook, and we do not run a widget
            that pretends to be live. Each card opens the original post on the platform where it was published.
          </p>
          <p className="page-intro__meta">
            <span>{posts.length} curated links</span>
            <span>{linked.size} platform{linked.size === 1 ? "" : "s"} with published links</span>
            <span>No auto-scrolling feeds</span>
          </p>
        </div>
      </header>

      <section className="chapter chapter--ink chapter--flush-top" aria-label="Curated social posts">
        <div className="wrap">
          <SocialGrid posts={posts} socials={settings.socialLinks} />
        </div>
      </section>

      <section className="chapter chapter--chalk" id="channels" aria-labelledby="channels-title">
        <div className="wrap">
          <div className="section-head">
            <div>
              <p className="index"><span>Directory</span> Official channels</p>
              <h2 id="channels-title" className="display section-title">Follow the real accounts.</h2>
            </div>
          </div>
          <div className="channel-directory">
            {settings.socialLinks.map((s) => (
              <a key={s.url} href={s.url} target="_blank" rel="noopener noreferrer" className="channel-card">
                <span className="channel-card__platform">{s.platform} <ArrowUpRightIcon width={15} height={15} /></span>
                <strong className="channel-card__handle">{s.handle}</strong>
                <span className="channel-card__note">{s.note || "Official account"}</span>
              </a>
            ))}
          </div>
          <div className="social-why">
            <div>
              <p className="mono">Why is this page curated?</p>
              <h3>Platform rules first. No fake live feeds.</h3>
            </div>
            <p>
              Instagram, TikTok and Facebook restrict automatic feed access. Rather than scrape content or publish a widget that breaks
              silently, the team adds official post links in Admin → Social. YouTube links point to the official FATBOY SSE channel. When a
              platform&apos;s API is connected and approved, it can feed this page too — until then, every card is a human-approved link to the
              original post.
            </p>
          </div>
          <p className="social-cta">
            Want to work with Fatboy SSE? <Link href="/booking">Use the booking desk</Link>, or send press requests through the <Link href="/press">press room</Link>.
          </p>
        </div>
      </section>
    </>
  );
}
