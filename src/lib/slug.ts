export function slugify(input: string): string {
  return input
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/['’`]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 90);
}

export function cleanSocialCaption(input: string): string {
  return input.replace(/\s+/g, " ").trim();
}

export function makeReference(now = new Date()): string {
  const y = now.getUTCFullYear();
  const rand = Math.random().toString(36).slice(2, 7).toUpperCase();
  return `FBS-${y}-${rand}`;
}
