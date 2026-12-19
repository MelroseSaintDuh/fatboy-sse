import { requirePermission } from "@/lib/auth";
import { query } from "@/lib/db";
import { can } from "@/lib/permissions";
import { getSeoSettings } from "@/lib/repository";
import { SeoForm } from "@/components/admin/SeoForm";
import type { PageSeo } from "@/lib/types";

export const dynamic = "force-dynamic";

const STATIC_PAGES: Array<{ path: string; label: string }> = [
  { path: "/", label: "Home" }, { path: "/music", label: "Music" }, { path: "/videos", label: "Videos" },
  { path: "/social", label: "The Wire" }, { path: "/events", label: "Dates & news" }, { path: "/story", label: "Story" },
  { path: "/press", label: "Press" }, { path: "/booking", label: "Booking" },
];

export default async function AdminSeoPage() {
  const user = await requirePermission("seo:read");
  const canWrite = can(user.role, "seo:write");
  const [seo, entries] = await Promise.all([
    getSeoSettings(),
    query<PageSeo>("select * from seo_entries order by path asc"),
  ]);
  const byPath = new Map(entries.rows.map((r) => [r.path, r]));
  const pages = STATIC_PAGES.map((p) => ({ ...p, entry: byPath.get(p.path) || null }));
  const extra = entries.rows.filter((r) => !STATIC_PAGES.some((p) => p.path === r.path)).map((r) => ({ path: r.path, label: r.path, entry: r }));

  return (
    <>
      <div className="admin-page-head">
        <div>
          <p className="admin-kicker"><span>HQ</span> / System / SEO</p>
          <h1 className="admin-title">Search &amp; sharing</h1>
          <p className="admin-sub">Titles, meta descriptions, social cards and indexing rules. Release and video pages build their own metadata from each record. Sitemap and robots.txt update automatically.</p>
        </div>
        <div className="admin-page-head__actions">
          <a href="/sitemap.xml" target="_blank" rel="noreferrer" className="admin-btn admin-btn--ghost">sitemap.xml ↗</a>
          <a href="/robots.txt" target="_blank" rel="noreferrer" className="admin-btn admin-btn--ghost">robots.txt ↗</a>
        </div>
      </div>
      <SeoForm seo={seo} pages={[...pages, ...extra]} canWrite={canWrite} />
    </>
  );
}
