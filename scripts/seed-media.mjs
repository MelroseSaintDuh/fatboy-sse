#!/usr/bin/env node
/**
 * Adds the four official YouTube stills (already uploaded to Cloudinary) to the
 * media library so admins can reuse them. Safe to run more than once.
 * Run: node --env-file-if-exists=.env.local scripts/seed-media.mjs
 */
import pg from "pg";

const raw = process.env.DATABASE_URL;
if (!raw) {
  console.error("DATABASE_URL is not configured.");
  process.exit(1);
}
const connectionString = raw.replace(/([?&])sslmode=require\b/, "").replace(/\?$/, "");
const client = new pg.Client({ connectionString, ssl: connectionString.includes("supabase") ? { rejectUnauthorized: false } : undefined });
await client.connect();

const heroes = [
  ["fatboy-sse/hero/fly-away-hero.jpg", "https://res.cloudinary.com/saintscloud/image/upload/fatboy-sse/hero/fly-away-hero.jpg", "Official still from the Fatboy SSE “Fly Away” music video", "Official YouTube still · Fly Away"],
  ["fatboy-sse/hero/more-than-friends-hero.jpg", "https://res.cloudinary.com/saintscloud/image/upload/fatboy-sse/hero/more-than-friends-hero.jpg", "Official still from the Fatboy SSE “More than Friends” music video", "Official YouTube still · More than Friends"],
  ["fatboy-sse/hero/ouuweee-crew.jpg", "https://res.cloudinary.com/saintscloud/image/upload/fatboy-sse/hero/ouuweee-crew.jpg", "Fatboy SSE with his crew in the official OUUWEEE video", "Official YouTube still · OUUWEEE"],
  ["fatboy-sse/hero/julio-dreams-hero.jpg", "https://res.cloudinary.com/saintscloud/image/upload/fatboy-sse/hero/julio-dreams-hero.jpg", "Official still from the Fatboy SSE “Julio Dreams” video", "Official YouTube still · Julio Dreams"],
];

for (const [publicId, url, alt, name] of heroes) {
  const existing = await client.query("select id from media_assets where public_id = $1", [publicId]);
  if (existing.rowCount === 0) {
    await client.query(
      `insert into media_assets(public_id,url,resource_type,format,width,height,alt,folder,source,original_name)
       values ($1,$2,'image','jpg',1280,720,$3,'fatboy-sse/hero','cloudinary',$4)`,
      [publicId, url, alt, name]
    );
  }
}

const media = await client.query("select count(*)::int as n from media_assets");
console.log(`Media library now has ${media.rows[0].n} asset(s).`);
await client.end();
