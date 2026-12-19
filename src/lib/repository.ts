import { query } from "./db";
import seed from "@/content/seed-data.json";
import type {
  Announcement, EventItem, MediaAsset, NavItem, PageSeo, Photo, PlayerTrack, PortfolioItem,
  PressItem, Release, ReleaseDetail, SeoSettings, SiteSettings, SocialPost, Track, VideoItem,
} from "./types";

/**
 * Public read layer. The database is the source of truth. If Postgres cannot
 * be reached during a request, the verified seed catalogue is served instead
 * so the public site stays up; admin writes always require Postgres.
 */

const PUBLIC_RELEASE_SQL = `(r.status = 'published' or (r.status = 'scheduled' and r.published_at is not null and r.published_at <= now()))`;

export const DEFAULT_SITE: SiteSettings = seed.settings.site as unknown as SiteSettings;
export const DEFAULT_SEO: SeoSettings = seed.settings.seo as unknown as SeoSettings;
const DEFAULT_PAGE_SEO = seed.settings.page_seo as unknown as Record<string, { title: string; description: string }>;

type SeedRelease = Omit<Release, "id" | "status" | "created_at" | "updated_at" | "published_at" | "credits" | "copyright" | "apple_collection_id"> & {
  credits?: string | null;
  copyright?: string | null;
  apple_collection_id?: string | null;
  tracks: Array<Omit<Track, "id" | "release_id">>;
};

type SeedShape = {
  releases: SeedRelease[];
  videos: Array<Omit<VideoItem, "id" | "created_at" | "updated_at">>;
  social_posts: Array<Omit<SocialPost, "id" | "created_at" | "updated_at">>;
  announcements: Array<Omit<Announcement, "id" | "created_at" | "updated_at">>;
  press_items: Array<Omit<PressItem, "id" | "created_at" | "updated_at">>;
  portfolio_items: Array<Omit<PortfolioItem, "id" | "created_at" | "updated_at">>;
  navigation: Array<Omit<NavItem, "id">>;
};

const seedData = seed as unknown as SeedShape;
const nowIso = new Date().toISOString();

let warned = false;
function warnDb(error: unknown) {
  if (!warned) {
    warned = true;
    console.warn("[repository] Database read failed, using verified seed catalogue:", error instanceof Error ? error.message : error);
  }
}

const fallbackReleases: ReleaseDetail[] = seedData.releases.map((r, i) => {
  const id = `seed-release-${i}`;
  return {
    ...r,
    id,
    status: "published",
    published_at: nowIso,
    created_at: nowIso,
    updated_at: nowIso,
    credits: null,
    copyright: r.copyright ?? null,
    apple_collection_id: r.apple_collection_id ?? null,
    track_count: r.tracks.length,
    preview_count: r.tracks.filter((t) => t.preview_url).length,
    tracks: r.tracks.map((t, j) => ({ ...t, id: `seed-track-${i}-${j}`, release_id: id })),
  };
});

const fallbackVideos: VideoItem[] = seedData.videos.map((v, i) => ({
  ...v, id: `seed-video-${i}`, created_at: nowIso, updated_at: nowIso, status: "published",
}));

const fallbackSocial: SocialPost[] = seedData.social_posts.map((p, i) => ({
  ...p, id: `seed-social-${i}`, status: "published", created_at: nowIso, updated_at: nowIso,
}));

const fallbackAnnouncements: Announcement[] = seedData.announcements.map((a, i) => ({
  ...a, id: `seed-announcement-${i}`, status: "published", created_at: nowIso, updated_at: nowIso,
}));

const fallbackPress: PressItem[] = seedData.press_items.map((p, i) => ({
  ...p, id: `seed-press-${i}`, status: "published", created_at: nowIso, updated_at: nowIso,
}));

const fallbackPortfolio: PortfolioItem[] = seedData.portfolio_items.map((p, i) => ({
  ...p, id: `seed-portfolio-${i}`, status: "published", created_at: nowIso, updated_at: nowIso,
}));

const fallbackNav: NavItem[] = seedData.navigation.map((n, i) => ({ ...n, id: `seed-nav-${i}` }));

const stripRelease = ({ tracks: _tracks, ...rest }: ReleaseDetail): Release => rest;

/* ------------------------------ settings & nav ------------------------------ */

export async function getSiteSettings(): Promise<SiteSettings> {
  try {
    const rows = await query<{ value: Partial<SiteSettings> }>("select value from site_settings where key = 'site'");
    if (!rows.rows[0]) return DEFAULT_SITE;
    return { ...DEFAULT_SITE, ...rows.rows[0].value };
  } catch (e) {
    warnDb(e);
    return DEFAULT_SITE;
  }
}

