"use client";

import { usePlayer } from "./Player";
import { PauseIcon, PlayIcon } from "@/components/ui/Icons";

export function PlayReleaseButton({ releaseSlug, label = "Play preview", compact = false }: { releaseSlug: string; label?: string; compact?: boolean }) {
  const { queue, currentTrack, isPlaying, playRelease, toggle } = usePlayer();
  const hasTracks = queue.some((t) => t.releaseSlug === releaseSlug);
  if (!hasTracks) return null;
  const isCurrent = currentTrack?.releaseSlug === releaseSlug;
  const playing = isCurrent && isPlaying;
  return (
    <button
      type="button"
      className={compact ? "play-chip" : "btn btn--ink play-btn"}
      onClick={() => {
        if (isCurrent) toggle();
        else playRelease(releaseSlug);
      }}
      aria-label={playing ? `Pause preview of ${label.replace(/^Play /, "")}` : `${label}`}
    >
      {playing ? <PauseIcon width={16} height={16} /> : <PlayIcon width={16} height={16} />}
      <span>{playing ? "Pause preview" : label}</span>
    </button>
  );
}
