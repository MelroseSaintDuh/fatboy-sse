import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  ADMIN_LIVE_TABLES,
  PRIVATE_LIVE_EXCLUDED_TABLES,
  PUBLIC_LIVE_TABLES,
  liveStateLabel,
} from "../../src/lib/live";

const root = process.cwd();
const realtimeSql = readFileSync(join(root, "supabase/realtime.sql"), "utf8");
const schemaSql = readFileSync(join(root, "supabase/schema.sql"), "utf8");

describe("live table surface", () => {
  it("publishes the public content tables the public site renders", () => {
    for (const table of ["releases", "tracks", "videos", "announcements", "events", "social_posts", "press_items", "portfolio_items", "photos", "navigation_items"]) {
      expect(PUBLIC_LIVE_TABLES).toContain(table);
    }
  });

  it("never exposes private, auth, log or admin-only tables on the public channel", () => {
    for (const table of PRIVATE_LIVE_EXCLUDED_TABLES) {
      expect(PUBLIC_LIVE_TABLES).not.toContain(table);
    }
    expect(PUBLIC_LIVE_TABLES).not.toContain("bookings");
    expect(PUBLIC_LIVE_TABLES).not.toContain("site_settings");
    expect(PUBLIC_LIVE_TABLES).not.toContain("admin_users");
    expect(PUBLIC_LIVE_TABLES).not.toContain("admin_sessions");
    expect(PUBLIC_LIVE_TABLES).not.toContain("activity_logs");
  });

  it("gives every admin-watched table a live-change trigger in SQL", () => {
    for (const table of ADMIN_LIVE_TABLES) {
      expect(realtimeSql).toContain(`'${table}'`);
    }
    // Session/credential, blob, rate-limit and feed tables never trigger admin refreshes.
    for (const table of ["admin_sessions", "media_blobs", "rate_limits", "live_changes"]) {
      expect(ADMIN_LIVE_TABLES).not.toContain(table);
    }
  });

  it("adds only public content tables to the realtime publication", () => {
    const addBlock = realtimeSql.slice(
      realtimeSql.indexOf("foreach t in array array[\n    'releases'"),
      realtimeSql.indexOf("loop\n    if not exists", realtimeSql.indexOf("foreach t in array array[\n    'releases'"))
    );
    for (const table of PUBLIC_LIVE_TABLES) expect(addBlock).toContain(`'${table}'`);
    for (const table of PRIVATE_LIVE_EXCLUDED_TABLES) expect(addBlock).not.toContain(`'${table}'`);
    expect(addBlock).not.toContain("'bookings'");
    expect(addBlock).not.toContain("'site_settings'");
    expect(realtimeSql).toContain("alter publication supabase_realtime drop table");
  });

  it("grants anon SELECT only on public content tables", () => {
    const grant = realtimeSql.match(/grant select on ([^;]+)\s+to anon, authenticated;/);
    expect(grant).toBeTruthy();
    for (const table of PUBLIC_LIVE_TABLES) expect(grant?.[1]).toContain(`public.${table}`);
    for (const table of PRIVATE_LIVE_EXCLUDED_TABLES) expect(grant?.[1]).not.toContain(table);
  });

  it("keeps schema.sql in sync with the realtime migration", () => {
    expect(schemaSql).toContain("public read published announcements");
    expect(schemaSql).toContain("create table if not exists public.live_changes");
    expect(schemaSql).toContain("alter publication supabase_realtime drop table");
  });

  it("has a clear label for every live state", () => {
    expect(liveStateLabel("online")).toMatch(/live/i);
    expect(liveStateLabel("reconnecting")).toMatch(/reconnect/i);
    expect(liveStateLabel("offline")).toMatch(/offline/i);
    expect(liveStateLabel("connecting")).toMatch(/connect/i);
  });
});