export async function getSeoSettings(): Promise<SeoSettings> {
  try {
    const rows = await query<{ value: Partial<SeoSettings> }>("select value from site_settings where key = 'seo'");
    if (!rows.rows[0]) return DEFAULT_SEO;
    return { ...DEFAULT_SEO, ...rows.rows[0].value };
  } catch (e) {
    warnDb(e);
    return DEFAULT_SEO;
  }
}

export async function getNavigation(location: "primary" | "footer"): Promise<NavItem[]> {
  try {
    const rows = await query<NavItem>(
      "select id,label,href,location,position,visible,is_external from navigation_items where location = $1 and visible = true order by position asc, label asc",
      [location]
    );
    if (rows.rows.length === 0) {
      const all = await query<{ c: number }>("select count(*)::int as c from navigation_items");
      if (all.rows[0]?.c === 0) return fallbackNav.filter((n) => n.location === location).sort((a, b) => a.position - b.position);
    }
    return rows.rows;
  } catch (e) {
    warnDb(e);
    return fallbackNav.filter((n) => n.location === location).sort((a, b) => a.position - b.position);
  }
}

export async function getPageSeo(path: string): Promise<PageSeo> {
  const fallbackEntry = DEFAULT_PAGE_SEO[path];
  try {
    const row = await query<PageSeo>(
      "select path,title,description,og_image_url,keywords,noindex from seo_entries where path = $1",
      [path]
    );
    if (row.rows[0]) return row.rows[0];
  } catch (e) {
    warnDb(e);
  }
  return {
    path,
    title: fallbackEntry?.title ?? null,
    description: fallbackEntry?.description ?? null,
    og_image_url: null,
    keywords: null,
    noindex: false,
  };
}

/* ------------------------------ music ------------------------------ */

export async function getPublicReleases(): Promise<Release[]> {
  try {
    const rows = await query<Release>(
      `select r.*, count(t.id)::int as track_count,
              count(t.id) filter (where t.preview_url is not null)::int as preview_count
       from releases r left join tracks t on t.release_id = r.id
       where ${PUBLIC_RELEASE_SQL}
       group by r.id
       order by r.release_date desc nulls last, r.sort_order asc, r.title asc`
    );
    return rows.rows;
  } catch (e) {
    warnDb(e);
    return fallbackReleases.map(stripRelease).sort((a, b) => (b.release_date || "").localeCompare(a.release_date || ""));
  }
}

export async function getFeaturedReleases(limit = 4): Promise<Release[]> {
  const releases = await getPublicReleases();
  return releases.filter((r) => r.featured).slice(0, limit);
}

export async function getReleaseBySlug(slug: string): Promise<ReleaseDetail | null> {
  try {
    const rel = await query<Release>(
      `select r.*, count(t.id)::int as track_count,
              count(t.id) filter (where t.preview_url is not null)::int as preview_count
       from releases r left join tracks t on t.release_id = r.id
       where r.slug = $1 and ${PUBLIC_RELEASE_SQL}
       group by r.id limit 1`,
      [slug]
    );
    const release = rel.rows[0];
    if (!release) return null;
    const tracks = await query<Track>(
      "select id,release_id,position,title,duration_ms,preview_url,apple_track_id,featured_artists from tracks where release_id = $1 order by position asc, title asc",
      [release.id]
    );
    return { ...release, tracks: tracks.rows };
  } catch (e) {
    warnDb(e);
    return fallbackReleases.find((r) => r.slug === slug) ?? null;
  }
}

export async function getPlayerTracks(): Promise<PlayerTrack[]> {
  try {
    const rows = await query<{ id: string; title: string; release_title: string; release_slug: string; artwork_url: string | null; preview_url: string; duration_ms: number | null }>(
      `select t.id, t.title, r.title as release_title, r.slug as release_slug, r.artwork_url, t.preview_url, t.duration_ms
       from tracks t join releases r on r.id = t.release_id
       where t.preview_url is not null and t.preview_url <> '' and ${PUBLIC_RELEASE_SQL}
       order by r.featured desc, r.release_date desc nulls last, t.position asc
       limit 140`
    );
    return rows.rows.map((r) => ({
      id: r.id, title: r.title, artist: "Fatboy SSE", releaseTitle: r.release_title, releaseSlug: r.release_slug,
      artworkUrl: r.artwork_url, previewUrl: r.preview_url, durationMs: r.duration_ms ?? 30000,
    }));
  } catch (e) {
    warnDb(e);
    return fallbackReleases
      .flatMap((r) => r.tracks.filter((t) => t.preview_url).map((t) => ({
        id: t.id, title: t.title, artist: "Fatboy SSE", releaseTitle: r.title, releaseSlug: r.slug,
        artworkUrl: r.artwork_url, previewUrl: t.preview_url as string, durationMs: t.duration_ms ?? 30000,
      })))
      .slice(0, 140);
  }
}

/* ------------------------------ video ------------------------------ */

