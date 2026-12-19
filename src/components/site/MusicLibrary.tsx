"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import type { Release } from "@/lib/types";
import { RELEASE_KINDS, RELEASE_KIND_LABEL } from "@/lib/constants";
import { formatYear } from "@/lib/format";
import { PlayReleaseButton } from "./PlayReleaseButton";
import { SearchIcon } from "@/components/ui/Icons";

export function MusicLibrary({ releases, initialKind = "all" }: { releases: Release[]; initialKind?: string }) {
  const [kind, setKind] = useState(initialKind);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("newest");

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: releases.length };
    for (const r of releases) c[r.kind] = (c[r.kind] || 0) + 1;
    return c;
  }, [releases]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = releases.filter((r) => {
      const kindOk = kind === "all" || r.kind === kind;
      const queryOk = !q || `${r.title} ${r.label || ""} ${RELEASE_KIND_LABEL[r.kind] || r.kind}`.toLowerCase().includes(q);
      return kindOk && queryOk;
    });
    return [...list].sort((a, b) => {
      if (sort === "az") return a.title.localeCompare(b.title);
      if (sort === "oldest") return (a.release_date || "").localeCompare(b.release_date || "");
      return (b.release_date || "").localeCompare(a.release_date || "");
    });
  }, [releases, kind, query, sort]);

  const kinds = RELEASE_KINDS.filter((k) => counts[k.value]);

  return (
    <div className="library">
      <div className="library__toolbar">
        <div className="chip-row" role="group" aria-label="Filter releases by kind">
          <button type="button" className={`chip ${kind === "all" ? "is-active" : ""}`} aria-pressed={kind === "all"} onClick={() => setKind("all")}>
            All <span>{counts.all}</span>
          </button>
          {kinds.map((k) => (
            <button key={k.value} type="button" className={`chip ${kind === k.value ? "is-active" : ""}`} aria-pressed={kind === k.value} onClick={() => setKind(k.value)}>
              {k.label} <span>{counts[k.value]}</span>
            </button>
          ))}
        </div>
        <div className="library__inputs">
          <label className="search-field">
            <span className="sr-only">Search releases</span>
            <SearchIcon width={18} height={18} />
            <input type="search" placeholder="Search titles, labels, kinds" value={query} onChange={(e) => setQuery(e.target.value)} />
          </label>
          <label className="select-field">
            <span className="sr-only">Sort releases</span>
            <select value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="az">A–Z</option>
            </select>
          </label>
        </div>
      </div>

      <p className="library__count mono" role="status" aria-live="polite">
        Showing {filtered.length} of {releases.length} releases {kind !== "all" ? `· ${RELEASE_KIND_LABEL[kind]}` : ""}{query ? ` · “${query}”` : ""}
      </p>

      {filtered.length === 0 ? (
        <div className="empty-state">
          <span className="mono">No signal</span>
          <h2>No releases match that search.</h2>
          <p>Try a different word, or reset the filters to see the full catalogue.</p>
          <button type="button" className="btn btn--ink" onClick={() => { setKind("all"); setQuery(""); }}>Reset filters</button>
        </div>
      ) : (
        <div className="release-grid">
          {filtered.map((r) => (
            <article key={r.id} className="release-card">
              <Link href={`/music/${r.slug}`} className="release-card__art">
                {r.artwork_url ? (
                  <Image src={r.artwork_url} alt={r.artwork_alt || `Cover art for ${r.title}`} fill sizes="(max-width: 640px) 50vw, (max-width: 1100px) 33vw, 25vw" className="release-card__img" />
                ) : (
                  <span className="release-card__noart" aria-hidden="true">SSE</span>
                )}
                <span className="mono release-card__tag">{RELEASE_KIND_LABEL[r.kind] || r.kind}</span>
                {r.featured && <span className="mono release-card__star">Featured</span>}
              </Link>
              <div className="release-card__body">
                <h3><Link href={`/music/${r.slug}`}>{r.title}</Link></h3>
                <p className="mono release-card__meta">
                  {formatYear(r.release_date) || "Date TBC"} · {r.track_count ?? 0} {(r.track_count ?? 0) === 1 ? "track" : "tracks"}
                </p>
                <PlayReleaseButton releaseSlug={r.slug} compact />
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
