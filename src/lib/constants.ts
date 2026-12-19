import type { VideoCategory, SocialLink } from "./types";

export const RELEASE_KINDS = [
  { value: "album", label: "Albums" },
  { value: "ep", label: "EPs" },
  { value: "mixtape", label: "Mixtapes" },
  { value: "single", label: "Singles" },
  { value: "collaboration", label: "Collaborations" },
  { value: "featured", label: "Featured appearances" },
  { value: "compilation", label: "Compilations" },
] as const;

export const RELEASE_KIND_LABEL: Record<string, string> = {
  album: "Album",
  ep: "EP",
  mixtape: "Mixtape",
  single: "Single",
  collaboration: "Collaboration",
  featured: "Featured appearance",
  compilation: "Compilation",
};

export const VIDEO_CATEGORIES: { value: VideoCategory; label: string; short: string }[] = [
  { value: "music_video", label: "Music videos", short: "Music video" },
  { value: "freestyle", label: "Freestyles", short: "Freestyle" },
  { value: "interview", label: "Interviews", short: "Interview" },
  { value: "comedy", label: "Comedy", short: "Comedy" },
  { value: "behind_the_scenes", label: "Behind the scenes", short: "BTS" },
  { value: "performance", label: "Performances", short: "Performance" },
  { value: "collaboration", label: "Collaborations", short: "Collab" },
  { value: "short_form", label: "Short-form", short: "Short" },
];

export const VIDEO_CATEGORY_LABEL: Record<string, string> = Object.fromEntries(
  VIDEO_CATEGORIES.map((c) => [c.value, c.short])
);

export const PLATFORMS = [
  { value: "youtube", label: "YouTube" },
  { value: "instagram", label: "Instagram" },
  { value: "tiktok", label: "TikTok" },
  { value: "facebook", label: "Facebook" },
] as const;

export const PLATFORM_LABEL: Record<string, string> = {
  youtube: "YouTube",
  instagram: "Instagram",
  tiktok: "TikTok",
  facebook: "Facebook",
};

export const PUBLISH_STATUSES = ["draft", "published", "scheduled", "archived"] as const;

export const BOOKING_CATEGORIES = [
  { value: "club_show", label: "Club shows", blurb: "Late-night sets, club nights and guest performances." },
  { value: "hosting", label: "Hosting", blurb: "Event hosting, award nights, brand activations and live link-ups." },
  { value: "performance", label: "Performances", blurb: "Standalone live shows and special appearances." },
  { value: "concert", label: "Concerts", blurb: "Support slots, joint bills and headline dates." },
  { value: "festival", label: "Festivals", blurb: "Multi-day and single-day festival bookings." },
  { value: "private_event", label: "Private events", blurb: "Birthdays, weddings, family celebrations and private parties." },
  { value: "brand_partnership", label: "Brand partnerships", blurb: "Campaigns, endorsements and long-term brand relationships." },
  { value: "sponsorship", label: "Sponsorships", blurb: "Event, content and tour sponsorship opportunities." },
  { value: "interview", label: "Interviews", blurb: "Podcasts, radio, YouTube and press interviews." },
  { value: "media", label: "Media", blurb: "Press requests, features and editorial projects." },
  { value: "acting", label: "Acting / entertainment", blurb: "Film, TV, scripted, sketch and entertainment projects." },
  { value: "business", label: "Business collaborations", blurb: "Joint ventures and other commercial partnerships." },
] as const;

export const BOOKING_CATEGORY_VALUES = BOOKING_CATEGORIES.map((c) => c.value) as [string, ...string[]];

export const BOOKING_CATEGORY_LABEL: Record<string, string> = Object.fromEntries(
  BOOKING_CATEGORIES.map((c) => [c.value, c.label])
);