export async function getVideos(): Promise<VideoItem[]> {
  try {
    const rows = await query<VideoItem>(
      `select * from videos where status = 'published' or (status = 'scheduled' and published_at <= now())
       order by sort_order asc, published_at desc nulls last, created_at desc`
    );
    return rows.rows;
  } catch (e) {
    warnDb(e);
    return [...fallbackVideos].sort((a, b) => a.sort_order - b.sort_order);
  }
}

export async function getVideoBySlug(slug: string): Promise<VideoItem | null> {
  try {
    const rows = await query<VideoItem>(
      "select * from videos where slug = $1 and (status = 'published' or (status = 'scheduled' and published_at <= now())) limit 1",
      [slug]
    );
    return rows.rows[0] ?? null;
  } catch (e) {
    warnDb(e);
    return fallbackVideos.find((v) => v.slug === slug) ?? null;
  }
}

/* ------------------------------ social, news, events ------------------------------ */

export async function getSocialPosts(): Promise<SocialPost[]> {
  try {
    const rows = await query<SocialPost>(
      `select * from social_posts where status = 'published' or (status = 'scheduled' and published_at <= now())
       order by featured desc, coalesce(posted_at, published_at, created_at) desc`
    );
    return rows.rows;
  } catch (e) {
    warnDb(e);
    return fallbackSocial;
  }
}

export async function getAnnouncements(): Promise<Announcement[]> {
  try {
    const rows = await query<Announcement>(
      `select * from announcements where status = 'published' or (status = 'scheduled' and published_at <= now())
       order by pinned desc, published_at desc nulls last, created_at desc`
    );
    return rows.rows;
  } catch (e) {
    warnDb(e);
    return fallbackAnnouncements;
  }
}

export async function getUpcomingEvents(): Promise<EventItem[]> {
  try {
    const rows = await query<EventItem>(
      `select * from events
       where (status = 'published' or (status = 'scheduled' and published_at is not null and published_at <= now()))
         and coalesce(ends_at, starts_at + interval '4 hours') >= now() - interval '6 hours'
       order by starts_at asc`
    );
    // Simpler, deterministic filter above can duplicate; dedupe by id.
    return Array.from(new Map(rows.rows.map((r) => [r.id, r])).values()).sort((a, b) => a.starts_at.localeCompare(b.starts_at));
  } catch (e) {
    warnDb(e);
    return [];
  }
}

/* ------------------------------ press & portfolio ------------------------------ */

export async function getPressItems(): Promise<PressItem[]> {
  try {
    const rows = await query<PressItem>(
      `select * from press_items where verified = true and (status = 'published' or (status = 'scheduled' and published_at <= now()))
       order by featured desc, published_at desc nulls last, sort_order asc`
    );
    return rows.rows;
  } catch (e) {
    warnDb(e);
    return fallbackPress;
  }
}

export async function getPortfolioItems(): Promise<PortfolioItem[]> {
  try {
    const rows = await query<PortfolioItem>(
      `select * from portfolio_items where verified = true and status = 'published'
       order by sort_order asc, year asc nulls last, created_at asc`
    );
    return rows.rows;
  } catch (e) {
    warnDb(e);
    return fallbackPortfolio;
  }
}

export async function getPhotos(): Promise<Photo[]> {
  try {
    const rows = await query<Photo>(
      `select * from photos where status = 'published' order by sort_order asc, created_at desc`
    );
    return rows.rows;
  } catch (e) {
    warnDb(e);
    return [];
  }
}

export async function getPublishedMedia(): Promise<MediaAsset[]> {
  try {
    const rows = await query<MediaAsset>("select * from media_assets order by created_at desc limit 60");
    return rows.rows;
  } catch (e) {
    warnDb(e);
    return [];
  }
}

/* ------------------------------ integrations ------------------------------ */

export interface IntegrationStatus {
  database: boolean;
  resend: boolean;
  resendFrom: boolean;
  cloudinary: boolean;
  youtube: boolean;
  socialApis: boolean;
  realtime: boolean;
}

export function getIntegrationStatus(): IntegrationStatus {
  const has = (v: string | undefined) => !!v && v.trim().length > 0;
  return {
    database: has(process.env.DATABASE_URL),
    resend: has(process.env.RESEND_API_KEY),
    resendFrom: has(process.env.BOOKING_FROM),
    cloudinary: has(process.env.CLOUDINARY_CLOUD_NAME) && has(process.env.CLOUDINARY_API_KEY) && has(process.env.CLOUDINARY_API_SECRET),
    youtube: has(process.env.YOUTUBE_API_KEY),
    socialApis: has(process.env.INSTAGRAM_ACCESS_TOKEN) || has(process.env.TIKTOK_ACCESS_TOKEN) || has(process.env.FACEBOOK_PAGE_ACCESS_TOKEN),
    realtime: has(process.env.NEXT_PUBLIC_SUPABASE_URL) && has(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY),
  };
}
