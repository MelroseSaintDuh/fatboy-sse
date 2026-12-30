# Design direction — "FATBOY SSE: Tru"

The public site now follows the look of Fatboy's real site at https://fatboysse.vercel.app.
That site is a separate project and cannot be deployed from this repository.
This repository carries its design, plus our own routes, data, booking desk, admin and APIs.

## What the reference commits to

- **One idea:** a dark film-poster reel. Near-black pages, one bright green accent, huge wide uppercase type, real photos and album art.
- **Palette**
  - Page: `#111111`
  - Deep section / footer / header bar: `#0a0a0a`
  - Panel: `#161616`
  - Text: `#f5f5f5`, muted `rgba(245,245,245,0.7)`
  - Accent green: `#3ddc84`, hover `#63e8a0`, deep (for text on light paper) `#14713c`
  - Hairlines: `rgba(255,255,255,0.12)` and `0.24`
  - Light booking form paper: `#f5f5f5` with `#111111` text (the reference's cream is not allowed by our colour guard)
- **Type**
  - Display: **Archivo** (variable width axis), weight 900, uppercase; wide setting for the hero wordmark and "PICK YOUR PLAYER".
  - Body and labels: **Geist** (variable). Labels and meta are uppercase with wide tracking.
  - No serif, no mono typewriter look. `.mono` maps to Geist with uppercase tracking.
- **Scale**
  - Hero wordmark: `clamp(2.5rem, 8.2vw, 7.6rem)`, green, centred over a dark photo.
  - Page titles: `clamp(3rem, 8vw, 7.8rem)`, with the last word in green.
  - Section titles: `clamp(2.4rem, 5vw, 5.2rem)`.
  - Labels: 10–12px, 600–800 weight, 0.1–0.16em tracking.
- **Controls**
  - Buttons are pills (fully rounded). Primary = green pill with black text. Secondary = transparent pill with a hairline border. No clipped corners.
  - Cards use 8–22px radii and hairline borders. Album discs are circles with a soft shadow.
- **Home order**
  1. Hero (`#hero`): full-screen photo, green "FATBOY SSE", "Explore Fatboy SSE →".
  2. Photo wall: 3-column video stills with two static strips of oversized faint text.
  3. Reel banner: "Now Streaming / Reel 01 / A FATBOY SSE Production / FATBOY SSE / STREAM IT." and a static green belt strip.
  4. The Catalogue: "THE CATALOGUE / PICK YOUR PLAYER" with circular release discs and preview play buttons.
  5. New sneak peek: latest video in a green-outlined card with poster and play control.
  6. The Wire: curated social cards.
  7. Work with Fatboy SSE: full green block, black type, outlined second line, photo and black booking panel.
  8. Electronic Press Kit: photo, "FATBOY SSE" with outlined "SSE", bio, real counts, stream pills.
  9. Footer: brand, three green-titled link columns, copyright line and back-to-top.
- **Inner pages**
  - Dark intro with numbered kicker, huge uppercase title (last word green) and muted lead.
  - Dark panels and cards with green accents, green pills, circular play buttons.
  - Booking form sits in a light paper panel; success panel is dark with a green top border.
- **Motion**
  - No marquees, tickers, auto-sliders or moving text. The reference's scrolling strips are built here as static `.strip` bands.
  - Only hover transitions and a short view-reveal remain. `prefers-reduced-motion` turns them off.

## Guard rails

- Keep the FB/SSE sticker mark and the icon set (`public/icon.svg`, favicon, PNGs, manifest, JSON-LD).
- Keep old token names (`--ink`, `--chalk`, `--lime`, `--cobalt`, `--font-display`, `--font-body`, `--font-mono`) mapped to the new values so `admin.css`, `live.css` and inline styles keep working.
- Run `npm run check:colors` inside `npm run build` to block banned colour families and marquee patterns.
- Do not use the words "Preview by Cinema Makers" or add any preview banner. This build is the real site.
