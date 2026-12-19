import { requirePermission } from "@/lib/auth";
import { query } from "@/lib/db";
import { can } from "@/lib/permissions";
import { getIntegrationStatus } from "@/lib/repository";
import { formatBytes, formatDate } from "@/lib/format";
import { AddMediaUrlForm, MediaUploadForm, MediaDeleteButton } from "@/components/admin/MediaForms";
import type { MediaAsset } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function AdminMediaPage({ searchParams }: { searchParams: Promise<{ notice?: string; deleted?: string }> }) {
  const user = await requirePermission("media:read");
  const canWrite = can(user.role, "media:write");
  const sp = await searchParams;
  const assets = (await query<MediaAsset>("select * from media_assets order by created_at desc limit 200")).rows;
  const integrations = getIntegrationStatus();

  return (
    <>
      <div className="admin-page-head">
        <div>
          <p className="admin-kicker"><span>HQ</span> / System / Media library</p>
          <h1 className="admin-title">Media library</h1>
          <p className="admin-sub">Images used across the site. Uploads are validated by file signature, limited to 3 MB, and stored as JPG, PNG, WebP or GIF.</p>
        </div>
      </div>

      {sp.deleted ? <div className="admin-alert admin-alert--success" role="status">Asset removed from the library.</div> : null}
      {sp.notice ? <div className="admin-alert admin-alert--info" role="status">{sp.notice}</div> : null}
      {!canWrite ? <div className="admin-alert admin-alert--info">Your role can view the library but cannot upload or remove images.</div> : null}

      <div className="admin-alert admin-alert--info">
        {integrations.cloudinary
          ? "Cloudinary is active: new uploads go to your Cloudinary account and the CDN URL is stored in the library."
          : "Cloudinary server credentials are not set, so new uploads are stored in the site database (Postgres, max 3 MB) and served from /api/media/[id]. Add CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET to switch uploads to Cloudinary."}
      </div>

      {canWrite ? (
        <div className="media-forms">
          <MediaUploadForm />
          <AddMediaUrlForm />
        </div>
      ) : null}

      {assets.length === 0 ? (
        <div className="admin-panel"><div className="admin-panel__body" style={{ fontSize: 14, color: "#4a585d" }}>No media yet. Upload an image or add a URL above; it will appear here and can be used in any image field.</div></div>
      ) : (
        <div className="media-grid">
          {assets.map((a) => (
            <article className="media-card" key={a.id}>
              <div className="media-card__img"><img src={a.url} alt={a.alt || ""} loading="lazy" /></div>
              <div className="media-card__body">
                <p className="media-card__name">{a.original_name || "Image asset"}</p>
                <p className="media-card__meta">
                  {a.source}{a.format ? ` · ${a.format.toUpperCase()}` : ""}{a.width && a.height ? ` · ${a.width}×${a.height}` : ""}{a.bytes ? ` · ${formatBytes(a.bytes)}` : ""}<br />
                  {formatDate(a.created_at)}{a.folder ? ` · ${a.folder}` : ""}
                </p>
                {a.alt ? <p className="field__help">Alt: {a.alt}</p> : <p className="field__help" style={{ color: "#a3260f" }}>No alt text set.</p>}
                <div className="media-card__actions">
                  <a href={a.url} target="_blank" rel="noreferrer" className="admin-btn admin-btn--sm admin-btn--ghost">Open ↗</a>
                  {canWrite ? <MediaDeleteButton id={a.id} label={a.original_name || "this asset"} /> : null}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </>
  );
}
