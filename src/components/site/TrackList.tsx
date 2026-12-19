"use client";

import { usePlayer } from "./Player";
import { PauseIcon, PlayIcon } from "@/components/ui/Icons";
import { formatDuration } from "@/lib/format";
import type { PlayerTrack, ReleaseDetail } from "@/lib/types";

export function TrackList({ release }: { release: ReleaseDetail }) {
  const { currentTrack, isPlaying, playTrack } = usePlayer();
  const playable = release.tracks.filter((t) => t.preview_url);

  if (release.tracks.length === 0) {
    return (
      <div className="tracklist-empty">
        <p>No tracklist is stored for this release. The official player on Apple Music has the full record.</p>
      </div>
    );
  }

  const toPlayerTrack = (t: ReleaseDetail["tracks"][number]): PlayerTrack => ({
    id: t.id, title: t.title, artist: "Fatboy SSE", releaseTitle: release.title, releaseSlug: release.slug,
    artworkUrl: release.artwork_url, previewUrl: t.preview_url as string, durationMs: t.duration_ms ?? 30000,
  });

  return (
    <div className="tracklist">
      <div className="tracklist__head">
        <div>
          <span className="mono tracklist__kicker">Tracklist</span>
          <p>{release.tracks.length} {release.tracks.length === 1 ? "track" : "tracks"} · {playable.length} official preview{playable.length === 1 ? "" : "s"}</p>
        </div>
        {playable.length > 0 && (
          <button type="button" className="btn btn--cobalt" onClick={() => playTrack(toPlayerTrack(playable[0]))}>
            <PlayIcon width={16} height={16} /> Play previews
          </button>
        )}
      </div>
      <ol className="tracklist__rows">
        {release.tracks.map((t, i) => {
          const active = currentTrack?.id === t.id;
          const playing = active && isPlaying;
          return (
            <li key={t.id} className={active ? "is-active" : undefined}>
              <span className="mono tracklist__num">{String(t.position || i + 1).padStart(2, "0")}</span>
              <span className="tracklist__title">
                <strong>{t.title}</strong>
                {t.featured_artists && t.featured_artists.length > 0 && <em>feat. {t.featured_artists.join(", ")}</em>}
              </span>
              <span className="mono tracklist__dur">{formatDuration(t.duration_ms) || "—"}</span>
              {t.preview_url ? (
                <button
                  type="button"
                  className="tracklist__play"
                  onClick={() => playTrack(toPlayerTrack(t))}
                  aria-label={`${playing ? "Playing" : "Play preview of"} ${t.title}`}
                >
                  {playing ? <PauseIcon width={15} height={15} /> : <PlayIcon width={15} height={15} />}
                </button>
              ) : (
                <span className="tracklist__noplay mono">No preview</span>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