export const BUDGET_RANGES = [
  { value: "", label: "Prefer not to say yet" },
  { value: "under_2500", label: "Under $2,500 USD" },
  { value: "2500_5000", label: "$2,500 – $5,000 USD" },
  { value: "5000_10000", label: "$5,000 – $10,000 USD" },
  { value: "10000_25000", label: "$10,000 – $25,000 USD" },
  { value: "25000_plus", label: "$25,000+ USD" },
  { value: "discuss", label: "To be discussed" },
];

export const BUDGET_LABEL: Record<string, string> = Object.fromEntries(
  BUDGET_RANGES.filter((b) => b.value).map((b) => [b.value, b.label])
);

export const BOOKING_STATUSES = ["new", "pending", "reviewed", "approved", "declined", "archived"] as const;

export const BOOKING_STATUS_LABEL: Record<string, string> = {
  new: "New",
  pending: "Pending",
  reviewed: "Reviewed",
  approved: "Approved",
  declined: "Declined",
  archived: "Archived",
};

export const EVENT_TYPES = [
  { value: "performance", label: "Performance" },
  { value: "club_show", label: "Club show" },
  { value: "hosting", label: "Hosting" },
  { value: "concert", label: "Concert" },
  { value: "festival", label: "Festival" },
  { value: "private_event", label: "Private event" },
  { value: "brand_partnership", label: "Brand partnership" },
  { value: "sponsorship", label: "Sponsorship" },
  { value: "interview", label: "Interview" },
  { value: "media", label: "Media" },
  { value: "acting", label: "Acting" },
  { value: "business", label: "Business" },
];

export const EVENT_STATUS_LABEL: Record<string, string> = {
  announced: "Announced",
  on_sale: "On sale",
  sold_out: "Sold out",
  cancelled: "Cancelled",
};

export const PRESS_KINDS = [
  { value: "interview", label: "Interview" },
  { value: "article", label: "Article" },
  { value: "appearance", label: "Appearance" },
  { value: "press_release", label: "Press release" },
  { value: "bio", label: "Bio" },
  { value: "other", label: "Other" },
];

export const PORTFOLIO_CATEGORIES = [
  { value: "biography", label: "Biography" },
  { value: "music", label: "Music" },
  { value: "comedy", label: "Comedy" },
  { value: "acting", label: "Acting" },
  { value: "interview", label: "Interview" },
  { value: "collaboration", label: "Collaboration" },
  { value: "performance", label: "Performance" },
  { value: "business", label: "Business" },
  { value: "brand", label: "Brand partnership" },
  { value: "appearance", label: "Appearance" },
  { value: "press", label: "Press" },
];

export const CATEGORY_LABEL: Record<string, string> = Object.fromEntries(
  PORTFOLIO_CATEGORIES.map((c) => [c.value, c.label])
);

export const DEFAULT_SOCIAL_LINKS: SocialLink[] = [
  { platform: "Instagram", handle: "@fatboy", url: "https://www.instagram.com/fatboy/", note: "Official account" },
  { platform: "TikTok", handle: "@fatboy", url: "https://www.tiktok.com/@fatboy", note: "Official account" },
  { platform: "YouTube", handle: "@FATBOYSSE", url: "https://www.youtube.com/@FATBOYSSE", note: "Official music channel" },
  { platform: "Facebook", handle: "@ssefatboy", url: "https://www.facebook.com/ssefatboy", note: "Official page" },
  { platform: "Spotify", handle: "Fatboy SSE", url: "https://open.spotify.com/artist/3z2IySIVkUy23tiLxLy4Wh", note: "Artist profile" },
  { platform: "Apple Music", handle: "Fatboy SSE", url: "https://music.apple.com/us/artist/fatboy-sse/1102463810", note: "Artist profile" },
  { platform: "SoundCloud", handle: "fatboy sse", url: "https://soundcloud.com/yung_fats", note: "Official SoundCloud" },
];

export const YOUTUBE_CHANNEL_URL = "https://www.youtube.com/@FATBOYSSE";
export const YOUTUBE_CHANNEL_ID = "UCbbOVlJshriCG7df6tIyouA";
