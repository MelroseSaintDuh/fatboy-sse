"use client";

import Image from "next/image";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { PlayerTrack } from "@/lib/types";
import { formatSeconds } from "@/lib/format";
import { NextIcon, PauseIcon, PlayIcon, PrevIcon, QueueIcon, VolumeIcon, MuteIcon, CloseIcon, SearchIcon } from "@/components/ui/Icons";

interface PlayerContextValue {
  queue: PlayerTrack[];
  currentTrack: PlayerTrack | null;
  isPlaying: boolean;
  started: boolean;
  currentTime: number;
  duration: number;
  error: string | null;
  queueOpen: boolean;
  playTrack: (track: PlayerTrack) => void;
  playRelease: (releaseSlug: string) => void;
  toggle: () => void;
  next: () => void;
  prev: () => void;
  seek: (seconds: number) => void;
  setQueueOpen: (open: boolean) => void;
}

const PlayerContext = createContext<PlayerContextValue | null>(null);

export function usePlayer(): PlayerContextValue {
  const ctx = useContext(PlayerContext);
  if (!ctx) throw new Error("usePlayer must be used inside MusicPlayerProvider");
  return ctx;
}

export function MusicPlayerProvider({ tracks, children }: { tracks: PlayerTrack[]; children: ReactNode }) {
  const [queue, setQueue] = useState<PlayerTrack[]>(tracks);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [started, setStarted] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolumeState] = useState(0.8);
  const [muted, setMuted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [queueOpen, setQueueOpen] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const queueRef = useRef(queue);
  const indexRef = useRef(currentIndex);
  const startedRef = useRef(started);
  const pendingPlayRef = useRef(false);

  // Keep event-handler refs in sync after React commits, never during render.
  useEffect(() => { queueRef.current = queue; }, [queue]);
  useEffect(() => { indexRef.current = currentIndex; }, [currentIndex]);
  useEffect(() => { startedRef.current = started; }, [started]);

  const goTo = useCallback((rawIndex: number, shouldPlay: boolean) => {
    const q = queueRef.current;
    if (q.length === 0) return;
    const bounded = ((rawIndex % q.length) + q.length) % q.length;
    pendingPlayRef.current = shouldPlay;
    indexRef.current = bounded;
    startedRef.current = true;
    setCurrentIndex(bounded);
    setStarted(true);
    setError(null);
    setCurrentTime(0);
    setDuration(0);
  }, []);

  const next = useCallback(() => goTo(indexRef.current + 1, true), [goTo]);

  // One and only one Audio instance for the whole site.
  useEffect(() => {
    const audio = new Audio();
    audio.preload = "metadata";
    audio.volume = volume;
    audioRef.current = audio;

    const onTime = () => setCurrentTime(audio.currentTime || 0);
    const onLoaded = () => setDuration(Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 0);
    const onPlay = () => setIsPlaying(true);
    const onPause = () => setIsPlaying(false);
    const onEnded = () => {
      const q = queueRef.current;
      if (q.length <= 1) return;
      const idx = (((indexRef.current + 1) % q.length) + q.length) % q.length;
      pendingPlayRef.current = true;
      indexRef.current = idx;
      setCurrentIndex(idx);
      setCurrentTime(0);
      setDuration(0);
    };
    const onError = () => {
      if (!audio.src) return;
      setError("This preview could not play. Try another track.");
      setIsPlaying(false);
    };

    audio.addEventListener("timeupdate", onTime);
    audio.addEventListener("loadedmetadata", onLoaded);
    audio.addEventListener("durationchange", onLoaded);
    audio.addEventListener("play", onPlay);
    audio.addEventListener("pause", onPause);
    audio.addEventListener("ended", onEnded);
    audio.addEventListener("error", onError);

    return () => {
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
      audio.removeEventListener("timeupdate", onTime);
      audio.removeEventListener("loadedmetadata", onLoaded);
      audio.removeEventListener("durationchange", onLoaded);
      audio.removeEventListener("play", onPlay);
      audio.removeEventListener("pause", onPause);
      audio.removeEventListener("ended", onEnded);
      audio.removeEventListener("error", onError);
      audioRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Load the selected preview only after the visitor asks for playback.
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !started) return;
    const track = queueRef.current[currentIndex];
    if (!track) return;
    if (audio.dataset.trackId !== track.id) {
      audio.dataset.trackId = track.id;
      audio.src = track.previewUrl;
      audio.load();
    }
    if (pendingPlayRef.current) {
      pendingPlayRef.current = false;
      audio.play().catch(() => {
        setError("Playback was blocked. Press play to start the preview.");
        setIsPlaying(false);
      });
    }
  }, [currentIndex, started]);

  const toggle = useCallback(() => {
    const audio = audioRef.current;
    const q = queueRef.current;
    if (!audio || q.length === 0) return;
    setError(null);
    if (!startedRef.current) {
      pendingPlayRef.current = true;
      startedRef.current = true;
      setStarted(true);
      return;
    }
    if (audio.paused) {
      audio.play().catch(() => {
        setError("Playback was blocked. Press play to start the preview.");
        setIsPlaying(false);
      });
    } else {
      audio.pause();
    }
  }, []);

  const prev = useCallback(() => {
    const audio = audioRef.current;
    if (audio && audio.currentTime > 3) {
      audio.currentTime = 0;
      setCurrentTime(0);
      return;
    }
    goTo(indexRef.current - 1, true);
  }, [goTo]);

  const playTrack = useCallback(
    (track: PlayerTrack) => {
      let idx = queueRef.current.findIndex((t) => t.id === track.id);
      if (idx === -1) {
        const updated = [...queueRef.current, track];
        queueRef.current = updated;
        setQueue(updated);
        idx = updated.length - 1;
      }
      goTo(idx, true);
    },
    [goTo]
  );

  const playRelease = useCallback(
    (releaseSlug: string) => {
      const idx = queueRef.current.findIndex((t) => t.releaseSlug === releaseSlug);
      if (idx !== -1) goTo(idx, true);
    },
    [goTo]
  );

  const seek = useCallback((seconds: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    const max = Number.isFinite(audio.duration) ? audio.duration : 30;
    audio.currentTime = Math.min(Math.max(0, seconds), max || 0);
    setCurrentTime(audio.currentTime);
  }, []);

  const setVolume = useCallback((v: number) => {
    const audio = audioRef.current;
    const clamped = Math.min(1, Math.max(0, v));
    setVolumeState(clamped);
    if (audio) {
      audio.volume = clamped;
      audio.muted = clamped === 0;
    }
    setMuted(clamped === 0);
  }, []);

  const toggleMute = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const nextMuted = !audio.muted;
    audio.muted = nextMuted;
    setMuted(nextMuted);
  }, []);

  const currentTrack = queue[currentIndex] ?? null;
  const value = useMemo<PlayerContextValue>(
    () => ({ queue, currentTrack, isPlaying, started, currentTime, duration, error, queueOpen, playTrack, playRelease, toggle, next, prev, seek, setQueueOpen }),
    [queue, currentTrack, isPlaying, started, currentTime, duration, error, queueOpen, playTrack, playRelease, toggle, next, prev, seek]
  );

  return (
    <PlayerContext.Provider value={value}>
      {children}
      <PlayerDeck muted={muted} volume={volume} onVolume={setVolume} onToggleMute={toggleMute} />
    </PlayerContext.Provider>
  );
}

