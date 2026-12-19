"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import type { SocialLink, SocialPost } from "@/lib/types";
import { PLATFORMS, PLATFORM_LABEL } from "@/lib/constants";
import { formatDate } from "@/lib/format";
import { ArrowUpRightIcon } from "@/components/ui/Icons";

export function SocialGrid({ posts, socials }: { posts: SocialPost[]; socials: SocialLink[] }) {
  const [platform, setPlatform] = useState("all");
  const counts = useMemo(() => {
    const c: Record<string, number> = { all: posts.length };
    for (const p of posts) c[p.platform] = (c[p.platform] || 0) + 1;
    return c;
  }, [posts]);

  const filtered = useMemo(() => (platform === "all" ? posts : posts.filter((p) => p.platform === platform)), [posts, platform]);
  const profileUrl = (key: string) => socials.find((s) => s.platform.toLowerCase() === key)?.url || "#";

  return (
    <div className="wire">
      <div className="wire__toolbar">
        <div className="chip-row" role="group" aria-label="Filter social posts by platform">
          <button type="button" className={`chip chip--dark ${platform === "all" ? "is-active" : ""}`} aria-pressed={platform === "all"} onClick={() => setPlatform("all")}>
            All <span>{counts.all}</span>
          </button>
          {PLATFORMS.map((p) => (
            <button key={p.value} type="button" className={`chip chip--dark ${platform === p.value ? "is-active" : ""}`} aria-pressed={platform === p.value} onClick={() => setPlatform(p.value)}>
              {p.label} <span>{counts[p.value] || 0}</span>
            </button>
          ))}
        </div>
        <p className="mono wire__status"><i className="tally" aria-hidden="true" /> Curated official links · not a live feed</p>
      </div>

      {filtered.length === 0 ? (
        <div className="wire__empty">
          <span className="mono">No curated {platform === "all" ? "posts" : `${PLATFORM_LABEL[platform]} posts`} published yet</span>
          <h2>The channel is linked. The posts are not embedded.</h2>
          <p>
            {platform === "all"
              ? "Team members can publish official post links from Admin → Social. Nothing is scraped and no widget pretends to be live."
              : `${PLATFORM_LABEL[platform]} does not provide a public feed here. Open the official account directly, or check back after the team publishes a curated link.`}
          </p>
          <div className="wire__empty-actions">
            {platform !== "all" && (
              <a className="btn btn--lime" href={profileUrl(platform)} target="_blank" rel="noopener noreferrer">
                Open official {PLATFORM_LABEL[platform]} <ArrowUpRightIcon width={16} height={16} />
              </a>
            )}
            <Link className="btn btn--ghost-light" href="/social#channels">All official channels</Link>
          </div>
        </div>
      ) : (
        <div className="wire-grid">
          {filtered.map((p) => (
            <article key={p.id} className="wire-card">
              <a href={p.post_url} target="_blank" rel="noopener noreferrer" className="wire-card__thumb" aria-label={`Open original ${PLATFORM_LABEL[p.platform]} post: ${p.caption}`}>
                {p.thumbnail_url ? (
                  <Image src={p.thumbnail_url} alt="" fill sizes="(max-width: 760px) 100vw, (max-width: 1200px) 50vw, 33vw" className="wire-card__img" />
                ) : (
                  <span className="wire-card__fallback" aria-hidden="true">{PLATFORM_LABEL[p.platform]}</span>
                )}
                <span className="mono wire-card__platform">{PLATFORM_LABEL[p.platform]}</span>
              </a>
              <div className="wire-card__body">
                <p className="mono wire-card__date">{formatDate(p.posted_at || p.published_at) || "Curated link"}</p>
                <h3>{p.caption}</h3>
                {p.source_note && <p className="wire-card__note">{p.source_note}</p>}
                <a href={p.post_url} target="_blank" rel="noopener noreferrer" className="wire-card__link">
                  Open original <ArrowUpRightIcon width={15} height={15} />
                </a>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
