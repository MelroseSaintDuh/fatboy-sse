// Seeds Fatboy SSE HQ from src/content/seed-data.json. Usage: npm run db:seed
// Creates the bootstrap owner from ADMIN_BOOTSTRAP_EMAIL / ADMIN_BOOTSTRAP_PASSWORD.
import fs from "node:fs/promises";
import path from "node:path";
import pg from "pg";
import bcrypt from "bcryptjs";

const seed = JSON.parse(await fs.readFile(path.resolve("src/content/seed-data.json"), "utf8"));
if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL is not set.");
  process.exit(1);
}
const connectionString = process.env.DATABASE_URL.replace(/([?&])sslmode=require\b/, "").replace(/\?$/, "");
const pool = new pg.Pool({
  connectionString,
  ssl: connectionString.includes("supabase") ? { rejectUnauthorized: false } : undefined,
  connectionTimeoutMillis: 15000,
  max: 2,
});
const q = (text, params) => pool.query(text, params);
const one = async (sql, params) => (await q(sql, params)).rows[0];

const toJson = (v) => JSON.stringify(v ?? null);
const arr = (v) => (Array.isArray(v) ? v : []);

async function upsertRelease(r) {
  const row = await one(
    `insert into releases (slug,title,kind,release_date,artwork_url,artwork_alt,description,credits,label,featured_artists,streaming_links,embed_url,source_name,source_url,apple_collection_id,copyright,status,featured,sort_order,published_at)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,'published',$17,$18, now())
     on conflict (slug) do update set
       title=excluded.title, kind=excluded.kind, release_date=excluded.release_date,
       artwork_url=coalesce(releases.artwork_url, excluded.artwork_url), artwork_alt=coalesce(releases.artwork_alt, excluded.artwork_alt),
       description=coalesce(releases.description, excluded.description), label=coalesce(releases.label, excluded.label),
       featured_artists=excluded.featured_artists, streaming_links=excluded.streaming_links, embed_url=coalesce(releases.embed_url, excluded.embed_url),
       source_name=coalesce(releases.source_name, excluded.source_name), source_url=coalesce(releases.source_url, excluded.source_url),
       apple_collection_id=coalesce(releases.apple_collection_id, excluded.apple_collection_id), copyright=coalesce(releases.copyright, excluded.copyright),
       featured=excluded.featured, sort_order=excluded.sort_order, updated_at=now()
     returning id, (xmax = 0) as inserted`,
    [
      r.slug, r.title, r.kind, r.release_date, r.artwork_url, r.artwork_alt, r.description, r.credits, r.label,
      arr(r.featured_artists), toJson(r.streaming_links || {}), r.embed_url, r.source_name, r.source_url,
      r.apple_collection_id, r.copyright, !!r.featured, r.sort_order ?? 0,
    ]
  );
  // Tracks: replace only when this release was newly inserted or still has no CMS edits.
  const existing = await one("select count(*)::int as c from tracks where release_id=$1", [row.id]);
  if (row.inserted || existing.c === 0) {
    await q("delete from tracks where release_id=$1", [row.id]);
    let pos = 1;
    for (const t of arr(r.tracks)) {
      await q(
        `insert into tracks (release_id,position,title,duration_ms,preview_url,apple_track_id,featured_artists)
         values ($1,$2,$3,$4,$5,$6,$7)`,
        [row.id, t.position ?? pos, t.title, t.duration_ms ?? null, t.preview_url ?? null, t.apple_track_id ?? null, arr(t.featured_artists)]
      );
      pos++;
    }
  }
}

