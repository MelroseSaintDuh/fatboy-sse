/**
 * Regenerates src/content/seed-data.json from public, official sources:
 * - Apple Music / iTunes Search API (catalogue, tracklists, official 30s previews)
 * - FATBOY SSE official YouTube channel (video list via oEmbed + public RSS feed)
 *
 * Run: node scripts/generate-seed.mjs
 * No private data or fabricated facts are added here. Curation notes below are
 * limited to facts published by the cited outlets.
 */
import fs from "node:fs/promises";
import path from "node:path";

const OUT = path.resolve("src/content/seed-data.json");
const APPLE_ARTIST_ID = "1102463810";
const YT_CHANNEL_ID = "UCbbOVlJshriCG7df6tIyouA";

async function getJson(url) {
  const r = await fetch(url, { headers: { "user-agent": "fatboy-sse-hq-seed/1.0" } });
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  return r.json();
}
async function getText(url) {
  const r = await fetch(url, { headers: { "user-agent": "Mozilla/5.0 (compatible; fatboy-sse-hq-seed/1.0)" } });
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  return r.text();
}

const slugify = (s) =>
  s
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/['’`]/g, "")
    .replace(/\$/g, "s")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80) || "release";

const cleanTitle = (name) =>
  name
    .replace(/\s*-\s*Single$/i, "")
    .replace(/\s*\[Explicit\]$/i, "")
    .trim();

/* ------------------------------ MUSIC ------------------------------ */

const curated = {
  "6851970914": {
    description:
      "Single by Mamba Cinco featuring Hbk Deniro and Fatboy SSE, released December 26, 2026 on VibeGod ent. Fatboy SSE appears as a featured artist.",
    label: "VibeGod ent.",
  },
  "1781750635": {
    description:
      "The 14-track album from Fatboy SSE, released November 26, 2024. It includes \"Lose You\" and \"Sexy n' You Know It.\"",
    label: "Apple Music catalogue",
  },
  "1476329070": {
    description:
      "\"I named my project Tyriq, because it's the real me,\" Fatboy SSE told XXL in October 2019. The 16-track album arrived August 30, 2019 and includes \"Drake\" and \"Afterparty.\"",
    label: "Apple Music catalogue",
  },
  "1442390521": {
    description:
      "Released November 16, 2018 on Fatboy SSE's 25th birthday via FatboyGang / EMPIRE. The project features Lil Yachty, YFN Lucci, Lil Tjay, Jadakiss, Drama, Lar$$en and more.",
    label: "FatboyGang / EMPIRE",
  },
  "1407073196": {
    description: "The first volume of the FatboyGang collective's mixtape series, released July 4, 2018.",
    label: "Apple Music catalogue",
  },
  "1222697103": {
    description: "A Fat Kid Loves Cake, a 10-track project from Fatboy SSE, released April 3, 2017.",
    label: "Apple Music catalogue",
  },
  "1222698229": {
    description: "2 Fat is a 17-track project listed under Fat Boy SSE on Apple Music, released in 2017.",
    label: "Apple Music catalogue",
  },
};
const SPOTIFY = {
  "1442390521": "https://open.spotify.com/album/2LCZr0BxLFNGsTPKoo0Wa6",
  "1781750635": "https://open.spotify.com/album/613FYA402TD7d8CJS6TxC3",
  "1273868901": "https://open.spotify.com/album/6fMwRYEZ2DNsWLkHCtWAq3",
  "1594247085": "https://open.spotify.com/album/6grUfUmooqCUwgxEvt5dAm",
};
const FEATURED_SLUGS = new Set([
  "good-hearts-never-die",
  "tyriq",
  "boobie-from-the-block",
  "a-fat-kid-loves-cake",
  "fatboygang-mixtape-vol-1",
  "julio-dreams",
  "me-myself-and-i-feat-cache-capri",
  "fly-away",
  "love-yourself",
]);
// Apple lists the 2 Fat project under a second artist page.
// 6851970914 is Mamba Cinco's "PINK (feat. Hbk Deniro & Fatboy SSE)" (Fatboy SSE as featured artist).
const EXTRA_COLLECTION_IDS = ["1273868901", "6851970914"];
const RELEASE_OVERRIDES = {
  "6851970914": {
    kind: "featured",
    credits: "Mamba Cinco",
    featured_artists: ["Hbk Deniro", "Fatboy SSE"],
    artwork_url: "/assets/music/pink-feat-hbk-deniro-fatboy-sse.webp",
  },
};

