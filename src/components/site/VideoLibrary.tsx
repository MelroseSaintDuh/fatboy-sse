"use client";

import { useMemo, useState } from "react";
import type { VideoItem } from "@/lib/types";
import { VIDEO_CATEGORIES, VIDEO_CATEGORY_LABEL } from "@/lib/constants";
import { formatDate } from "@/lib/format";
import { VideoFacade } from "./VideoFacade";
import { SearchIcon } from "@/components/ui/Icons";

export function VideoLibrary({ videos }: { videos: VideoItem[] }) {
  const [category, setCategory] = useState("all");
  const [collection, setCollection] = useState("all");
  const [query, setQuery] = useState("");

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: videos.length };
    for (const v of videos) c[v.category] = (c[v.category] || 0) + 1;
    return c;
  }, [videos]);
  const collections = useMemo(() => Array.from(new Set(videos.map((v) => v.collection).filter(Boolean))) as string[], [videos]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return videos.filter((v) => {
      const catOk = category === "all" || v.category === category;
      const colOk = collection === "all" || v.collection === collection;
      const qOk = !q || `${v.title} ${v.description || ""} ${v.collection || ""}`.toLowerCase().includes(q);
      return catOk && colOk && qOk;
    });
  }, [videos, category, collection, query]);

  return (
    <div className="library library--videos">
      <div className="library__toolbar">
        <div className="chip-row" role="group" aria-label="Filter videos by category">
          <button type="button" className={`chip ${category === "all" ? "is-active" : ""}`} aria-pressed={category === "all"} onClick={() => setCategory("all")}>
            All <span>{counts.all}</span>
          </button>
          {VIDEO_CATEGORIES.filter((c) => counts[c.value]).map((c) => (
            <button key={c.value} type="button" className={`chip ${category === c.value ? "is-active" : ""}`} aria-pressed={category === c.value} onClick={() => setCategory(c.value)}>
              {c.label} <span>{counts[c.value]}</span>
            </button>
          ))}
        </div>
        <div className="library__inputs">
          <label className="search-field">
            <span className="sr-only">Search videos</span>
            <SearchIcon width={18} height={18} />
            <input type="search" placeholder="Search videos" value={query} onChange={(e) => setQuery(e.target.value)} />
          </label>
          <label className="select-field">
            <span className="sr-only">Filter by collection</span>
            <select value={collection} onChange={(e) => setCollection(e.target.value)}>
              <option value="all">All collections</option>
              {collections.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </label>
        </div>
      </div>

      <p className="library__count mono" role="status" aria-live="polite">
        Showing {filtered.length} of {videos.length} videos {category !== "all" ? `· ${VIDEO_CATEGORY_LABEL[category]}` : ""}{query ? ` · “${query}”` : ""}
      </p>

      {filtered.length === 0 ? (
        <div className="empty-state">
          <span className="mono">Dead air</span>
          <h2>No videos match that search.</h2>
          <p>Try another category or clear the search.</p>
          <button type="button" className="btn btn--ink" onClick={() => { setCategory("all"); setCollection("all"); setQuery(""); }}>Reset filters</button>
        </div>
      ) : (
        <div className="video-grid">
          {filtered.map((v) => (
            <article key={v.id} className="video-card">
              <VideoFacade youtubeId={v.youtube_id} title={v.title} thumbnailUrl={v.thumbnail_url} />
              <div className="video-card__meta">
                <span className="mono video-card__cat">{VIDEO_CATEGORY_LABEL[v.category] || v.category}</span>
                <span className="mono video-card__date">{formatDate(v.published_at) || "Official upload"}</span>
              </div>
              <h3 className="video-card__title">{v.title.replace(/\s+/g, " ").trim()}</h3>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
