import {
  BOOKING_CATEGORIES, BOOKING_STATUSES, EVENT_TYPES, PLATFORMS, PORTFOLIO_CATEGORIES, PRESS_KINDS, PUBLISH_STATUSES, RELEASE_KINDS, VIDEO_CATEGORIES,
} from "./constants";
import type { Permission } from "./types";

export type FieldType = "text" | "textarea" | "select" | "date" | "datetime" | "number" | "checkbox" | "url" | "json" | "tags" | "image" | "release";

export interface FieldDef {
  name: string;
  label: string;
  type: FieldType;
  required?: boolean;
  options?: { value: string; label: string }[];
  help?: string;
  placeholder?: string;
  rows?: number;
  full?: boolean;
  max?: number;
}

export interface ListColumn {
  key: string;
  label: string;
  type?: "text" | "status" | "bool" | "date" | "datetime" | "image";
}

export interface ResourceDef {
  key: string;
  table: string;
  label: string;
  singular: string;
  description: string;
  readPermission: Permission;
  writePermission: Permission;
  slugFrom?: string;
  titleField: string;
  statusField?: boolean;
  publishedField?: boolean;
  orderBy: string;
  listSql: string;
  columns: ListColumn[];
  fields: FieldDef[];
  publicPath?: "music" | "videos";
}

const STATUS_OPTIONS = PUBLISH_STATUSES.map((s) => ({ value: s, label: s.charAt(0).toUpperCase() + s.slice(1) }));
const opts = (arr: readonly { value: string; label: string }[]) => arr.map((o) => ({ value: o.value, label: o.label }));

const STATUS_FIELDS: FieldDef[] = [
  { name: "status", label: "Publish status", type: "select", options: STATUS_OPTIONS, required: true, help: "Published items appear immediately. Scheduled items appear when the publish date passes." },
  { name: "published_at", label: "Publish date / time (UTC)", type: "datetime", help: "Required for scheduled items. Leave empty when publishing now." },
];

