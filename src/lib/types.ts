export type Role = "owner" | "admin" | "editor" | "booker" | "viewer";

export type Permission =
  | "dashboard:read"
  | "music:read"
  | "music:write"
  | "videos:read"
  | "videos:write"
  | "social:read"
  | "social:write"
  | "announcements:read"
  | "announcements:write"
  | "events:read"
  | "events:write"
  | "bookings:read"
  | "bookings:write"
  | "press:read"
  | "press:write"
  | "portfolio:read"
  | "portfolio:write"
  | "photography:read"
  | "photography:write"
  | "media:read"
  | "media:write"
  | "seo:read"
  | "seo:write"
  | "settings:read"
  | "settings:write"
  | "users:read"
  | "users:write"
  | "activity:read";

export type PublishStatus = "draft" | "published" | "scheduled" | "archived";

export interface AdminUser {
  id: string;
  email: string;
  name: string;
  role: Role;
  is_active: boolean;
  created_at: string;
  last_login_at: string | null;
}

export interface Release {
  id: string;
  slug: string;
  title: string;
  kind: "album" | "ep" | "mixtape" | "single" | "collaboration" | "featured" | "compilation";
  release_date: string | null;
  artwork_url: string | null;
  artwork_alt: string | null;
  description: string | null;
  credits: string | null;
  label: string | null;
  featured_artists: string[];
  streaming_links: Record<string, string>;
  embed_url: string | null;
  source_name: string | null;
  source_url: string | null;
  apple_collection_id: string | null;
  copyright: string | null;
  status: PublishStatus;
  featured: boolean;
  sort_order: number;
  published_at: string | null;
  created_at: string;
  updated_at: string;
  track_count?: number;
  preview_count?: number;
}

export interface Track {
  id: string;
  release_id: string;
  position: number;
  title: string;
  duration_ms: number | null;
  preview_url: string | null;
  apple_track_id: string | null;
  featured_artists: string[];
}

export interface PlayerTrack {
  id: string;
  title: string;
  artist: string;
  releaseTitle: string;
  releaseSlug: string;
  artworkUrl: string | null;
  previewUrl: string;
  durationMs: number;
}

export interface ReleaseDetail extends Release {
  tracks: Track[];
}

export type VideoCategory =
  | "music_video"
  | "freestyle"
  | "interview"
  | "comedy"
  | "behind_the_scenes"
  | "performance"
  | "collaboration"
  | "short_form";

export interface VideoItem {
  id: string;
  slug: string;
  youtube_id: string;
  title: string;
  description: string | null;
  category: VideoCategory;
  collection: string | null;
  thumbnail_url: string | null;
  published_at: string | null;
  duration: string | null;
  source_name: string | null;
  source_url: string | null;
  status: PublishStatus;
  featured: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface SocialPost {
  id: string;
  platform: "instagram" | "tiktok" | "youtube" | "facebook";
  caption: string;
  thumbnail_url: string | null;
  post_url: string;
  posted_at: string | null;
  source_note: string | null;
  status: PublishStatus;
  featured: boolean;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Announcement {
  id: string;
  slug: string;
  title: string;
  excerpt: string | null;
  body: string | null;
  category: string;
  image_url: string | null;
  status: PublishStatus;
  pinned: boolean;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface EventItem {
  id: string;
  slug: string;
  title: string;
  starts_at: string;
  ends_at: string | null;
  venue: string | null;
  city: string | null;
  region: string | null;
  ticket_url: string | null;
  description: string | null;
  event_type: string;
  event_status: "announced" | "on_sale" | "sold_out" | "cancelled";
  image_url: string | null;
  status: PublishStatus;
  featured: boolean;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export type BookingStatus = "new" | "pending" | "reviewed" | "approved" | "declined" | "archived";

export interface Booking {
  id: string;
  reference: string;
  name: string;
  company: string | null;
  email: string;
  phone: string | null;
  category: string;
  event_date: string | null;
  location: string | null;
  description: string;
  budget_range: string | null;
  extra_info: string | null;
  status: BookingStatus;
  internal_notes: string | null;
  notification_status: string;
  notification_error: string | null;
  ip_hash: string | null;
  user_agent: string | null;
  created_at: string;
  updated_at: string;
}

export interface PressItem {
  id: string;
  title: string;
  outlet: string;
  kind: "interview" | "article" | "appearance" | "press_release" | "bio" | "other";
  url: string;
  published_at: string | null;
  excerpt: string | null;
  image_url: string | null;
  status: PublishStatus;
  verified: boolean;
  featured: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface PortfolioItem {
  id: string;
  title: string;
  category:
    | "music"
    | "comedy"
    | "acting"
    | "interview"
    | "collaboration"
    | "performance"
    | "business"
    | "brand"
    | "appearance"
    | "press"
    | "biography";
  year: number | null;
  date_label: string | null;
  description: string | null;
  image_url: string | null;
  link_url: string | null;
  status: PublishStatus;
  verified: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface Photo {
  id: string;
  title: string;
  image_url: string;
  alt: string;
  credit: string | null;
  category: string;
  status: PublishStatus;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface MediaAsset {
  id: string;
  public_id: string | null;
  url: string;
  resource_type: string;
  format: string | null;
  width: number | null;
  height: number | null;
  bytes: number | null;
  alt: string | null;
  folder: string | null;
  source: string;
  original_name: string | null;
  created_at: string;
}

export interface NavItem {
  id: string;
  label: string;
  href: string;
  location: "primary" | "footer";
  position: number;
  visible: boolean;
  is_external: boolean;
}

export interface HeroSlide {
  image: string;
  alt: string;
  kicker: string;
  line: string;
}

export interface SocialLink {
  platform: string;
  handle: string;
  url: string;
  note?: string;
}

export interface SiteSettings {
  name: string;
  tagline: string;
  heroKicker: string;
  heroLine: string;
  heroSlides: HeroSlide[];
  featuredReleaseSlug: string;
  featuredVideoSlug: string;
  featuredVideoId: string;
  bookingNotificationEmail: string;
  bioShort: string;
  bioLong: string;
  pressBio: string;
  pressBioStatus: "pending_owner_approval" | "approved";
  bookingIntro: string;
  bookingResponseNote: string;
  socialLinks: SocialLink[];
}

export interface SeoSettings {
  defaultTitle: string;
  titleTemplate: string;
  defaultDescription: string;
  keywords: string;
  ogImageUrl: string;
  twitterHandle: string;
}

export interface PageSeo {
  path: string;
  title: string | null;
  description: string | null;
  og_image_url: string | null;
  keywords: string | null;
  noindex: boolean;
}

export interface ActivityLog {
  id: string;
  actor_id: string | null;
  actor_email: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  summary: string;
  meta: Record<string, unknown>;
  created_at: string;
}
