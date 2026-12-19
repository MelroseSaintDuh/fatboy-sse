/**
 * Live-update surface shared by the public site and the admin.
 *
 * Public pages subscribe to Supabase Realtime as `anon`. Only these tables are
 * in the `supabase_realtime` publication, and RLS restricts `anon` to rows the
 * public site is allowed to render (published / verified / visible only).
 *
 * Private tables are deliberately NOT published:
 * - admin_users, admin_sessions, media_blobs, activity_logs, rate_limits, live_changes
 * - bookings, site_settings, seo_entries, media_assets (admin-only data; the
 *   admin receives live changes over the cookie-authenticated stream
 *   /api/admin/live, backed by the private live_changes feed).
 */
export const PUBLIC_LIVE_TABLES = [
  "releases",
  "tracks",
  "videos",
  "social_posts",
  "announcements",
  "events",
  "press_items",
  "portfolio_items",
  "photos",
  "navigation_items",
] as const;

/** Tables the admin stream watches. Kept in sync with supabase/realtime.sql triggers. */
export const ADMIN_LIVE_TABLES = [
  "announcements",
  "events",
  "releases",
  "tracks",
  "videos",
  "social_posts",
  "press_items",
  "portfolio_items",
  "photos",
  "bookings",
  "navigation_items",
  "site_settings",
  "seo_entries",
  "media_assets",
  "admin_users",
  "activity_logs",
] as const;

/** Tables that must never be readable by anon and must never enter the realtime publication. */
export const PRIVATE_LIVE_EXCLUDED_TABLES = [
  "admin_users",
  "admin_sessions",
  "media_blobs",
  "activity_logs",
  "rate_limits",
  "live_changes",
  "bookings",
  "site_settings",
  "seo_entries",
  "media_assets",
] as const;

export type LiveState = "connecting" | "online" | "reconnecting" | "offline";

export function liveStateLabel(state: LiveState): string {
  switch (state) {
    case "online":
      return "Live updates on";
    case "connecting":
      return "Connecting live updates";
    case "reconnecting":
      return "Live updates reconnecting";
    case "offline":
      return "Live updates offline";
  }
}