async function main() {
  console.log("Seeding settings, navigation and SEO...");
  for (const [key, value] of Object.entries(seed.settings)) {
    await q(
      `insert into site_settings(key,value) values ($1,$2)
       on conflict (key) do update set value = case when site_settings.value = '{}'::jsonb or $3 then excluded.value else site_settings.value end, updated_at = now()`,
      [key, toJson(value), key === "site" || key === "seo"]
    );
  }
  for (const [pathKey, value] of Object.entries(seed.settings.page_seo || {})) {
    await q(
      `insert into seo_entries(path,title,description,og_image_url,keywords,noindex) values ($1,$2,$3,$4,$5,false)
       on conflict (path) do update set title = coalesce(seo_entries.title, excluded.title), description = coalesce(seo_entries.description, excluded.description)`,
      [pathKey, value.title, value.description, seed.settings.seo?.ogImageUrl || null, seed.settings.seo?.keywords || null]
    );
  }
  const navCount = await one("select count(*)::int as c from navigation_items");
  if (navCount.c === 0) {
    for (const n of seed.navigation) {
      await q(
        "insert into navigation_items(label,href,location,position,visible,is_external) values ($1,$2,$3,$4,$5,$6)",
        [n.label, n.href, n.location, n.position, n.visible !== false, !!n.is_external]
      );
    }
  }

  console.log("Seeding music...");
  for (const r of seed.releases) await upsertRelease(r);

  console.log("Seeding videos...");
  for (const v of seed.videos) {
    await q(
      `insert into videos (slug,youtube_id,title,description,category,collection,thumbnail_url,published_at,duration,source_name,source_url,status,featured,sort_order)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,'published',$12,$13)
       on conflict (slug) do update set
         youtube_id=excluded.youtube_id, thumbnail_url=coalesce(videos.thumbnail_url, excluded.thumbnail_url),
         source_name=coalesce(videos.source_name, excluded.source_name), source_url=coalesce(videos.source_url, excluded.source_url),
         category=excluded.category, collection=excluded.collection, featured=excluded.featured, sort_order=excluded.sort_order,
         description=coalesce(videos.description, excluded.description), updated_at=now()
       returning id, (xmax = 0) as inserted`,
      [v.slug, v.youtube_id, v.title, v.description, v.category, v.collection, v.thumbnail_url, v.published_at, v.duration, v.source_name, v.source_url, !!v.featured, v.sort_order ?? 0]
    );
  }

  const insertIfEmpty = async (table, items, insertFn) => {
    const c = await one(`select count(*)::int as c from ${table}`);
    if (c.c > 0) { console.log(`${table}: already has rows, keeping CMS data.`); return; }
    for (const item of items) await insertFn(item);
  };

  await insertIfEmpty("social_posts", seed.social_posts, async (p) =>
    q(
      `insert into social_posts(platform,caption,thumbnail_url,post_url,posted_at,source_note,status,featured,published_at)
       values ($1,$2,$3,$4,$5,$6,'published',$7, now())`,
      [p.platform, p.caption, p.thumbnail_url, p.post_url, p.posted_at, p.source_note, !!p.featured]
    )
  );

  for (const a of seed.announcements) {
    await q(
      `insert into announcements(slug,title,excerpt,body,category,image_url,status,pinned,published_at)
       values ($1,$2,$3,$4,$5,$6,'published',$7,$8)
       on conflict (slug) do update set
         title=excluded.title, excerpt=excluded.excerpt, body=excluded.body, image_url=coalesce(announcements.image_url, excluded.image_url), pinned=excluded.pinned, updated_at=now()`,
      [a.slug, a.title, a.excerpt, a.body, a.category, a.image_url, !!a.pinned, a.published_at]
    );
  }

  await insertIfEmpty("press_items", seed.press_items, async (p) =>
    q(
      `insert into press_items(title,outlet,kind,url,published_at,excerpt,image_url,status,verified,featured,sort_order)
       values ($1,$2,$3,$4,$5,$6,$7,'published',$8,$9,$10)`,
      [p.title, p.outlet, p.kind, p.url, p.published_at, p.excerpt, p.image_url, p.verified !== false, !!p.featured, p.sort_order ?? 0]
    )
  );

  await insertIfEmpty("portfolio_items", seed.portfolio_items, async (p) =>
    q(
      `insert into portfolio_items(title,category,year,date_label,description,image_url,link_url,status,verified,sort_order)
       values ($1,$2,$3,$4,$5,$6,$7,'published',$8,$9)`,
      [p.title, p.category, p.year, p.date_label, p.description, p.image_url, p.link_url, p.verified !== false, p.sort_order ?? 0]
    )
  );

  console.log("Seeding first owner account...");
  const email = (process.env.ADMIN_BOOTSTRAP_EMAIL || "").trim().toLowerCase();
  const password = process.env.ADMIN_BOOTSTRAP_PASSWORD || "";
  if (!email || password.length < 12) {
    console.warn("ADMIN_BOOTSTRAP_EMAIL / ADMIN_BOOTSTRAP_PASSWORD missing or too short; no owner created.");
  } else {
    const existing = await one("select id from admin_users where email=$1", [email]);
    if (!existing) {
      const any = await one("select count(*)::int as c from admin_users");
      if (any.c === 0) {
        const hash = await bcrypt.hash(password, 12);
        await q("insert into admin_users(email,name,password_hash,role) values ($1,$2,$3,'owner')", [
          email, process.env.ADMIN_BOOTSTRAP_NAME || "Owner", hash,
        ]);
        console.log(`Owner created: ${email}`);
      } else {
        console.log("Admin users already exist; bootstrap owner not created.");
      }
    } else console.log("Bootstrap owner already exists.");
  }

  // Verified legacy admin accounts (role accounts needed by the owner) can be added
  // later from Admin → Users. No shared default passwords are seeded.
  console.log("Seed complete.");
}

main().catch((e) => { console.error(e); process.exitCode = 1; }).finally(() => pool.end());
