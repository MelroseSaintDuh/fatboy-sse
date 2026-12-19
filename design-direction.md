# Fatboy SSE HQ — Design Direction

## 1. Business, audience, use

Fatboy SSE (Tyriq Thomas Kimbrough) is an Irvington, New Jersey-born rapper, comedian and entertainer. The site is his official digital headquarters: a music catalogue, video library, curated social hub, career record, press room and a booking gateway for promoters, brands, media and fans.

- **Fans** arrive from Instagram, TikTok and YouTube. They want the latest release, videos, funny moments and a fast way to follow him.
- **Promoters, brands and media** arrive to check credibility, see the work and send a serious inquiry without needing a private phone number.
- **The owner and team** use the admin CMS to publish releases, videos, social links, announcements, appearances, press, photos and booking decisions without touching code.

The public site must never look like a generic rapper landing page, a dark dashboard, or a template. It must feel commissioned, specific and alive.

## 2. Existing brand material

There is no published logo system. The material that exists is:

- Official YouTube thumbnails and artwork: cinematic widescreen music-video stills (sky-blue levitation for *Fly Away*, a warm domestic scene for *More than Friends*, a purple-lit street portrait for *Always on Time*/*Open Doors*, blue-lit crew shots).
- Apple Music / Spotify cover art: saturated photography, bold portraits, collage and illustrated covers.
- Public personality: loud, warm, funny, quick, self-made, "Big Biz" / FatboyGang, Jersey-rooted. The comedy is everyday-life observation, not hate or shock.

The site borrows its palette and type attitude from **broadcast graphics and public-access television**, not from record-label luxury.

## 3. Outside references (principle only, no layout copied)

1. **Public-access TV programme guides and community bulletin boards** — the information is dense, indexed and honest. Taken: channel numbering, timecodes, listing rows, "programme notes" captions.
2. **Broadcast sports / news title sequences** — a frame is a composition, not a card. Taken: oversized type crossing an image edge, a persistent channel bug, hard cuts and timed stills, cue dots and tally lights.
3. **Independent rap zine and club-flyer typography** — raw, funny, local. Taken: loud display type against small monospaced labels, index numbers, full-bleed photographs, cut-paper contrast.

Explicitly not used: black-and-gold luxury, neon glow, purple AI gradients, glass cards, cream paper, tickers, marquees, floating gradient blobs.

## 4. Creative concept

**"Public Access, Prime Time"** — a Jersey public-access channel that kept the community-bulletin honesty and grew into a prime-time entertainment network.

## 5. Colour system

| Token | Hex | Role |
|---|---|---|
| `--ink` | `#0C1113` | Dark ground; "on air" surfaces; primary text on chalk. Cool blue-black, not warm black. |
| `--ink-2` | `#131B1F` | Raised dark panels, player deck, footer bands. |
| `--chalk` | `#E3E7E8` | Primary light ground. Cool neutral chalk. |
| `--chalk-2` | `#C6CDD0` | Secondary light surface, input wells, dividers. |
| `--cobalt` | `#2F4BFF` | Primary action and link accent on light surfaces. Broadcast-blue, saturated, unmistakably digital. |
| `--lime` | `#D8F25A` | Tally-light highlight: featured flags, live cues, playhead, hover cue. |
| `--cue` | `#FF5A3C` | Cue-dot accent for announcements, errors and urgent listing markers. Used sparingly. |
| `--sky` | `#A9C7FF` | Quiet informational accent on dark surfaces. |
| `--chalk-text` | `#F2F5F5` | Body text on ink. |
| `--chalk-muted` | `#9BA7AC` | Secondary text on ink. |
| `--ink-muted` | `#4B585D` | Secondary text on chalk. |

Rules: Cobalt and lime are never placed as text on each other. Lime is a marker on ink; cobalt is an action on chalk. No gradients are used for surfaces or text. No warm cream, bone, tan or beige surface appears anywhere, including emails and OG images. Hairlines are alpha of the local text colour.

## 6. Typography

- **Display — Bowlby One** (Google Fonts, 400). Fat, friendly, poster-loud. Used for hero wordmark, page titles, release titles and pull quotes. Tight leading (0.86–0.94), no italics, clipped to fit on mobile.
- **Body — Instrument Sans** (variable). Clear, contemporary, slightly condensed. Used for paragraphs, forms, navigation names and buttons at 500–700.
- **Data — DM Mono** (400/500). Uppercase timecodes, section indices, metadata, labels, tags and table headers. Letter-spacing 0.06–0.14em.

Type scale (clamp): hero `clamp(4.4rem, 17vw, 17rem)`, page title `clamp(3rem, 9vw, 8rem)`, section title `clamp(2rem, 4.6vw, 4.2rem)`, body 1rem–1.125rem, data 0.6875–0.8125rem.

## 7. Composition system

- **Navigation**: fixed "channel bar" on desktop: boxed `FB/SSE` mark, timecode `CH. 24`, six text links, cobalt `Book` block. Turns solid ink after scroll. Mobile: black bar + full-screen broadcast schedule menu with large numbered rows. No hamburger-to-drawer imitation.
- **Hero**: a full-bleed "broadcast still" stage, not a split text/photo hero. Three official video stills crossfade behind a giant stacked wordmark anchored bottom-left. A right-hand vertical rail reads `ON AIR / IRVINGTON, NJ / EST. 1993`. A static lower-third lists what is on tonight. A channel bug sits top-left. Scroll cue at the bottom.
- **Section rhythm**: alternating ink and chalk chapters separated by hard edges. Each chapter opens with a mono index (`01 / MUSIC`) and an oversized display title. Content is organised as **rule-separated listings and typographic grids**, not floating rounded cards.
- **Images**: full-bleed or hard-cropped rectangles, square corners, thin ink outlines. Official artwork and video stills keep their own colours. No rounded image corners, no overlays heavier than a 30% ink scrim for legibility.
- **Cards / rules / no-card**: release rows are listing rows with artwork chip, number and metadata; video tiles are "tape stills" with timecode labels; social items are "wire cards" with a 1px rule and platform slug, no shadow; booking categories are a numbered directory. Buttons are rectangular with a clipped bottom-right corner; only status filters use small bordered chips.
- **Footer**: "END OF BROADCAST" transmission panel on ink: large static wordmark, link columns, official social links, verification note, legal line.

## 8. Interaction and motion

- Purposeful, sparse, and physically quick. One motion library: **Motion (motion/react)** for entrance and scroll reveals plus one parallax transform. CSS handles the hero crossfade and the tally blink (a single dot, never text).
- Hero: timed crossfade every 6.5 seconds; type enters once with a clipped rise, 700–900 ms, staggered; parallax drift on the image stage only (±28 px).
- Scroll reveals: opacity + 18 px rise, once, 500 ms, 60 ms stagger. Video facades load on click. No hover-zoom on every image.
- **Deliberately absent**: marquees, ticker strips, scrolling/sliding text of any kind, cursor followers, page-loaders, smooth-scroll hijacking, glowing borders, auto-playing audio, confetti.
- **Reduced motion**: `prefers-reduced-motion: reduce` disables crossfade autoplay, parallax, entrance transforms and blinking; content is immediately visible, navigation and player still work.

## 9. Repetition audit

Compared against the workspace defaults (`saas-landing`, warm editorial templates), the owner's earlier HBK Dinero and Cache Capri sites, and the connected services' default pages. Those earlier sites are not copied; their code was not used.

| Axis | Proposed value | Against HBK Dinero / Cache Capri / templates |
|---|---|---|
| Ground | Cool chalk `#E3E7E8` + cool ink `#0C1113` | No warm cream, no purple-black dashboard |
| Accent | Cobalt + lime + cue tomato | No black-and-gold, no neon purple |
| Display type | Bowlby One | Not the earlier projects' serif/sans pairing |
| Body type | Instrument Sans | Different family and tone |
| Hero | Full-bleed broadcast stage with stacked wordmark | No split text/photo, no centred badge hero |
| Navigation | Channel bar + programme-guide mobile menu | No generic logo-centre or drawer layout |
| Section order | On air → programme guide → music → video → wire → story → booking | No alternating image/text rows |
| Card geometry | Square, rule-led listings and tape stills | No rounded card grids, no squircle |
| Image ratio | 16:9 stills and 1:1 artwork | No rounded portrait tiles |
| Footer | "End of broadcast" transmission panel | Different structure and tone |
| Motion | Timed stills, one-shot reveals, one parallax layer | No marquee, no scroll hijack, no hover zoom everywhere |

**Originality risk**: the dark-hero/public-access TV trope exists in culture. The differentiation is the specific Jersey public-access + programme-guide system, the cobalt/chalk/lime palette, Bowlby One, and the rule-led listings. Hero layout and palette are project-specific, not template outputs.

## 10. Accessibility & quality bars

- Text contrast: chalk `#E3E7E8` on ink `#0C1113` is high; `#9BA7AC` on ink is ≥ 6:1; `#4B585D` on chalk is ≥ 6:1. Cobalt `#2F4BFF` is used with white text only on fills; cobalt text on chalk only for large/bold labels and verified with axe.
- All interactive controls keyboard reachable with visible `:focus-visible` outline (3px lime on ink, 3px cobalt on chalk).
- One `<h1>` per page, ordered headings, landmark elements, skip link.
- Video and audio only play after explicit user action. Player shows official 30-second Apple Music previews; full playback opens official services.
- Images have descriptive alt text; layout dimensions are reserved to avoid shift.
- Motion respects reduced-motion.
