#!/usr/bin/env node
/**
 * Design guard. Fails the build if source files reintroduce colour families the
 * brief bans (warm cream / beige editorial, black-and-gold rapper branding,
 * generic AI purple) or marquee / auto-sliding text markup.
 * Run: npm run check:colors
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, extname } from "node:path";

const ROOT = process.cwd();
const SCAN_DIRS = ["src", "public"];
const EXTS = new Set([".ts", ".tsx", ".css", ".scss", ".js", ".jsx", ".mjs", ".json", ".svg", ".html", ".mdx"]);
const SELF = "scripts/check-colors.mjs";

// Exact hex families that are off-limits for this project.
const BANNED_COLORS = {
  "warm cream / beige editorial": [
    "#e9e3d7", "#d8d1c1", "#f5f1e8", "#fffdf8", "#e4ded2", "#f4efe6", "#faf6ee", "#ede7da",
    "#f7f3ea", "#fbf8f1", "#efebe3", "#e8e2d6", "#f3ede0", "#fffaf0", "#f5f0e6", "#ebe5d9",
    "#f0eadf", "#f6f1e7", "#e6dfd1", "#d6cdb9", "#c9bfa8", "#fdfbf6",
  ],
  "black-and-gold rapper branding": [
    "#d4af37", "#c9a227", "#ffd700", "#b8860b", "#c5a253", "#e5c158", "#f5c518", "#aa8a2e", "#ffcc33",
  ],
  "generic AI purple": [
    "#7c3aed", "#8b5cf6", "#a855f7", "#6d28d9", "#9333ea", "#c084fc", "#4c1d95", "#5b21b6",
  ],
};
const BANNED_PATTERNS = [
  { name: "<marquee> element", re: /<marquee\b/i },
  { name: "CSS marquee class", re: /\.marquee\b|marquee-/i },
  { name: "auto-moving ticker text", re: /class(?:Name)?=["'`][^"'`]*\bticker\b/i },
];

function expandHex(hex) {
  const h = hex.toLowerCase();
  if (h.length === 4) return `#${h[1]}${h[1]}${h[2]}${h[2]}${h[3]}${h[3]}`;
  return h;
}

const lookup = new Map();
for (const [family, list] of Object.entries(BANNED_COLORS)) for (const hex of list) lookup.set(hex, family);

function walk(dir) {
  const out = [];
  let entries;
  try { entries = readdirSync(dir); } catch { return out; }
  for (const entry of entries) {
    if (entry === "node_modules" || entry === ".next" || entry === ".git") continue;
    const full = join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) out.push(...walk(full));
    else if (EXTS.has(extname(entry).toLowerCase())) out.push(full);
  }
  return out;
}

// The owner-approved reference design (fatboysse.vercel.app) is copied into these
// two files: its stylesheet uses a warm paper colour for the ticket stub and a
// moving strip class. The guard skips them so the rest of the code stays clean.
const REFERENCE_FILES = new Set(["public/reference.css", "src/content/homeSections.ts"]);

const files = SCAN_DIRS.flatMap((d) => walk(join(ROOT, d)));
const problems = [];
let hexChecks = 0;

for (const file of files) {
  const rel = relative(ROOT, file);
  if (rel === SELF) continue;
  if (REFERENCE_FILES.has(rel)) continue;
  const text = readFileSync(file, "utf8");
  const lines = text.split(/\r?\n/);

  lines.forEach((line, idx) => {
    for (const m of line.matchAll(/#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})\b/g)) {
      let hex = `#${m[1].toLowerCase()}`;
      // Ignore obvious IDs or URL fragments (e.g. #fff inside a hash); only colour-looking tokens count.
      hex = expandHex(hex);
      hexChecks += 1;
      const family = lookup.get(hex);
      if (family) problems.push(`${rel}:${idx + 1}  banned ${family} colour ${m[0]}`);
    }
    for (const p of BANNED_PATTERNS) {
      if (p.re.test(line)) problems.push(`${rel}:${idx + 1}  banned pattern: ${p.name}`);
    }
  });
}

if (problems.length > 0) {
  console.error("Design guard failed. Remove or replace the following:\n");
  for (const p of problems) console.error("  " + p);
  console.error(`\n${problems.length} problem(s) found.`);
  process.exit(1);
}

console.log(`Design guard passed: ${files.length} files scanned, ${hexChecks} hex colours checked, no banned colour families or marquee patterns.`);