async function buildReleases() {
  const lookup = await getJson(
    `https://itunes.apple.com/lookup?id=${APPLE_ARTIST_ID}&entity=album&limit=200`
  );
  let collections = lookup.results.filter((x) => x.wrapperType === "collection");
  for (const id of EXTRA_COLLECTION_IDS) {
    const extra = await getJson(`https://itunes.apple.com/lookup?id=${id}&entity=album`);
    const c = extra.results.find((x) => x.wrapperType === "collection");
    if (c) collections.push({ ...c, artistName: id === "6851970914" ? c.artistName : "Fatboy Sse", _extra: true });
  }
  // De-duplicate re-uploads of the same title and date, keeping the earliest id.
  const seen = new Set();
  collections = collections
    .sort((a, b) => (a.releaseDate || "").localeCompare(b.releaseDate || ""))
    .filter((c) => {
      const key = `${cleanTitle(c.collectionName).toLowerCase()}|${(c.releaseDate || "").slice(0, 10)}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });

  const releases = [];
  const usedSlugs = new Set();
  const queue = [...collections];
  async function worker() {
    while (queue.length) {
      const c = queue.shift();
      const id = String(c.collectionId);
      let tracks = [];
      try {
        const det = await getJson(`https://itunes.apple.com/lookup?id=${id}&entity=song&limit=60`);
        tracks = det.results
          .filter((x) => x.wrapperType === "track")
          .sort((a, b) => (a.trackNumber || 0) - (b.trackNumber || 0))
          .map((t) => ({
            title: t.trackName,
            position: t.trackNumber || 1,
            duration_ms: t.trackTimeMillis || null,
            preview_url: t.previewUrl || null,
            apple_track_id: String(t.trackId),
            featured_artists: [],
          }));
      } catch (e) {
        console.warn("tracks failed", id, e.message);
      }
      const rawName = cleanTitle(c.collectionName);
      const date = (c.releaseDate || "").slice(0, 10) || null;
      const nameL = rawName.toLowerCase();
      const artistL = (c.artistName || "").toLowerCase();
      let kind = "single";
      if (tracks.length > 1 || c.trackCount > 1) {
        if (nameL === "love yourself") kind = "compilation";
        else if (nameL.includes("mixtape")) kind = "mixtape";
        else if (nameL.includes("a fat kid loves cake")) kind = "mixtape";
        else kind = "album";
      } else if (artistL.includes("fatboy") || artistL.includes("fat boy")) {
        const others = (c.artistName || "")
          .split(/\s*(?:&|,| x | X | and )\s*/)
          .filter((n) => !/fatboy|fat boy/i.test(n));
        if (others.length) kind = "collaboration";
        else if (/\(feat\.|\[feat\./i.test(rawName) && /feat\.\s*(?!fatboy|fat boy)/i.test(rawName)) kind = "collaboration";
      }
      if (/feat\.\s*fatboy|feat\.\s*fat boy/i.test(c.collectionName) || artistL.startsWith("fatboy sse &") === false && /feat\.\s*fatboy/i.test(artistL)) {
        kind = "featured";
      }
      if (/^fatboy sse &/i.test(c.artistName || "")) kind = "collaboration";
      if (/&\s*fatboy sse|fatboy sse\s*&/i.test(rawName)) kind = "collaboration";
      const override = RELEASE_OVERRIDES[id];
      if (override) kind = override.kind;

      let slug = slugify(rawName);
      if (usedSlugs.has(slug)) slug = `${slug}-${date ? date.slice(0, 4) : id.slice(-4)}`;
      if (usedSlugs.has(slug)) slug = `${slug}-${id.slice(-4)}`;
      usedSlugs.add(slug);

      const art = override?.artwork_url || (c.artworkUrl100 || "").replace("100x100bb", "1000x1000bb");
      let label = c.copyright || "";
      const notes = curated[id];
      releases.push({
        slug,
        title: rawName,
        kind,
        release_date: date,
        artwork_url: art,
        artwork_alt: `Cover art for ${rawName} by ${c.artistName || "Fatboy SSE"}`,
        description: notes?.description || null,
        credits: override?.credits || null,
        label: notes?.label || null,
        featured_artists: override?.featured_artists || [],
        streaming_links: {
          apple_music: (c.collectionViewUrl || "").split("?")[0],
          ...(SPOTIFY[id] ? { spotify: SPOTIFY[id] } : {}),
        },
        embed_url: `https://embed.music.apple.com/us/album/${id}`,
        source_name: "Apple Music catalogue",
        source_url: (c.collectionViewUrl || "").split("?")[0],
        apple_collection_id: id,
        copyright: label,
        status: "published",
        featured: FEATURED_SLUGS.has(slug),
        sort_order: 0,
        tracks,
        _date: date,
      });
    }
  }
  await Promise.all(Array.from({ length: 6 }, worker));
  releases.sort((a, b) => (b._date || "").localeCompare(a._date || ""));
  for (const r of releases) delete r._date;
  return releases;
}

/* ------------------------------ VIDEOS ------------------------------ */

const YT_VIDEOS = [
  ["no6b9HxpzoY", "music_video", "Music videos", "The official video for \"Julio Dreams,\" uploaded November 20, 2026 on the FATBOY SSE channel."],
  ["XNPODndPqzQ", "collaboration", "Collaborations", "Fatboy SSE links with OG HOMI on \"On to Something.\""],
  ["PymSDa6bwkk", "collaboration", "Collaborations", "\"Chanel Day\" with OG HOMI and HBK Dinero."],
  ["XPtKRsbu0-w", "performance", "Performances", "\"Ruth Chris\" performance from the FATBOY SSE channel."],
  ["23k9Q0fiNiA", "short_form", "Shorts", "\"LUST\" — a short-form drop from the official channel."],
  ["eE3tn7bWXX8", "music_video", "Music videos", "The official \"Fly Away\" video. The single was released April 16, 2021."],
  ["qRJkA0Sm88c", "music_video", "Music videos", "\"More than Friends\" — the official video for the November 2020 single."],
  ["Jp8jqGQGWCk", "music_video", "Music videos", "The official \"OUUWEEE\" video featuring Kocky Ka."],
  ["5MczjpvRLEw", "behind_the_scenes", "Behind the scenes", "Behind-the-scenes lyric video for \"Fly Away (Remix)\" with Blueface."],
  ["rwbTy2rqVp0", "music_video", "Music videos", "The official \"Ride or Die\" video, shot by @_alphaFilms_."],
  ["F_mkMXhO7lE", "music_video", "Music videos", "The official \"NJ Transit\" video with Big Krimmy."],
  ["TApCLs53_r4", "music_video", "Music videos", "The official \"Waste Time\" video."],
  ["-uF3MNB1Iq8", "music_video", "Music videos", "The official \"Open Doors\" video."],
  ["GfuDdHEK2Qk", "music_video", "Music videos", "The official \"Rains And Pours\" video."],
  ["zI8ICZ5HIzc", "music_video", "Music videos", "The official \"We Up\" video featuring Zay Flamez."],
  ["lrmii76yKD0", "music_video", "Music videos", "\"Wonders\" official lyric video."],
  ["TFkkUgU2FLo", "music_video", "Music videos", "\"Grandma Cookies\" official audio."],
  ["FI58Q0kJRkE", "music_video", "Music videos", "The official \"I Can\" video."],
  ["m6s7S3OB0_k", "music_video", "Music videos", "\"Ready 2 Go\" official video featuring Max YB."],
  ["KcyHScGw8Lk", "music_video", "Music videos", "The official \"Tiana\" music video."],
  ["NXpmhyBbFeA", "music_video", "Music videos", "\"Throwin Up C's\" official video."],
  ["8uSXicS8iA8", "music_video", "Music videos", "\"HELL YEAH\" from the FATBOY SSE channel."],
  ["dLMsd_3A5TQ", "freestyle", "Freestyles & bars", "\"Many Men Freestyle\" — official video."],
  ["pluI3yid5yo", "freestyle", "Freestyles & bars", "\"Flamerz Flow Freestyle\" with Kazzie Stoner."],
  ["jeY3YJDie_E", "freestyle", "Freestyles & bars", "\"We Paid Freestyle\" — official music video."],
  ["uq51_ouSwg4", "music_video", "Music videos", "\"NJ Transit\" official audio with Big Krimmy."],
  ["R7blIWSR7Ow", "music_video", "Music videos", "\"No Sleep\" official audio featuring FL3A."],
  ["wVhNzCdzpzY", "music_video", "Music videos", "\"Ride or Die\" official audio."],
  ["kQTUJsirUrw", "music_video", "Music videos", "\"OUUWEEE\" official lyric video featuring Kocky Ka."],
  ["_sdkFm1o5wg", "music_video", "Music videos", "\"Fly Away\" visualizer."],
  ["_ddBpFgNAOA", "comedy", "Comedy & shorts", "Comedy short from the official FATBOY SSE channel."],
  ["rCPJVAbkJpk", "comedy", "Comedy & shorts", "Comedy short from the official FATBOY SSE channel."],
  ["zXs953h0IVA", "comedy", "Comedy & shorts", "\"Buldak Chips Chopped Cheese\" — comedy short."],
  ["oRB_1cqYJvE", "comedy", "Comedy & shorts", "Comedy short from the official FATBOY SSE channel."],
  ["vLp80CMg3CA", "comedy", "Comedy & shorts", "\"Cooking with my bro from Yonkers NY\" — comedy short."],
  ["BuSic2QbG70", "comedy", "Comedy & shorts", "Comedy short from the official FATBOY SSE channel."],
  ["uHE6rZfu6ts", "comedy", "Comedy & shorts", "Family-life comedy short from the official channel."],
  ["xSbAscLv3I0", "comedy", "Comedy & shorts", "\"Get money stress less\" — comedy short."],
  ["ZR5RaoarqJY", "short_form", "Shorts", "\"Bout the Hoe\" short-form promo."],
  ["W4kfzQfnrDI", "short_form", "Shorts", "\"Grandma Cookies\" short-form promo."],
];

const YT_SLUGS = {"no6b9HxpzoY": "julio-dreams-official-video", "XNPODndPqzQ": "on-to-something", "PymSDa6bwkk": "chanel-day", "XPtKRsbu0-w": "ruth-chris-performance", "23k9Q0fiNiA": "lust", "eE3tn7bWXX8": "fly-away-official-video", "qRJkA0Sm88c": "more-than-friends-official-video", "Jp8jqGQGWCk": "ouuweee-official-video", "5MczjpvRLEw": "fly-away-remix-bts", "rwbTy2rqVp0": "ride-or-die-official-video", "F_mkMXhO7lE": "nj-transit-official-video", "TApCLs53_r4": "waste-time-official-video", "-uF3MNB1Iq8": "open-doors", "GfuDdHEK2Qk": "rains-and-pours", "zI8ICZ5HIzc": "we-up", "lrmii76yKD0": "wonders", "TFkkUgU2FLo": "grandma-cookies-audio", "FI58Q0kJRkE": "i-can", "m6s7S3OB0_k": "ready-2-go", "KcyHScGw8Lk": "tiana", "NXpmhyBbFeA": "throwin-up-cs", "8uSXicS8iA8": "hell-yeah", "dLMsd_3A5TQ": "many-men-freestyle", "pluI3yid5yo": "flamerz-flow-freestyle", "jeY3YJDie_E": "we-paid-freestyle", "uq51_ouSwg4": "nj-transit-audio", "R7blIWSR7Ow": "no-sleep-audio", "wVhNzCdzpzY": "ride-or-die-audio", "kQTUJsirUrw": "ouuweee-lyric-video", "_sdkFm1o5wg": "fly-away-visualizer", "_ddBpFgNAOA": "asked-your-mother", "rCPJVAbkJpk": "shit-be-too-seasoned", "zXs953h0IVA": "buldak-chips-chopped-cheese", "oRB_1cqYJvE": "pork-check", "vLp80CMg3CA": "cooking-with-my-bro", "BuSic2QbG70": "facts-sad-but-true", "uHE6rZfu6ts": "my-son-always-wanna-play", "xSbAscLv3I0": "get-money-stress-less", "ZR5RaoarqJY": "bout-the-hoe", "W4kfzQfnrDI": "grandma-cookies-short", "Xg6tEnUH3a4": "blueprint-to-success-2024"};
async function buildVideos() {
  const rss = await getText(`https://www.youtube.com/feeds/videos.xml?channel_id=${YT_CHANNEL_ID}`).catch(() => "");
  const rssDates = {};
  for (const m of rss.matchAll(/<entry>([\s\S]*?)<\/entry>/g)) {
    const id = m[1].match(/<yt:videoId>([^<]+)/)?.[1];
    const published = m[1].match(/<published>([^<]+)/)?.[1];
    if (id && published) rssDates[id] = published;
  }
  const videos = [];
  const used = new Set();
  for (const [id, category, collection, description] of YT_VIDEOS) {
    let title = "";
    let author = "FATBOY SSE";
    try {
      const d = await getJson(`https://www.youtube.com/oembed?url=${encodeURIComponent("https://www.youtube.com/watch?v=" + id)}&format=json`);
      title = d.title;
      author = d.author_name;
    } catch {
      title = description;
    }
    used.add(id);
    videos.push({
      youtube_id: id,
      slug: YT_SLUGS[id] || slugify(title) || `video-${id}`,
      title,
      description,
      category,
      collection,
      thumbnail_url: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
      published_at: rssDates[id] || null,
      duration: null,
      source_name: "FATBOY SSE (YouTube)",
      source_url: `https://www.youtube.com/watch?v=${id}`,
      status: "published",
      featured: id === "eE3tn7bWXX8",
      sort_order: videos.length,
      _author: author,
    });
  }
  // Verified third-party interview on Respect My Blueprint Podcast.
  videos.push({
    youtube_id: "Xg6tEnUH3a4",
    slug: "fatboy-sse-unveils-his-blueprint-to-success-2024",
    title: "FATBOY SSE UNVEILS HIS BLUEPRINT TO SUCCESS | podcast with Fatboy SSE 2024",
    description: "Interview with Respect My Blueprint Podcast. Embedded from the original publisher's YouTube channel.",
    category: "interview",
    collection: "Interviews",
    thumbnail_url: "https://i.ytimg.com/vi/Xg6tEnUH3a4/hqdefault.jpg",
    published_at: "2024-01-04T00:00:00.000Z",
    duration: null,
    source_name: "Respect My Blueprint Podcast (YouTube)",
    source_url: "https://www.youtube.com/watch?v=Xg6tEnUH3a4",
    status: "published",
    featured: true,
    sort_order: 100,
    _author: "Respect My Blueprint Podcast",
  });
  return videos.map(({ _author, ...v }) => v);
}

/* ------------------------------ STATIC EDITORIAL ------------------------------ */

const HERO_SLIDES = [
  {
    image: "https://res.cloudinary.com/saintscloud/image/upload/fatboy-sse/hero/fly-away-hero.jpg",
    alt: "Fatboy SSE floating against a blue sky in the official Fly Away video",
    kicker: "FLY AWAY",
    line: "The one that took off.",
  },
  {
    image: "https://res.cloudinary.com/saintscloud/image/upload/fatboy-sse/hero/more-than-friends-hero.jpg",
    alt: "Fatboy SSE and his family in a warm parlour scene from the More than Friends video",
    kicker: "MORE THAN FRIENDS",
    line: "The lover-boy era.",
  },
  {
    image: "https://res.cloudinary.com/saintscloud/image/upload/fatboy-sse/hero/ouuweee-crew.jpg",
    alt: "Fatboy SSE in a white tee in front of his crew on a staircase in the OUUWEEE video",
    kicker: "OUUWEEE",
    line: "Whole crew. One channel.",
  },
];

const SOCIAL_LINKS = [
  { platform: "Instagram", handle: "@fatboy", url: "https://www.instagram.com/fatboy/", note: "Official account" },
  { platform: "TikTok", handle: "@fatboy", url: "https://www.tiktok.com/@fatboy", note: "Official account" },
  { platform: "YouTube", handle: "@FATBOYSSE", url: "https://www.youtube.com/@FATBOYSSE", note: "Official music channel" },
  { platform: "Facebook", handle: "@ssefatboy", url: "https://www.facebook.com/ssefatboy", note: "Official page" },
  { platform: "Spotify", handle: "Fatboy SSE", url: "https://open.spotify.com/artist/3z2IySIVkUy23tiLxLy4Wh", note: "Artist profile" },
  { platform: "Apple Music", handle: "Fatboy SSE", url: "https://music.apple.com/us/artist/fatboy-sse/1102463810", note: "Artist profile" },
  { platform: "SoundCloud", handle: "fatboy sse", url: "https://soundcloud.com/yung_fats", note: "Official SoundCloud" },
];

const PRESS_ITEMS = [
  {
    title: "Fatboy SSE Counts His Blessings in New Freestyle",
    outlet: "XXL",
    kind: "article",
    url: "https://www.xxlmag.com/fatboy-sse-freestyle/",
    published_at: "2019-10-11",
    excerpt:
      "XXL premiered Fatboy SSE's \"What I Do\" freestyle and spoke with him about the Tyriq album, growing as a man and why \"hustlers don't fold.\"",
    status: "published",
    verified: true,
    featured: true,
  },
  {
    title: "Social Media Sensation/Rapper Fatboy SSE Announces Boobie From The Block Mixtape",
    outlet: "Audible Treats",
    kind: "press_release",
    url: "https://audibletreats.com/fatboy-sse_pr1/",
    published_at: "2018-11-06",
    excerpt:
      "The announcement of Boobie From The Block, out November 16 via EMPIRE, with features from Lil Yachty, YFN Lucci, Lil Tjay, Drama, Lar$$en, Crunch Calhoun and Fuzzy Fazu.",
    status: "published",
    verified: true,
    featured: false,
  },
  {
    title: "Fatboy SSE Brings Hilarity and Rhymes to BT",
    outlet: "Erie Reader",
    kind: "article",
    url: "https://www.eriereader.com/article/fatboy-sse-brings-hilarity-and-rhymes-to-bt",
    published_at: "2019-08-28",
    excerpt:
      "Preview of the Tyriq tour stop at Basement Transmissions in Erie, tracing his start in Vine videos to a touring career.",
    status: "published",
    verified: true,
    featured: false,
  },
  {
    title: "What's New with Fatboy?",
    outlet: "SOB's",
    kind: "interview",
    url: "https://old.sobs.com/new-release/whats-new-with-fatboy",
    published_at: "2020-10-15",
    excerpt:
      "Interview covering his new EMPIRE deal, his family, and the R&B-leaning direction behind \"More than Friends.\"",
    status: "published",
    verified: true,
    featured: false,
  },
  {
    title: "Fatboy Sse Shares His Keys to Social Media Success and Tour Life with Fetty Wap",
    outlet: "HOT 97",
    kind: "appearance",
    url: "https://www.hot97.com/news/fatboy-sse-shares-his-keys-to-social-media-success-and-tour-life-with-fetty-wap-video",
    published_at: "2018-02-06",
    excerpt:
      "Hip Hop Mike sits down with the New Jersey native about building a social-media platform and touring with Fetty Wap.",
    status: "published",
    verified: true,
    featured: false,
  },
  {
    title: "Fatboy SSE and Yaya Flawless On Money, Love, Marriage, OnlyFans, Tattoos, Sobriety",
    outlet: "DJ Smallz Eyes",
    kind: "interview",
    url: "https://podcasts.apple.com/kh/podcast/fatboy-sse-and-yaya-flawless-on-money-love-marriage/id1632270209?i=1000716300138",
    published_at: "2025-07-08",
    excerpt:
      "A 42-minute interview with DJ Smallz, filmed June 23, 2025, covering family, marriage, sobriety and business.",
    status: "published",
    verified: true,
    featured: false,
  },
  {
    title: "Fatboy SSE Unveils His Blueprint to Success",
    outlet: "Respect My Blueprint Podcast",
    kind: "interview",
    url: "https://www.youtube.com/watch?v=Xg6tEnUH3a4",
    published_at: "2024-01-04",
    excerpt:
      "Podcast conversation on consistency, the move from comedy to music, success and family dynamics.",
    status: "published",
    verified: true,
    featured: false,
  },
];

const PORTFOLIO_ITEMS = [
  { title: "Born in Irvington, New Jersey", category: "biography", year: 1993, date_label: "November 16, 1993", description: "Tyriq Thomas Kimbrough is born in Irvington, New Jersey. Sources: Wikidata, Genius, Erie Reader.", status: "published", verified: true, sort_order: 10 },
  { title: "Vine and Instagram comedy", category: "comedy", year: 2016, date_label: "2010s", description: "Builds a following with skits, rants and everyday-life comedy on Vine and Instagram. Audible Treats describes him as an actor and rapper with an edge for comedy, surprise and topical commentary.", status: "published", verified: true, sort_order: 20 },
  { title: "Tours with Fetty Wap", category: "performance", year: 2018, date_label: "February 2018", description: "Discusses touring with Fetty Wap and social-media success in a HOT 97 interview with Hip Hop Mike.", link_url: "https://www.hot97.com/news/fatboy-sse-shares-his-keys-to-social-media-success-and-tour-life-with-fetty-wap-video", status: "published", verified: true, sort_order: 30 },
  { title: "FATBOYGANG MIXTAPE, Vol. 1", category: "music", year: 2018, date_label: "July 4, 2018", description: "The first volume of the FatboyGang collective's mixtape series is released.", status: "published", verified: true, sort_order: 40 },
  { title: "Boobie From The Block", category: "music", year: 2018, date_label: "November 16, 2018", description: "His debut project arrives on his 25th birthday via FatboyGang / EMPIRE, with Lil Yachty, YFN Lucci, Lil Tjay, Jadakiss, Drama and more.", link_url: "https://audibletreats.com/fatboy-sse_pr1/", status: "published", verified: true, sort_order: 50 },
  { title: "TYRIQ album", category: "music", year: 2019, date_label: "August 30, 2019", description: "A 16-track album named after his own first name. \"It's the real me,\" he told XXL.", status: "published", verified: true, sort_order: 60 },
  { title: "Tyriq tour — Basement Transmissions, Erie", category: "performance", year: 2019, date_label: "September 6, 2019", description: "A night of music and comedy on the Tyriq tour, previewed by the Erie Reader.", link_url: "https://www.eriereader.com/article/fatboy-sse-brings-hilarity-and-rhymes-to-bt", status: "published", verified: true, sort_order: 70 },
  { title: "XXL \"What I Do\" freestyle", category: "press", year: 2019, date_label: "October 11, 2019", description: "XXL premieres his freestyle and prints his reflection on growing as a man and his mother's sacrifice.", link_url: "https://www.xxlmag.com/fatboy-sse-freestyle/", status: "published", verified: true, sort_order: 80 },
  { title: "More than Friends", category: "music", year: 2020, date_label: "November 18, 2020", description: "A love-song single that nods to Biz Markie's \"Just a Friend.\" He told SOB's he wanted to bring old-school R&B feeling back.", link_url: "https://old.sobs.com/new-release/whats-new-with-fatboy", status: "published", verified: true, sort_order: 90 },
  { title: "Fly Away", category: "music", year: 2021, date_label: "April 16, 2021", description: "The melodic single and its sky-high official video become a signature record. A remix with Blueface follows on November 18, 2021.", status: "published", verified: true, sort_order: 100 },
  { title: "Good Hearts Never Die", category: "music", year: 2024, date_label: "November 26, 2024", description: "A 14-track album including \"Lose You\" and \"Sexy n' You Know It,\" with production and features from collaborators including DUSTY LOCANE and Juhovah.", status: "published", verified: true, sort_order: 110 },
  { title: "Me Myself & I", category: "music", year: 2026, date_label: "April 13, 2026", description: "Single featuring Caché Capri, listed on Apple Music.", status: "published", verified: true, sort_order: 120 },
  { title: "Julio Dreams", category: "music", year: 2026, date_label: "November 16, 2026", description: "New single and official video. The video, titled \"Julio Dreams (Fight Drinking Depression),\" arrived on the FATBOY SSE channel in November 2026.", link_url: "https://www.youtube.com/watch?v=no6b9HxpzoY", status: "published", verified: true, sort_order: 130 },
];

const ANNOUNCEMENTS = [
  {
    slug: "julio-dreams-out-now",
    title: "\"Julio Dreams\" is out now",
    excerpt: "The new single is on Apple Music, with the official \"Fight Drinking Depression\" video on the FATBOY SSE channel.",
    body: "Fatboy SSE closes 2026 with \"Julio Dreams.\" The single is listed on Apple Music with a November 16, 2026 release date, and the official video, \"Julio Dreams (Fight Drinking Depression),\" is on the FATBOY SSE YouTube channel. Listen on Apple Music and watch the video on the Videos page.",
    category: "release",
    image_url: "https://res.cloudinary.com/saintscloud/image/upload/fatboy-sse/hero/julio-dreams-hero.jpg",
    status: "published",
    published_at: "2026-12-19T12:00:00.000Z",
    pinned: true,
  },
  {
    slug: "fatboy-sse-hq-is-live",
    title: "Fatboy SSE HQ is live",
    excerpt: "The official digital headquarters is open: music, videos, social links, career record and booking inquiries in one place.",
    body: "Welcome to the official digital headquarters of Fatboy SSE. The music catalogue is drawn from Apple Music, the videos come from the official FATBOY SSE YouTube channel, and every press link goes to its original publisher. Booking inquiries now go through a single form. Submitting it starts a conversation; it does not confirm a date.",
    category: "site",
    image_url: "https://res.cloudinary.com/saintscloud/image/upload/fatboy-sse/hero/fly-away-hero.jpg",
    status: "published",
    published_at: "2026-12-19T12:00:00.000Z",
    pinned: false,
  },
];

const SETTINGS = {
  site: {
    name: "Fatboy SSE",
    tagline: "Rap. Comedy. Everything in between.",
    heroKicker: "Official digital headquarters",
    heroLine: "Rap. Comedy. Everything in between.",
    heroSlides: HERO_SLIDES,
    featuredReleaseSlug: "julio-dreams",
    featuredVideoSlug: "fly-away-official-video",
    featuredVideoId: "eE3tn7bWXX8",
    bookingNotificationEmail: "",
    bioShort:
      "Fatboy SSE is an Irvington, New Jersey-born rapper, comedian and entertainer. He built a following on Vine and Instagram with everyday-life comedy, then turned that audience into a recording career with projects including Boobie From The Block, TYRIQ and Good Hearts Never Die.",
    bioLong:
      "Tyriq Thomas Kimbrough — Fatboy SSE — came up in Irvington, New Jersey, making people laugh. He built a following on Vine and Instagram with skits, rants and everyday-life observations, and he brought that same voice into music. His 2018 project Boobie From The Block arrived via FatboyGang / EMPIRE with Lil Yachty, YFN Lucci, Lil Tjay and Jadakiss on the tracklist. He named his 2019 album TYRIQ after his own first name. The records keep coming, with Good Hearts Never Die in 2024, Me Myself & I in 2026, and Julio Dreams closing out 2026. On stage he does not pick one lane: a Fatboy SSE night can be a rap set, a comedy show, or both.",
    pressBio:
      "Fatboy SSE is a rapper, comedian and entertainer from Irvington, New Jersey. He first built a following with comedy on Vine and Instagram, then released a run of projects including Boobie From The Block (2018, FatboyGang / EMPIRE), TYRIQ (2019) and Good Hearts Never Die (2024). His singles include \"More than Friends,\" \"Fly Away\" and \"Julio Dreams.\" He has toured with Fetty Wap, and his work has been covered by XXL, HOT 97, SOB's and the Erie Reader.",
    pressBioStatus: "pending_owner_approval",
    bookingIntro:
      "Tell us what you are planning. Every inquiry is read by the team. Submitting this form starts a conversation — it does not confirm a date or a fee.",
    bookingResponseNote: "We aim to reply to serious inquiries within five business days.",
    socialLinks: SOCIAL_LINKS,
  },
  seo: {
    defaultTitle: "Fatboy SSE — Official Digital Headquarters",
    titleTemplate: "%s | Fatboy SSE",
    defaultDescription:
      "The official home of Fatboy SSE: music, videos, comedy, press, career timeline and booking for club shows, hosting, festivals, brand partnerships and media.",
    keywords: "Fatboy SSE, Tyriq Kimbrough, Irvington NJ rapper, FatboyGang, Big Biz, hip-hop, comedy, booking",
    ogImageUrl: "https://res.cloudinary.com/saintscloud/image/upload/fatboy-sse/hero/fly-away-hero.jpg",
    twitterHandle: "",
  },
  page_seo: {
    "/": {
      title: "Fatboy SSE — Official Digital Headquarters",
      description:
        "Music, videos, comedy, press and booking for Fatboy SSE, the Irvington, New Jersey rapper and entertainer. Press play.",
    },
    "/music": {
      title: "Music & Discography",
      description:
        "Every Fatboy SSE album, mixtape, single and featured appearance, with official Apple Music links and 30-second previews. Filter by kind or search the catalogue.",
    },
    "/videos": {
      title: "Videos, Freestyles & Comedy",
      description:
        "Watch official Fatboy SSE music videos, freestyles, performances, interviews and comedy shorts from the FATBOY SSE YouTube channel.",
    },
    "/social": {
      title: "The Wire — Social Hub",
      description:
        "Curated official posts and channel links for Fatboy SSE on YouTube, Instagram, TikTok and Facebook. No scraped feeds, no fake live widgets.",
    },
    "/events": {
      title: "Dates & Announcements",
      description:
        "Confirmed Fatboy SSE appearances and the latest announcements. No date is listed until the team publishes it.",
    },
    "/story": {
      title: "Story & Career Timeline",
      description:
        "From Irvington, New Jersey to Boobie From The Block, TYRIQ and Good Hearts Never Die: the verified Fatboy SSE career timeline and biography.",
    },
    "/press": {
      title: "Press Room & Verified Coverage",
      description:
        "Verified Fatboy SSE interviews, articles and press coverage from XXL, HOT 97, SOB's, the Erie Reader and more, plus bio downloads for media.",
    },
    "/booking": {
      title: "Booking & Business Inquiries",
      description:
        "Book Fatboy SSE for club shows, hosting, concerts, festivals, private events, brand partnerships, interviews and acting. Send a serious inquiry to the team.",
    },
  },
};

const NAVIGATION = [
  { label: "Music", href: "/music", location: "primary", position: 10, visible: true, is_external: false },
  { label: "Videos", href: "/videos", location: "primary", position: 20, visible: true, is_external: false },
  { label: "The Wire", href: "/social", location: "primary", position: 30, visible: true, is_external: false },
  { label: "Story", href: "/story", location: "primary", position: 40, visible: true, is_external: false },
  { label: "Press", href: "/press", location: "primary", position: 50, visible: true, is_external: false },
  { label: "Booking", href: "/booking", location: "primary", position: 60, visible: true, is_external: false },
  { label: "Dates & News", href: "/events", location: "footer", position: 10, visible: true, is_external: false },
  { label: "Instagram", href: "https://www.instagram.com/fatboy/", location: "footer", position: 20, visible: true, is_external: true },
  { label: "TikTok", href: "https://www.tiktok.com/@fatboy", location: "footer", position: 30, visible: true, is_external: true },
  { label: "YouTube", href: "https://www.youtube.com/@FATBOYSSE", location: "footer", position: 40, visible: true, is_external: true },
  { label: "Spotify", href: "https://open.spotify.com/artist/3z2IySIVkUy23tiLxLy4Wh", location: "footer", position: 50, visible: true, is_external: true },
  { label: "Apple Music", href: "https://music.apple.com/us/artist/fatboy-sse/1102463810", location: "footer", position: 60, visible: true, is_external: true },
];

const SOCIAL_POSTS = [];
for (const [id, slugTitle, category] of [
  ["no6b9HxpzoY", "Julio Dreams (Fight Drinking Depression)", "music_video"],
  ["XNPODndPqzQ", "On to Something ft OG HOMI", "collaboration"],
  ["rCPJVAbkJpk", "SHIT BE TOO SEASONED", "comedy"],
  ["zXs953h0IVA", "Buldak Chips Chopped Cheese", "comedy"],
]) {
  const v = YT_VIDEOS.find((x) => x[0] === id);
  if (!v) continue;
  SOCIAL_POSTS.push({
    platform: "youtube",
    caption: v[3],
    thumbnail_url: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
    post_url: `https://www.youtube.com/watch?v=${id}`,
    posted_at: null,
    status: "published",
    published_at: "2026-12-19T12:00:00.000Z",
    source_note: "Curated link to the official FATBOY SSE YouTube upload.",
    featured: id === "rCPJVAbkJpk" || id === "no6b9HxpzoY",
  });
}

const main = async () => {
  console.log("Fetching Apple Music catalogue...");
  const releases = await buildReleases();
  console.log("releases:", releases.length, "tracks:", releases.reduce((n, r) => n + r.tracks.length, 0));
  console.log("Fetching official YouTube catalogue...");
  const videos = await buildVideos();
  console.log("videos:", videos.length);
  const seed = {
    generated_at: new Date().toISOString(),
    sources: {
      music: "Apple Music / iTunes Search API, artist 1102463810",
      videos: "FATBOY SSE official YouTube channel UCbbOVlJshriCG7df6tIyouA",
      editorial: "Curated from cited press sources; see each item URL",
    },
    settings: SETTINGS,
    navigation: NAVIGATION,
    releases,
    videos,
    social_posts: SOCIAL_POSTS,
    announcements: ANNOUNCEMENTS,
    events: [],
    press_items: PRESS_ITEMS,
    portfolio_items: PORTFOLIO_ITEMS,
    photos: [],
  };
  await fs.mkdir(path.dirname(OUT), { recursive: true });
  await fs.writeFile(OUT, JSON.stringify(seed, null, 1));
  console.log("Wrote", OUT);
};

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
