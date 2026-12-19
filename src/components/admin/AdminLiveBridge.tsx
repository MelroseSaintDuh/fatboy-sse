"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { LiveState } from "@/lib/live";

const RETRY_DELAYS_MS = [2000, 4000, 8000, 15000];
const FALLBACK_REFRESH_MS = 8000;

const ADMIN_LIVE_LABEL: Record<LiveState, string> = {
  online: "Live · auto-updating",
  connecting: "Connecting live updates…",
  reconnecting: "Live updates reconnecting…",
  offline: "Live updates offline · auto-refreshing",
};

/**
 * Keeps admin screens live through the cookie-authenticated SSE stream
 * (/api/admin/live). One EventSource for the whole admin shell; reconnects with
 * backoff, refetches immediately on failure, and falls back to periodic
 * refetches until the stream is back.
 */
export function AdminLiveBridge() {
  const router = useRouter();
  const [state, setState] = useState<LiveState>("connecting");
  const retryRef = useRef<() => void>(() => {});
  const refreshRef = useRef<() => void>(() => {});

  useEffect(() => {
    let disposed = false;
    let source: EventSource | null = null;
    let retryTimer: ReturnType<typeof setTimeout> | null = null;
    let fallbackTimer: ReturnType<typeof setInterval> | null = null;
    let debounceTimer: ReturnType<typeof setTimeout> | null = null;
    let attempts = 0;
    let wasDown = false;

    const refreshNow = () => router.refresh();
    const scheduleRefresh = () => {
      if (debounceTimer) clearTimeout(debounceTimer);
      debounceTimer = setTimeout(refreshNow, 300);
    };
    refreshRef.current = refreshNow;

    const stopFallback = () => {
      if (fallbackTimer) {
        clearInterval(fallbackTimer);
        fallbackTimer = null;
      }
    };
    const startFallback = () => {
      if (fallbackTimer) return;
      fallbackTimer = setInterval(refreshNow, FALLBACK_REFRESH_MS);
    };

    const connect = () => {
      if (disposed) return;
      if (retryTimer) {
        clearTimeout(retryTimer);
        retryTimer = null;
      }
      const es = new EventSource("/api/admin/live");
      source = es;

      es.addEventListener("hello", () => {
        if (disposed || source !== es) return;
        attempts = 0;
        stopFallback();
        const recovered = wasDown;
        wasDown = false;
        setState("online");
        // Catch up on anything that changed while the stream was down.
        if (recovered) scheduleRefresh();
      });
      es.addEventListener("change", () => {
        if (disposed || source !== es) return;
        scheduleRefresh();
      });
      es.addEventListener("bye", () => {
        if (disposed || source !== es) return;
        // Planned stream rotation at the server time limit — reconnect quietly.
        es.close();
        source = null;
        retryTimer = setTimeout(connect, 400);
      });
      es.onerror = () => {
        if (disposed || source !== es) return;
        es.close();
        source = null;
        wasDown = true;
        attempts += 1;
        setState(attempts >= 2 ? "offline" : "reconnecting");
        // Fallback refetch right away, then keep refetching until reconnected.
        scheduleRefresh();
        startFallback();
        const delay = RETRY_DELAYS_MS[Math.min(attempts - 1, RETRY_DELAYS_MS.length - 1)] ?? 15000;
        retryTimer = setTimeout(connect, delay);
      };
    };

    const retry = () => {
      if (disposed) return;
      attempts = 0;
      if (source) {
        source.close();
        source = null;
      }
      if (retryTimer) {
        clearTimeout(retryTimer);
        retryTimer = null;
      }
      setState("reconnecting");
      connect();
    };
    retryRef.current = retry;

    const onOnline = () => retry();
    const onVisible = () => {
      if (document.visibilityState === "visible") scheduleRefresh();
    };
    window.addEventListener("online", onOnline);
    document.addEventListener("visibilitychange", onVisible);
    connect();

    return () => {
      disposed = true;
      if (source) source.close();
      if (retryTimer) clearTimeout(retryTimer);
      if (debounceTimer) clearTimeout(debounceTimer);
      stopFallback();
      window.removeEventListener("online", onOnline);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [router]);

  return (
    <div className={`admin-live admin-live--${state}`} role="status" aria-live="polite">
      <span className="admin-live__dot" aria-hidden="true" />
      <span className="admin-live__label">{ADMIN_LIVE_LABEL[state]}</span>
      {state !== "online" ? (
        <span className="admin-live__actions">
          <button type="button" className="admin-live__btn" onClick={() => refreshRef.current()}>
            Refresh
          </button>
          {state !== "connecting" ? (
            <button type="button" className="admin-live__btn" onClick={() => retryRef.current()}>
              Reconnect
            </button>
          ) : null}
        </span>
      ) : null}
    </div>
  );
}
