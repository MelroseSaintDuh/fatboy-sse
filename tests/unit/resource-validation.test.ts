import { describe, expect, it } from "vitest";
import { RESOURCES } from "@/lib/admin-resources";
import { formValuesFromObject, toLocalInput, validateResourceInput } from "@/lib/resource-validation";

const UUID = "11111111-1111-4111-8111-111111111111";

function release(overrides: Record<string, unknown> = {}) {
  return {
    title: "Test Release", slug: "", kind: "single", release_date: "2025-01-10", artwork_url: "", artwork_alt: "",
    label: "", featured_artists: "Guest One, Guest Two", description: "", credits: "",
    streaming_links: '{"apple_music":"https://music.apple.com/us/album/1","spotify":""}',
    embed_url: "", source_name: "", source_url: "", apple_collection_id: "", copyright: "", sort_order: "0",
    featured: "on", status: "draft", published_at: "",
    ...overrides,
  };
}

describe("resource validation: releases", () => {
  it("derives a slug from the title and cleans links and tags", () => {
    const res = validateResourceInput(RESOURCES.releases, release({ title: "Late Night & Friends!" }));
    expect(res.success).toBe(true);
    expect(res.data?.slug).toBe("late-night-and-friends");
    expect(res.data?.featured).toBe(true);
    expect(res.data?.featured_artists).toEqual(["Guest One", "Guest Two"]);
    expect(res.data?.streaming_links).toEqual({ apple_music: "https://music.apple.com/us/album/1" });
    expect(res.data?.published_at).toBeNull();
  });

  it("stamps published_at when publishing without a date, clears it for drafts", () => {
    const pub = validateResourceInput(RESOURCES.releases, release({ status: "published" }));
    expect(pub.success).toBe(true);
    expect(typeof pub.data?.published_at).toBe("string");
    const draft = validateResourceInput(RESOURCES.releases, release({ status: "draft", published_at: "2025-02-01T10:00" }));
    expect(draft.success).toBe(true);
    expect(draft.data?.published_at).toBeNull();
  });

  it("keeps an explicit publish date and normalises local input to UTC", () => {
    const res = validateResourceInput(RESOURCES.releases, release({ status: "scheduled", published_at: "2027-03-04T15:30" }));
    expect(res.success).toBe(true);
    expect(res.data?.published_at).toBe("2027-03-04T15:30:00.000Z");
  });

  it("requires a publish date for scheduled content", () => {
    const res = validateResourceInput(RESOURCES.releases, release({ status: "scheduled", published_at: "" }));
    expect(res.success).toBe(false);
    expect(res.errors?.published_at).toMatch(/publish date/i);
  });

  it("rejects invalid JSON, non-http links and missing required fields", () => {
    const badJson = validateResourceInput(RESOURCES.releases, release({ streaming_links: "{not json" }));
    expect(badJson.success).toBe(false);
    expect(badJson.errors?.streaming_links).toMatch(/valid JSON/i);

    const badUrl = validateResourceInput(RESOURCES.releases, release({ streaming_links: '{"apple_music":"javascript:alert(1)"}' }));
    expect(badUrl.success).toBe(false);

    const missing = validateResourceInput(RESOURCES.releases, release({ title: "  ", kind: "podcast" }));
    expect(missing.success).toBe(false);
    expect(missing.errors?.title).toBeTruthy();
    expect(missing.errors?.kind).toBeTruthy();
  });

  it("rejects a slug that normalises to nothing", () => {
    const res = validateResourceInput(RESOURCES.releases, release({ title: "!!!", slug: "???" }));
    expect(res.success).toBe(false);
    expect(res.errors?.slug).toBeTruthy();
  });
});

