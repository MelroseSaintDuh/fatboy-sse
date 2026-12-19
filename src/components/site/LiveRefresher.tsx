"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { subscribePublicLive } from "@/lib/public-live";
import { liveStateLabel, type LiveState } from "@/lib/live";

/**
 * Mounted once in the public site layout. Keeps public Server Components in
 * sync with published content through one Supabase Realtime channel, and
 * exposes a clear live/offline state with a manual refresh as a last resort.
 */
export function LiveRefresher() {
  const router = useRouter();
  const [state, setState] = useState<LiveState>("connecting");

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | null = null;
    const scheduleRefresh = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => router.refresh(), 280);
    };
    const unsubscribe = subscribePublicLive(scheduleRefresh, setState);
    return () => {
      unsubscribe();
      if (timer) clearTimeout(timer);
    };
  }, [router]);

  // While the socket is down, fall back to periodic refetches.
  useEffect(() => {
    if (state === "online") return;
    const id = setInterval(() => router.refresh(), 15000);
    return () => clearInterval(id);
  }, [state, router]);

  return (
    <div className={`live-pill live-pill--${state}`} role="status" aria-live="polite">
      <span className="live-pill__dot" aria-hidden="true" />
      <span className="live-pill__text">{liveStateLabel(state)}</span>
      {state !== "online" ? (
        <>
          <span className="live-pill__hint">
            {state === "offline" ? "refreshing every 15s" : state === "connecting" ? "connecting" : "refetching"}
          </span>
          <button type="button" className="live-pill__btn" onClick={() => router.refresh()}>
            Refresh
          </button>
          {state !== "connecting" ? (
            <button type="button" className="live-pill__btn" onClick={() => window.__fbLive?.reconnect()}>
              Reconnect
            </button>
          ) : null}
        </>
      ) : null}
    </div>
  );
}