export const RESOURCES: Record<string, ResourceDef> = {
  releases: {
    key: "releases", table: "releases", label: "Music", singular: "Release", titleField: "title",
    description: "Albums, mixtapes, singles, collaborations and featured appearances.",
    readPermission: "music:read", writePermission: "music:write", slugFrom: "title", statusField: true, publishedField: true, publicPath: "music",
    orderBy: "release_date desc nulls last, title asc",
    listSql: `select r.*, (select count(*)::int from tracks t where t.release_id = r.id) as track_count from releases r order by r.release_date desc nulls last, r.title asc limit 250`,
    columns: [
      { key: "artwork_url", label: "", type: "image" }, { key: "title", label: "Title" }, { key: "kind", label: "Kind" },
      { key: "release_date", label: "Released", type: "date" }, { key: "track_count", label: "Tracks" },
      { key: "featured", label: "Featured", type: "bool" }, { key: "status", label: "Status", type: "status" },
    ],
    fields: [
      { name: "title", label: "Title", type: "text", required: true, max: 200 },
      { name: "slug", label: "Slug", type: "text", max: 110, help: "Leave blank to build it from the title. Changing a published slug breaks old links." },
      { name: "kind", label: "Kind", type: "select", options: opts(RELEASE_KINDS), required: true },
      { name: "release_date", label: "Release date", type: "date" },
      { name: "artwork_url", label: "Artwork", type: "image", full: true, help: "Upload a square JPG/PNG/WebP or paste an official artwork URL." },
      { name: "artwork_alt", label: "Artwork alt text", type: "text", max: 240 },
      { name: "label", label: "Label", type: "text", max: 160 },
      { name: "featured_artists", label: "Featured artists", type: "tags", help: "Comma-separated names." },
      { name: "description", label: "Description", type: "textarea", rows: 4, full: true, max: 2000 },
      { name: "credits", label: "Credits", type: "textarea", rows: 3, full: true, max: 2000 },
      { name: "streaming_links", label: "Official streaming links (JSON)", type: "json", full: true, help: 'Keys such as apple_music, spotify, youtube, amazon_music, soundcloud, tidal. Values must be https URLs. Example: {"apple_music":"https://music.apple.com/..."}' },
      { name: "embed_url", label: "Official embed URL", type: "url", full: true, help: "Apple Music or Spotify embed URL. Only official embed sources." },
      { name: "source_name", label: "Source name", type: "text", max: 120 },
      { name: "source_url", label: "Source URL", type: "url" },
      { name: "apple_collection_id", label: "Apple Music collection ID", type: "text", max: 40 },
      { name: "copyright", label: "Copyright line", type: "text", max: 240 },
      { name: "sort_order", label: "Sort order", type: "number" },
      { name: "featured", label: "Feature on homepage", type: "checkbox" },
      ...STATUS_FIELDS,
    ],
  },
  tracks: {
    key: "tracks", table: "tracks", label: "Tracks", singular: "Track", titleField: "title",
    description: "Tracklists and official preview URLs. Never upload full copyrighted audio.",
    readPermission: "music:read", writePermission: "music:write",
    orderBy: "position asc",
    listSql: `select t.*, r.title as release_title from tracks t left join releases r on r.id = t.release_id order by r.release_date desc nulls last, t.position asc limit 400`,
    columns: [
      { key: "release_title", label: "Release" }, { key: "position", label: "#" }, { key: "title", label: "Track" },
      { key: "duration_ms", label: "Duration (ms)" }, { key: "preview_url", label: "Preview URL" },
    ],
    fields: [
      { name: "release_id", label: "Release", type: "release", required: true },
      { name: "position", label: "Position", type: "number" },
      { name: "title", label: "Track title", type: "text", required: true, max: 200 },
      { name: "duration_ms", label: "Duration in milliseconds", type: "number", help: "Example: 176000 for 2:56." },
      { name: "preview_url", label: "Official preview URL", type: "url", full: true, help: "Use supplied 30-second promotional preview URLs (for example from Apple Music). Do not paste full-song audio files." },
      { name: "apple_track_id", label: "Apple Music track ID", type: "text", max: 40 },
      { name: "featured_artists", label: "Featured artists", type: "tags" },
    ],
  },
  videos: {
    key: "videos", table: "videos", label: "Videos", singular: "Video", titleField: "title",
    description: "Official music videos, freestyles, interviews, comedy, BTS, performances, collaborations and shorts.",
    readPermission: "videos:read", writePermission: "videos:write", slugFrom: "title", statusField: true, publishedField: true, publicPath: "videos",
    orderBy: "sort_order asc, published_at desc nulls last",
    listSql: `select * from videos order by sort_order asc, published_at desc nulls last limit 300`,
    columns: [
      { key: "thumbnail_url", label: "", type: "image" }, { key: "title", label: "Title" }, { key: "category", label: "Category" },
      { key: "collection", label: "Collection" }, { key: "published_at", label: "Published", type: "datetime" },
      { key: "featured", label: "Featured", type: "bool" }, { key: "status", label: "Status", type: "status" },
    ],
    fields: [
      { name: "title", label: "Title", type: "text", required: true, max: 240 },
      { name: "slug", label: "Slug", type: "text", max: 120, help: "Leave blank to build it from the title." },
      { name: "youtube_id", label: "YouTube video ID", type: "text", required: true, max: 20, help: "The 11-character ID from the official YouTube URL." },
      { name: "category", label: "Category", type: "select", options: opts(VIDEO_CATEGORIES), required: true },
      { name: "collection", label: "Collection", type: "text", max: 120, help: "Used by the collection filter, e.g. Music videos, Interviews, Comedy & shorts." },
      { name: "thumbnail_url", label: "Thumbnail", type: "image", full: true, help: "Leave blank to derive the thumbnail from YouTube." },
      { name: "description", label: "Description", type: "textarea", rows: 4, full: true, max: 2000 },
      { name: "duration", label: "Duration label", type: "text", max: 20, placeholder: "e.g. 3:24" },
      { name: "source_name", label: "Source name", type: "text", max: 160 },
      { name: "source_url", label: "Source URL", type: "url" },
      { name: "sort_order", label: "Sort order", type: "number" },
      { name: "featured", label: "Featured", type: "checkbox" },
      ...STATUS_FIELDS,
    ],
  },
  social: {
    key: "social", table: "social_posts", label: "The Wire", singular: "Social post", titleField: "caption",
    description: "Human-curated official post links. The site never scrapes or fakes a live feed.",
    readPermission: "social:read", writePermission: "social:write", statusField: true, publishedField: true,
    orderBy: "featured desc, coalesce(posted_at, published_at, created_at) desc",
    listSql: `select * from social_posts order by featured desc, coalesce(posted_at, published_at, created_at) desc limit 250`,
    columns: [
      { key: "thumbnail_url", label: "", type: "image" }, { key: "caption", label: "Caption" }, { key: "platform", label: "Platform" },
      { key: "posted_at", label: "Posted", type: "date" }, { key: "featured", label: "Featured", type: "bool" }, { key: "status", label: "Status", type: "status" },
    ],
    fields: [
      { name: "platform", label: "Platform", type: "select", options: opts(PLATFORMS), required: true },
      { name: "caption", label: "Caption", type: "textarea", rows: 3, required: true, full: true, max: 1000 },
      { name: "post_url", label: "Original post URL", type: "url", required: true, full: true, help: "Link directly to the original post or official upload." },
      { name: "thumbnail_url", label: "Thumbnail", type: "image", full: true },
      { name: "posted_at", label: "Original post date", type: "date" },
      { name: "source_note", label: "Source note", type: "text", full: true, max: 240, help: "Shown on the card so visitors know this is a curated link." },
      { name: "featured", label: "Feature", type: "checkbox" },
      ...STATUS_FIELDS,
    ],
  },
  announcements: {
    key: "announcements", table: "announcements", label: "Announcements", singular: "Announcement", titleField: "title",
    description: "News and bulletins shown on the homepage and Dates & News page.",
    readPermission: "announcements:read", writePermission: "announcements:write", slugFrom: "title", statusField: true, publishedField: true,
    orderBy: "pinned desc, published_at desc nulls last",
    listSql: `select * from announcements order by pinned desc, published_at desc nulls last limit 200`,
    columns: [
      { key: "title", label: "Title" }, { key: "category", label: "Category" }, { key: "pinned", label: "Pinned", type: "bool" },
      { key: "published_at", label: "Publish date", type: "datetime" }, { key: "status", label: "Status", type: "status" },
    ],
    fields: [
      { name: "title", label: "Title", type: "text", required: true, max: 220 },
      { name: "slug", label: "Slug", type: "text", max: 120 },
      { name: "category", label: "Category", type: "select", required: true, options: [{ value: "news", label: "News" }, { value: "release", label: "Release" }, { value: "video", label: "Video" }, { value: "event", label: "Event" }, { value: "site", label: "Site" }, { value: "press", label: "Press" }] },
      { name: "excerpt", label: "Short excerpt", type: "textarea", rows: 2, full: true, max: 400 },
      { name: "body", label: "Body", type: "textarea", rows: 8, full: true, required: true, max: 8000, help: "Plain text. Line breaks become paragraphs." },
      { name: "image_url", label: "Image", type: "image", full: true },
      { name: "pinned", label: "Pin to top", type: "checkbox" },
      ...STATUS_FIELDS,
    ],
  },
  events: {
    key: "events", table: "events", label: "Events", singular: "Event", titleField: "title",
    description: "Confirmed appearances and dates. Do not add an event until it is confirmed.",
    readPermission: "events:read", writePermission: "events:write", slugFrom: "title", statusField: true, publishedField: true,
    orderBy: "starts_at desc",
    listSql: `select * from events order by starts_at desc limit 200`,
    columns: [
      { key: "title", label: "Event" }, { key: "starts_at", label: "Starts", type: "datetime" }, { key: "city", label: "City" },
      { key: "event_status", label: "Event status" }, { key: "status", label: "Publish status", type: "status" },
    ],
    fields: [
      { name: "title", label: "Event title", type: "text", required: true, max: 220 },
      { name: "slug", label: "Slug", type: "text", max: 120 },
      { name: "starts_at", label: "Starts at (UTC)", type: "datetime", required: true },
      { name: "ends_at", label: "Ends at (UTC)", type: "datetime" },
      { name: "venue", label: "Venue", type: "text", max: 180 },
      { name: "city", label: "City", type: "text", max: 120 },
      { name: "region", label: "State / region / country", type: "text", max: 120 },
      { name: "event_type", label: "Event type", type: "select", options: opts(EVENT_TYPES), required: true },
      { name: "event_status", label: "Event status", type: "select", required: true, options: [{ value: "announced", label: "Announced" }, { value: "on_sale", label: "On sale" }, { value: "sold_out", label: "Sold out" }, { value: "cancelled", label: "Cancelled" }] },
      { name: "ticket_url", label: "Official ticket URL", type: "url", help: "Leave blank until tickets are on sale." },
      { name: "image_url", label: "Image", type: "image", full: true },
      { name: "description", label: "Description", type: "textarea", rows: 4, full: true, max: 2500 },
      { name: "featured", label: "Feature", type: "checkbox" },
      ...STATUS_FIELDS,
    ],
  },
  press: {
    key: "press", table: "press_items", label: "Press", singular: "Press item", titleField: "title",
    description: "Verified interviews, articles, appearances and press releases with original links.",
    readPermission: "press:read", writePermission: "press:write", statusField: true, publishedField: false,
    orderBy: "featured desc, published_at desc nulls last",
    listSql: `select * from press_items order by featured desc, published_at desc nulls last limit 200`,
    columns: [
      { key: "title", label: "Title" }, { key: "outlet", label: "Outlet" }, { key: "kind", label: "Kind" },
      { key: "published_at", label: "Published", type: "date" }, { key: "verified", label: "Verified", type: "bool" }, { key: "status", label: "Status", type: "status" },
    ],
    fields: [
      { name: "title", label: "Headline", type: "text", required: true, max: 260 },
      { name: "outlet", label: "Outlet / publisher", type: "text", required: true, max: 120 },
      { name: "kind", label: "Kind", type: "select", options: opts(PRESS_KINDS), required: true },
      { name: "url", label: "Original URL", type: "url", required: true, full: true },
      { name: "published_at", label: "Publication date", type: "date", help: "Date the article or interview was published by the outlet. Also used as the publish date if you schedule this item." },
      { name: "excerpt", label: "Excerpt", type: "textarea", rows: 4, full: true, max: 1200 },
      { name: "image_url", label: "Image", type: "image", full: true },
      { name: "sort_order", label: "Sort order", type: "number" },
      { name: "verified", label: "Verified source (required to appear publicly)", type: "checkbox" },
      { name: "featured", label: "Feature", type: "checkbox" },
      { name: "status", label: "Publish status", type: "select", options: STATUS_OPTIONS, required: true, help: "Published items appear immediately. Scheduled items appear once the publication date is reached." },
    ],
  },
  portfolio: {
    key: "portfolio", table: "portfolio_items", label: "Portfolio & timeline", singular: "Career item", titleField: "title",
    description: "The verified career timeline on the Story page: music, comedy, performance, business and press milestones.",
    readPermission: "portfolio:read", writePermission: "portfolio:write", statusField: true, publishedField: false,
    orderBy: "sort_order asc, year asc nulls last",
    listSql: `select * from portfolio_items order by sort_order asc, year asc nulls last limit 300`,
    columns: [
      { key: "date_label", label: "When" }, { key: "title", label: "Title" }, { key: "category", label: "Category" },
      { key: "verified", label: "Verified", type: "bool" }, { key: "sort_order", label: "Order" }, { key: "status", label: "Status", type: "status" },
    ],
    fields: [
      { name: "title", label: "Title", type: "text", required: true, max: 220 },
      { name: "category", label: "Category", type: "select", options: opts(PORTFOLIO_CATEGORIES), required: true },
      { name: "year", label: "Year", type: "number" },
      { name: "date_label", label: "Date label", type: "text", max: 80, help: 'Shown on the timeline, e.g. "November 16, 2018" or "2010s".' },
      { name: "description", label: "Description", type: "textarea", rows: 4, full: true, max: 1500 },
      { name: "image_url", label: "Image", type: "image", full: true },
      { name: "link_url", label: "Source / reference URL", type: "url", full: true },
      { name: "sort_order", label: "Sort order", type: "number" },
      { name: "verified", label: "Verified (required to appear publicly)", type: "checkbox" },
      { name: "status", label: "Publish status", type: "select", required: true, options: [{ value: "draft", label: "Draft" }, { value: "published", label: "Published" }, { value: "archived", label: "Archived" }], help: "Published + verified items appear on the Story timeline immediately." },
    ],
  },
  photos: {
    key: "photos", table: "photos", label: "Photography", singular: "Photo", titleField: "title",
    description: "Official photography for press and site use. Upload a file or add a URL, then publish.",
    readPermission: "photography:read", writePermission: "photography:write", statusField: true,
    orderBy: "sort_order asc, created_at desc",
    listSql: `select * from photos order by sort_order asc, created_at desc limit 200`,
    columns: [
      { key: "image_url", label: "", type: "image" }, { key: "title", label: "Title" }, { key: "category", label: "Category" },
      { key: "credit", label: "Credit" }, { key: "status", label: "Status", type: "status" },
    ],
    fields: [
      { name: "title", label: "Title", type: "text", required: true, max: 180 },
      { name: "image_url", label: "Image", type: "image", required: true, full: true },
      { name: "alt", label: "Alt text (required)", type: "text", required: true, full: true, max: 260 },
      { name: "credit", label: "Photo credit", type: "text", max: 160 },
      { name: "category", label: "Category", type: "select", required: true, options: [{ value: "official", label: "Official" }, { value: "performance", label: "Performance" }, { value: "press", label: "Press" }, { value: "behind_the_scenes", label: "Behind the scenes" }] },
      { name: "sort_order", label: "Sort order", type: "number" },
      { name: "status", label: "Publish status", type: "select", options: STATUS_OPTIONS.slice(0, 2), required: true },
    ],
  },
};

