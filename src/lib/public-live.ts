"use client";

import { createClient, type RealtimeChannel, type SupabaseClient } from "@supabase/supabase-js";
import { PUBLIC_LIVE_TABLES, type LiveState } from "./live";

/**
 * Single shared Supabase Realtime connection for the public site.
 *
 * - One client and one channel ("fb-public-content") for the whole browser tab.
 * - Re-renders never resubscribe; only mount/unmount starts and stops the bridge.
 * - On a dropped socket or failed channel the manager marks the state as
 *   reconnecting/offline, tells the UI to refetch immediately, and rebuilds the
 *   single channel with exponential backoff. After reconnecting it refetches
 *   again to catch up on anything missed while the socket was down.
 */

declare global {
  interface Window {
    __fbLive?: {
      state: () => LiveState;
      channels: () => string[];
      dropSocket: () => void;
      reconnect: () => void;
    };
  }
}

const CHANNEL_NAME = "fb-public-content";
const MAX_RETRY_DELAY_MS = 15000;

let client: SupabaseClient | null = null;
let channel: RealtimeChannel | null = null;
let started = false;
let state: LiveState = "connecting";
let generation = 0;
let retryCount = 0;
let retryTimer: ReturnType<typeof setTimeout> | null = null;
let healthTimer: ReturnType<typeof setInterval> | null = null;
let downSince = false;
let changeListener: (() => void) | null = null;
let stateListener: ((next: LiveState) => void) | null = null;

function setState(next: LiveState) {
  if (state === next) return;
  state = next;
  stateListener?.(next);
}

function emitChange() {
  changeListener?.();
}

function clearRetry() {
  if (retryTimer) {
    clearTimeout(retryTimer);
    retryTimer = null;
  }
}

function createBrowserClient(url: string, key: string): SupabaseClient {
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    realtime: {
      params: { eventsPerSecond: 10 },
      reconnectAfterMs: (tries: number) => [1000, 2000, 4000, 8000, 15000][Math.min(Math.max(tries - 1, 0), 4)],
    },
    global: { headers: { "x-application-name": "fatboy-sse-public-live" } },
  });
}

function scheduleRecover() {
  if (!started || retryTimer) return;
  const delay = Math.min(MAX_RETRY_DELAY_MS, 1000 * 2 ** Math.min(retryCount, 4));
  retryTimer = setTimeout(() => {
    retryTimer = null;
    void recover();
  }, delay);
}

function handleDown() {
  if (!started) return;
  retryCount += 1;
  if (!downSince) {
    downSince = true;
    // Fallback refetch: pull fresh server data as soon as the socket is gone.
    emitChange();
  }
  setState(retryCount >= 2 ? "offline" : "reconnecting");
  scheduleRecover();
}

function subscribeChannel() {
  if (!client || !started) return;
  const gen = ++generation;
  const ch = client.channel(CHANNEL_NAME);
  channel = ch;
  for (const table of PUBLIC_LIVE_TABLES) {
    ch.on("postgres_changes", { event: "*", schema: "public", table }, () => emitChange());
  }
  ch.subscribe((status, err) => {
    if (!started || gen !== generation) return;
    if (status === "SUBSCRIBED") {
      retryCount = 0;
      clearRetry();
      const wasDown = downSince;
      downSince = false;
      setState("online");
      // Catch up on changes that happened while disconnected.
      if (wasDown) emitChange();
    } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") {
      if (err) console.warn("[live] realtime channel issue:", status, err.message);
      handleDown();
    }
  });
}

async function recover() {
  if (!client || !started) return;
  generation += 1; // Ignore late callbacks from the channel being replaced.
  const old = channel;
  channel = null;
  if (old) {
    try {
      await Promise.race([
        client.removeChannel(old),
        new Promise<void>((resolve) => setTimeout(resolve, 1500)),
      ]);
    } catch {
      // Ignore removal errors; we are rebuilding the channel anyway.
    }
  }
  if (!started || !client) return;
  if (!client.realtime.isConnected()) {
    try {
      client.realtime.connect();
    } catch {
      // Reconnect scheduling below retries.
    }
  }
  subscribeChannel();
  setTimeout(() => {
    if (started && state !== "online") scheduleRecover();
  }, 10000);
}

function start() {
  if (started) return;
  started = true;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) {
    setState("offline");
    return;
  }
  client = createBrowserClient(url, key);
  subscribeChannel();
  // Watchdog: if the socket drops without a channel callback, treat it as down.
  healthTimer = setInterval(() => {
    if (started && client && state === "online" && !client.realtime.isConnected()) handleDown();
  }, 5000);
  window.__fbLive = {
    state: () => state,
    channels: () => client?.getChannels().map((ch) => ch.topic) ?? [],
    dropSocket: () => {
      if (client) void client.realtime.disconnect();
      if (started && state === "online") handleDown();
    },
    reconnect: () => {
      clearRetry();
      void recover();
    },
  };
}

function stop() {
  if (!started) return;
  started = false;
  clearRetry();
  if (healthTimer) {
    clearInterval(healthTimer);
    healthTimer = null;
  }
  generation += 1;
  const oldChannel = channel;
  const oldClient = client;
  channel = null;
  client = null;
  if (oldClient && oldChannel) void oldClient.removeChannel(oldChannel).catch(() => {});
  if (oldClient) void oldClient.realtime.disconnect();
  delete window.__fbLive;
  state = "connecting";
  retryCount = 0;
  downSince = false;
}

export function subscribePublicLive(onChange: () => void, onState: (next: LiveState) => void): () => void {
  changeListener = onChange;
  stateListener = onState;
  onState(state);
  start();
  return () => {
    if (changeListener === onChange) changeListener = null;
    if (stateListener === onState) stateListener = null;
    stop();
  };
}