function PlayerDeck({ muted, volume, onVolume, onToggleMute }: { muted: boolean; volume: number; onVolume: (v: number) => void; onToggleMute: () => void }) {
  const { queue, currentTrack, isPlaying, started, currentTime, duration, error, queueOpen, playTrack, toggle, next, prev, seek, setQueueOpen } = usePlayer();
  const [query, setQuery] = useState("");
  const max = duration > 0 ? duration : 30;
  const pct = Math.min(100, Math.max(0, (currentTime / max) * 100));
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return queue.map((t, i) => ({ t, i }));
    return queue.map((t, i) => ({ t, i })).filter(({ t }) => `${t.title} ${t.releaseTitle}`.toLowerCase().includes(q));
  }, [queue, query]);

  return (
    <section className="player" aria-label="Music player" data-queue-open={queueOpen ? "true" : "false"}>
      {queueOpen && (
        <div className="player__queue" id="player-queue" aria-label="Track list">
          <div className="player__queue-head">
            <div>
              <span className="mono player__queue-kicker">Preview deck</span>
              <strong>{queue.length} tracks</strong>
            </div>
            <label className="player__queue-search">
              <span className="sr-only">Search tracks in the player</span>
              <SearchIcon width={16} height={16} />
              <input type="search" placeholder="Search tracks or projects" value={query} onChange={(e) => setQuery(e.target.value)} />
            </label>
            <button type="button" className="icon-btn" onClick={() => setQueueOpen(false)} aria-label="Close track list">
              <CloseIcon />
            </button>
          </div>
          <p className="player__queue-note">Official 30-second previews via Apple Music. Full songs open on the streaming services.</p>
          <ol className="player__queue-list">
            {filtered.map(({ t, i }) => (
              <li key={t.id}>
                <button type="button" className="player__queue-item" aria-current={t.id === currentTrack?.id ? "true" : undefined} onClick={() => playTrack(t)}>
                  <span className="mono player__queue-num">{String(i + 1).padStart(2, "0")}</span>
                  <span className="player__queue-text">
                    <strong>{t.title}</strong>
                    <span>{t.releaseTitle}</span>
                  </span>
                  {t.id === currentTrack?.id && isPlaying ? <span className="player__eq" aria-label="Playing"><i /><i /><i /></span> : <PlayIcon width={16} height={16} />}
                </button>
              </li>
            ))}
            {filtered.length === 0 && <li className="player__queue-empty">No tracks match “{query}”.</li>}
          </ol>
        </div>
      )}

      <div className="player__bar">
        <div className="player__now">
          {currentTrack?.artworkUrl ? (
            <Image src={currentTrack.artworkUrl} alt="" width={56} height={56} className="player__art" />
          ) : (
            <span className="player__art player__art--empty" aria-hidden="true">SSE</span>
          )}
          <div className="player__meta">
            <span className="mono player__eyebrow">{isPlaying ? "Now playing" : started ? "Paused" : "Preview deck"}</span>
            <strong className="player__title">{currentTrack ? currentTrack.title : "No previews loaded"}</strong>
            <span className="player__release">{currentTrack ? `${currentTrack.artist} · ${currentTrack.releaseTitle}` : "Add a track with a preview URL in Admin"}</span>
          </div>
        </div>

        <div className="player__controls">
          <button type="button" className="player__ctrl" onClick={prev} aria-label="Previous track" disabled={queue.length < 2}>
            <PrevIcon />
          </button>
          <button type="button" className="player__play" onClick={toggle} aria-label={isPlaying ? "Pause preview" : "Play preview"} disabled={!currentTrack}>
            {isPlaying ? <PauseIcon width={22} height={22} /> : <PlayIcon width={22} height={22} />}
          </button>
          <button type="button" className="player__ctrl" onClick={next} aria-label="Next track" disabled={queue.length < 2}>
            <NextIcon />
          </button>
        </div>

        <div className="player__scrub">
          <span className="mono player__time">{formatSeconds(currentTime)}</span>
          <div className="player__range-wrap">
            <div className="player__range-track" aria-hidden="true"><span style={{ width: `${pct}%` }} /></div>
            <input
              type="range"
              min={0}
              max={max}
              step={0.1}
              value={Math.min(currentTime, max)}
              onChange={(e) => seek(Number(e.target.value))}
              aria-label="Preview progress"
              disabled={!currentTrack}
            />
          </div>
          <span className="mono player__time">{formatSeconds(duration || (started ? 30 : 0))}</span>
        </div>

        <div className="player__extras">
          <button type="button" className="player__ctrl player__mute" onClick={onToggleMute} aria-label={muted ? "Unmute" : "Mute"}>
            {muted || volume === 0 ? <MuteIcon /> : <VolumeIcon />}
          </button>
          <input
            className="player__volume"
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={muted ? 0 : volume}
            onChange={(e) => onVolume(Number(e.target.value))}
            aria-label="Volume"
          />
          <button type="button" className="player__queue-btn" onClick={() => setQueueOpen(!queueOpen)} aria-expanded={queueOpen} aria-controls="player-queue">
            <QueueIcon width={18} height={18} />
            <span>Tracks</span>
          </button>
        </div>

        <div className="player__mobile-progress" aria-hidden="true"><span style={{ width: `${pct}%` }} /></div>
      </div>
      {error && <p className="player__error" role="status">{error}</p>}
    </section>
  );
}