describe("resource validation: other modules", () => {
  it("requires a valid UUID release for tracks", () => {
    const base = { release_id: UUID, position: "2", title: "Track Two", duration_ms: "176000", preview_url: "https://audio.apple.com/preview.m4a", apple_track_id: "", featured_artists: "" };
    expect(validateResourceInput(RESOURCES.tracks, base).success).toBe(true);
    const bad = validateResourceInput(RESOURCES.tracks, { ...base, release_id: "not-a-uuid", title: "" });
    expect(bad.success).toBe(false);
    expect(bad.errors?.release_id).toBeTruthy();
    expect(bad.errors?.title).toBeTruthy();
  });

  it("validates videos, social posts, events and press items", () => {
    const video = validateResourceInput(RESOURCES.videos, {
      title: "New Video", slug: "", youtube_id: "abcdefghijk", category: "music_video", collection: "Music videos",
      thumbnail_url: "", description: "", duration: "3:10", source_name: "", source_url: "", sort_order: "10", featured: "", status: "published", published_at: "",
    });
    expect(video.success).toBe(true);
    expect(video.data?.slug).toBe("new-video");
    expect(validateResourceInput(RESOURCES.videos, { ...formValuesFromObject(RESOURCES.videos, {}), title: "X", youtube_id: "bad id!", category: "nope", status: "draft" }).success).toBe(false);

    const social = validateResourceInput(RESOURCES.social, {
      platform: "instagram", caption: "Behind the scenes", post_url: "https://www.instagram.com/p/abc/", thumbnail_url: "", posted_at: "2025-05-01", source_note: "Curated official link", featured: "", status: "draft", published_at: "",
    });
    expect(social.success).toBe(true);
    expect(validateResourceInput(RESOURCES.social, { ...formValuesFromObject(RESOURCES.social, {}), platform: "myspace", caption: "x", post_url: "ftp://x", status: "draft" }).success).toBe(false);

    const event = validateResourceInput(RESOURCES.events, {
      title: "Show", slug: "", starts_at: "2027-08-01T20:00", ends_at: "", venue: "Room", city: "Newark", region: "NJ", event_type: "club_show", event_status: "announced", ticket_url: "", image_url: "", description: "", featured: "", status: "scheduled", published_at: "2027-01-01T00:00",
    });
    expect(event.success).toBe(true);
    expect(event.data?.starts_at).toBe("2027-08-01T20:00:00.000Z");
    expect(validateResourceInput(RESOURCES.events, { ...formValuesFromObject(RESOURCES.events, {}), title: "Show", starts_at: "", event_type: "club_show", event_status: "announced", status: "draft" }).errors?.starts_at).toBeTruthy();

    const press = validateResourceInput(RESOURCES.press, {
      title: "Feature", outlet: "Magazine", kind: "interview", url: "https://example.com/story", published_at: "2025-02-02", excerpt: "", image_url: "", sort_order: "1", verified: "on", featured: "", status: "published",
    });
    expect(press.success).toBe(true);
    expect(validateResourceInput(RESOURCES.press, { ...formValuesFromObject(RESOURCES.press, {}), title: "X", outlet: "Y", kind: "interview", url: "example.com", status: "draft" }).success).toBe(false);
  });

  it("requires alt text and a valid status on photos", () => {
    const base = { title: "Press shot", image_url: "https://res.cloudinary.com/saintscloud/image/upload/a.jpg", alt: "", credit: "", category: "press", sort_order: "1", status: "published" };
    const bad = validateResourceInput(RESOURCES.photos, base);
    expect(bad.success).toBe(false);
    expect(bad.errors?.alt).toBeTruthy();
    expect(validateResourceInput(RESOURCES.photos, { ...base, alt: "Fatboy SSE at a press event" }).success).toBe(true);
  });
});

describe("form helpers", () => {
  it("round-trips database values into form values", () => {
    const values = formValuesFromObject(RESOURCES.releases, {
      title: "Tape", slug: "tape", kind: "mixtape", featured_artists: ["A", "B"], streaming_links: { spotify: "https://open.spotify.com/x" },
      featured: true, published_at: "2026-01-02T03:04:00.000Z", status: "published", sort_order: 3,
    });
    expect(values.featured_artists).toBe("A, B");
    expect(values.featured).toBe(true);
    expect(values.published_at).toBe("2026-01-02T03:04");
    expect(String(values.streaming_links)).toContain("spotify");
    expect(toLocalInput("bad-date")).toBe("");
  });

  it("has complete, safe configuration for every module and navigation entry", () => {
    const permissions = ["dashboard:read", "music:read", "music:write", "videos:read", "videos:write", "social:read", "social:write", "announcements:read", "announcements:write", "events:read", "events:write", "bookings:read", "bookings:write", "press:read", "press:write", "portfolio:read", "portfolio:write", "photography:read", "photography:write", "media:read", "media:write", "seo:read", "seo:write", "settings:read", "settings:write", "users:read", "users:write", "activity:read"];
    for (const [key, r] of Object.entries(RESOURCES)) {
      expect(r.key, key).toBe(key);
      expect(permissions).toContain(r.readPermission);
      expect(permissions).toContain(r.writePermission);
      expect(r.fields.some((f) => f.name === r.titleField), `${key} titleField`).toBe(true);
      expect(r.columns.length, `${key} columns`).toBeGreaterThan(1);
      for (const f of r.fields) expect(f.name).toMatch(/^[a-z][a-z0-9_]*$/);
      expect(new Set(r.fields.map((f) => f.name)).size, `${key} duplicate field names`).toBe(r.fields.length);
      if (r.statusField) expect(r.fields.some((f) => f.name === "status" && f.type === "select")).toBe(true);
      if (r.slugFrom) expect(r.fields.some((f) => f.name === "slug")).toBe(true);
    }
    expect(Object.keys(RESOURCES).sort()).toEqual(["announcements", "events", "photos", "portfolio", "press", "releases", "social", "tracks", "videos"]);
  });
});
