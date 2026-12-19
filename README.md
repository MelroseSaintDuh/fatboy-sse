# Fatboy SSE — Official Digital Headquarters

Production website and admin control room for Fatboy SSE: music catalogue, videos, social wire, press room, career timeline, booking desk and a full CMS.

- **Repo:** [MelroseSaintDuh/fatboy-sse](https://github.com/MelroseSaintDuh/fatboy-sse) (branch `main`)
- **Production:** https://fatboy-sse.vercel.app (Vercel team `saints-work`)
- **Admin:** `/admin/login`
- **Design direction:** [design-direction.md](design-direction.md) — "Public Access, Prime Time", Jersey public-access TV turning into prime-time network. Ink, chalk, cobalt, lime and cue; Bowlby One, Instrument Sans and DM Mono. No cream, gold, purple gradients, marquees or sliding text.

## What is here

### Public site

| Route | What it does |
| --- | --- |
| `/` | Home: hero slideshow, featured release and video, latest bullets, social wire, story teaser, booking call-to-action |
| `/music`, `/music/[slug]` | Full catalogue from the database (87 releases, 156 tracks at launch) with format filters, search, 30-second official Apple Music previews and a persistent player deck |
| `/videos`, `/videos/[slug]` | 41 videos from the official FATBOY SSE YouTube channel, filtered by category and collection, with embedded playback |
| `/social` | "The Wire": curated official links and channel directory; never presented as a live feed |
| `/events` | Confirmed dates only, plus announcements |
| `/story` | Verified career timeline and biography |
| `/press` | Press room, verified coverage, press assets, and `/api/press/bio` |
| `/booking` | Booking and business inquiries with validation, anti-spam timing, honeypot and rate limiting. Explicitly says an inquiry is **not** a confirmed booking |
| `/privacy` | Privacy notes |
| `/sitemap.xml`, `/robots.txt`, `/opengraph-image` | Generated from live content and SEO settings |
| `/api/health` | Database and integration status (no secrets) |

### Admin control room (CMS)

- Cookie session auth (bcrypt password hashes, HTTP-only SameSite=Lax cookie, 8-hour expiry, rate-limited sign-in). No public sign-up.
- Roles: **Owner**, **Admin**, **Editor**, **Booking manager**, **Viewer (read-only)** with server-side permission checks on every action and read.
- Content modules: Releases (and nested tracks), Videos, The Wire (social posts), Announcements, Events, Press, Portfolio (timeline), Photography.
- **Bookings:** list with status tabs, detail view, private internal notes, status pipeline (`new → pending → reviewed → approved → declined → archived`). Updating a status is an internal workflow step and never emails the enquirer.
- **Media library:** upload via signature-checked images only (JPG, PNG, WebP, GIF; max 3 MB), add by URL, copy URL, delete. With Cloudinary server keys set, files go to Cloudinary; without them, uploads are stored in Postgres (`media_blobs`) and served from `/api/media/[id]`.
- **Users & roles**, **Activity log**, **Site settings** (homepage copy, featured content, booking email, social links, navigation visibility and order), **SEO** (global defaults, per-page title/description/OG image/noindex, sitemap and robots).
- **YouTube import:** pulls new uploads from the channel when `YOUTUBE_API_KEY` is set; otherwise the button shows a clear "not configured" notice.

### Live updates (realtime)

- **Public site:** one Supabase Realtime channel (`fb-public-content`) subscribes to Postgres Changes for the published-content tables. RLS returns only rows the public may see (published/scheduled-due releases, videos, social posts, announcements, events; verified press and portfolio; published photos; visible navigation; tracks of visible releases). Changes trigger a debounced `router.refresh()`.
- **Admin:** private data uses the site's cookie session, not Supabase Auth, so admin screens open one authenticated Server-Sent Events stream (`/api/admin/live`, 401 without a session). It tails the private `live_changes` table, which triggers fill on content, bookings, settings, SEO, media, users and activity writes. Changes trigger a debounced `router.refresh()`.
- **Connection handling:** one connection/channel per tab, no resubscribe on re-render. A dropped socket or failed stream shows a clear reconnecting/offline state, refetches immediately, retries with exponential backoff, falls back to periodic refetches while down, and refetches again after reconnecting.
- **What is published:** only `releases`, `tracks`, `videos`, `social_posts`, `announcements`, `events`, `press_items`, `portfolio_items`, `photos` and `navigation_items` are in the `supabase_realtime` publication. `bookings`, `site_settings`, `seo_entries`, `media_assets`, `admin_users`, `admin_sessions`, `media_blobs`, `activity_logs`, `rate_limits` and `live_changes` are never published. SQL lives in `supabase/realtime.sql` and is appended to `supabase/schema.sql`.

## Content integrity rules

- No invented dates, titles, streaming numbers, awards, press, endorsements or availability.
- Videos and metadata come from the official FATBOY SSE YouTube channel and Apple Music lookup; press links go to original publishers.
- Previews are official 30-second Apple Music clips. No copyrighted audio is hosted.
- Social posts are curated official links, not a live feed. YouTube import requires a key.
- Booking form submissions are requests only and never confirm a date, fee or appearance.
- Items that could not be verified are hidden or left as CMS slots (e.g. acting credits, brand partnerships, philanthropy, management representation, awards, upcoming dates, Amazon Music URL). Confirm them with the team before publishing.

## Stack

Next.js 16 (App Router) · React 19 · TypeScript · hand-written CSS + `motion/react` · PostgreSQL (Supabase pooler) via `pg` · Zod · bcryptjs · Cloudinary SDK · Resend · Vitest · Playwright + axe-core.

No ORM and no component library; styles are in `src/app/globals.css` and `src/app/admin/admin.css`.

## Local setup

```bash
npm install
cp .env.example .env.local   # then fill in the values below
npm run db:setup             # applies supabase/schema.sql to the database
npm run db:seed              # loads the verified catalogue, press, timeline and owner account
node --env-file-if-exists=.env.local scripts/seed-media.mjs   # optional: adds the four hero stills to the media library
npm run dev                  # http://localhost:3000
```

Production build:

```bash
npm run build   # runs the design guard (scripts/check-colors.mjs) then next build
npm run start
```

### Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | yes | Supabase Postgres pooler URL. `sslmode=require` is stripped and TLS uses `rejectUnauthorized:false` for the pooler. |
| `SESSION_SECRET` | yes | Signs admin session cookies. Use a long random value. |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | for live updates | Supabase project URL and browser-safe anon/publishable key. Used by the public client for Supabase Realtime (RLS-filtered). Without them, the public status pill shows offline and the site falls back to periodic refetch. |
| `NEXT_PUBLIC_SITE_URL` | yes | Canonical site URL for metadata and sitemap. |
| `ADMIN_BOOTSTRAP_EMAIL`, `ADMIN_BOOTSTRAP_PASSWORD`, `ADMIN_BOOTSTRAP_NAME` | for `db:seed` | First owner account. Change the password in Users & roles after first sign-in. |
| `BOOKING_NOTIFICATION_EMAIL` | optional | Where new-inquiry notifications go (site setting overrides this). |
| `RESEND_API_KEY`, `BOOKING_FROM` | optional | Sends the internal new-inquiry email and the acknowledgement setup. Without the key, bookings are saved with `notification_status = 'not_configured'`. `BOOKING_FROM` must be an address on a Resend-verified domain. |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | optional | Server-side uploads to Cloudinary. Without them, uploads use the Postgres fallback. |
| `YOUTUBE_API_KEY`, `YOUTUBE_CHANNEL_ID` | optional | YouTube import in admin. |
| `INSTAGRAM_ACCESS_TOKEN`, `TIKTOK_ACCESS_TOKEN`, `FACEBOOK_PAGE_ACCESS_TOKEN` | optional | Reserved for future social sync; not needed for the curated Wire. |
| `SERVER_ACTION_ALLOWED_ORIGINS` | local QA only | Comma-separated extra hosts allowed to call Server Actions and uploads. Leave unset on Vercel; it exists only so a preview proxy can be used during testing. |

Vercel production environment variables needed at launch: `DATABASE_URL`, `SESSION_SECRET`, `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `ADMIN_BOOTSTRAP_EMAIL`, `ADMIN_BOOTSTRAP_PASSWORD`, `ADMIN_BOOTSTRAP_NAME`, `BOOKING_NOTIFICATION_EMAIL`. Do not add placeholder integration keys; add the optional ones when real credentials exist, then redeploy.

## Testing

```bash
npm run typecheck
npm run lint
npm test                 # Vitest unit tests (permissions, validation, resource validation, email/format helpers)
npm run check:colors     # design guard against banned colours and marquee patterns
npm run test:e2e         # Playwright: chromium, webkit, mobile-chromium, mobile-webkit
node scripts/axe-scan.mjs http://localhost:3000   # focused WCAG A/AA scan of the nine public pages
```

E2E notes:

- The Playwright config starts `npm run start -- -p 3000` if no server is running, or targets `E2E_BASE_URL` when set (e.g. the deployed site).
- Specs live in `tests/e2e/`: public routes, 404, robots/sitemap/health, mobile horizontal-overflow check, booking validation, admin access control, and axe WCAG A/AA scans on public pages.
- Set `E2E_ADMIN_EMAIL` and `E2E_ADMIN_PASSWORD` to enable the read-only signed-in admin smoke test.
- Playwright browsers need system libraries. On a minimal Linux container run `npx playwright install --with-deps chromium webkit` first. If browsers cannot launch in your environment, run the same command in CI or on a workstation; do not treat a launch failure as a test pass.

## Project layout

```
src/app/                 routes: public pages, admin pages, API handlers, server actions
src/components/site/     public UI (header, footer, player, filters, forms, cards)
src/components/admin/    admin UI (shell, resource forms, booking status, settings, SEO, users, media)
src/lib/                 db, auth, permissions, repository, validation, storage, email, constants, types
src/content/             seed-data.json (verified fallback and seed source)
supabase/schema.sql      tables, indexes, triggers, RLS
scripts/                 check-colors, setup-db, seed, seed-media, generate-seed
tests/unit/              Vitest
tests/e2e/               Playwright + axe
supabase/realtime.sql    RLS policies, realtime publication, private live-change feed
```

## Security notes

- Supabase Row Level Security is enabled on every public table. Only public-content tables have `SELECT` granted to `anon`, filtered by RLS to public rows; private tables have no anon grants or policies and are not in the realtime publication. The server uses the owner database connection for writes; the database URL never reaches the browser.
- Admin mutations run through Server Actions or authenticated route handlers; every one re-checks the session and role. Admin APIs return 401 to visitors; admin pages redirect to `/admin/login`.
- Uploads are validated by magic bytes (SVG rejected), size-limited to 3 MB, and served from `/api/media/[id]` with a locked-down content type. Cloudinary-hosted assets are served from Cloudinary's CDN.
- Booking submissions are rate limited per IP hash (4 per hour), checked for honeypot and timing, validated with Zod and stored with a hashed IP only.
- Login attempts are rate limited. Passwords are hashed with bcrypt and never shown again after account creation.
- Security headers (`X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy`) are set in `next.config.ts`.

## Realtime QA and troubleshooting

- Browser live state: the public pill shows `Live updates on` or a reconnecting/offline state with Refresh/Reconnect. Admin top bar shows `Live · auto-updating` or a reconnecting/offline state.
- QA hook on public pages: `window.__fbLive.state()`, `window.__fbLive.dropSocket()` (simulates a dropped socket) and `window.__fbLive.reconnect()`.
- Unauthenticated `/api/admin/live` returns 401. An anon Realtime subscriber to private tables gets zero events because those tables are not in the publication and have no anon grants or policies.
- If the public pill says offline on a deployment, confirm `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are set for the Production target before building, then redeploy.

## Deployment

1. Push `main` to GitHub (`MelroseSaintDuh/fatboy-sse`).
2. Vercel project `fatboy-sse` under team `saints-work`, linked to the repo, framework Next.js, build command `npm run build`.
3. Set production env vars listed above and deploy. The Supabase database is shared by local and production; content edited in the admin appears live immediately because public pages are dynamic.
4. After launch: sign in at `/admin/login`, change the owner password in Users & roles, and remove `ADMIN_BOOTSTRAP_PASSWORD` from Vercel once the account exists.

## Known limitations at launch

- Resend key and a verified sending domain are not configured, so new-inquiry emails are not sent (bookings are saved and flagged `not_configured`).
- Cloudinary server API credentials are not set on the server, so admin uploads use the Postgres fallback. The four hero stills already on Cloudinary are recorded in the media library.
- YouTube import is disabled until `YOUTUBE_API_KEY` is set; videos are managed in the CMS.
- Social platform APIs are not connected; The Wire is curated manually.
- Unverified facts listed under "Content integrity rules" remain blank or hidden by design.