export const ADMIN_NAV: Array<{ group: string; items: Array<{ label: string; href: string; permission: Permission; exact?: boolean }> }> = [
  { group: "Overview", items: [{ label: "Dashboard", href: "/admin", permission: "dashboard:read", exact: true }] },
  {
    group: "Music",
    items: [
      { label: "Releases", href: "/admin/releases", permission: "music:read" },
      { label: "Tracks", href: "/admin/tracks", permission: "music:read" },
    ],
  },
  {
    group: "Broadcast",
    items: [
      { label: "Videos", href: "/admin/videos", permission: "videos:read" },
      { label: "The Wire", href: "/admin/social", permission: "social:read" },
      { label: "Announcements", href: "/admin/announcements", permission: "announcements:read" },
      { label: "Events", href: "/admin/events", permission: "events:read" },
    ],
  },
  {
    group: "Business",
    items: [
      { label: "Bookings", href: "/admin/bookings", permission: "bookings:read" },
      { label: "Press", href: "/admin/press", permission: "press:read" },
      { label: "Portfolio", href: "/admin/portfolio", permission: "portfolio:read" },
      { label: "Photography", href: "/admin/photos", permission: "photography:read" },
    ],
  },
  {
    group: "System",
    items: [
      { label: "Media library", href: "/admin/media", permission: "media:read" },
      { label: "SEO", href: "/admin/seo", permission: "seo:read" },
      { label: "Site settings", href: "/admin/settings", permission: "settings:read" },
      { label: "Users & roles", href: "/admin/users", permission: "users:read" },
      { label: "Activity log", href: "/admin/activity", permission: "activity:read" },
    ],
  },
];

export { BOOKING_CATEGORIES, BOOKING_STATUSES };
