import Link from "next/link";
import { notFound } from "next/navigation";
import { requirePermission } from "@/lib/auth";
import { query } from "@/lib/db";
import { can } from "@/lib/permissions";
import { RESOURCES } from "@/lib/admin-resources";
import { formatDate, formatDateTime } from "@/lib/format";
import { syncYoutubeAction } from "@/app/admin/actions";

export const dynamic = "force-dynamic";

type Row = Record<string, unknown>;

function isImageSrc(value: string): boolean {
  return value.startsWith("https://") || value.startsWith("http://") || value.startsWith("/");
}

export default async function ResourceListPage({
  params,
  searchParams,
}: {
  params: Promise<{ resource: string }>;
  searchParams: Promise<{ notice?: string; saved?: string; deleted?: string; error?: string }>;
}) {
  const { resource: key } = await params;
  const resource = RESOURCES[key];
  if (!resource) notFound();
  const user = await requirePermission(resource.readPermission);
  const sp = await searchParams;
  const canWrite = can(user.role, resource.writePermission);
  const result = await query<Row>(resource.listSql);
  const rows = result.rows;

  return (
    <>
      <div className="admin-page-head">
        <div>
          <p className="admin-kicker"><span>HQ</span> / {resource.label}</p>
          <h1 className="admin-title">{resource.label}</h1>
          <p className="admin-sub">{resource.description}</p>
        </div>
        <div className="admin-page-head__actions">
          {resource.key === "videos" && canWrite ? (
            <form action={syncYoutubeAction}>
              <button type="submit" className="admin-btn admin-btn--ghost">Import from YouTube</button>
            </form>
          ) : null}
          {canWrite ? <Link href={`/admin/${resource.key}/new`} className="admin-btn admin-btn--primary">+ New {resource.singular.toLowerCase()}</Link> : null}
        </div>
      </div>

      {sp.notice ? <div className="admin-alert admin-alert--info" role="status">{sp.notice}</div> : null}
      {sp.saved ? <div className="admin-alert admin-alert--success" role="status">Changes saved and live on the public site.</div> : null}
      {sp.deleted ? <div className="admin-alert admin-alert--success" role="status">Record deleted.</div> : null}
      {sp.error ? <div className="admin-alert admin-alert--error" role="alert">{sp.error}</div> : null}
      {!canWrite ? <div className="admin-alert admin-alert--info">Your role can view {resource.label.toLowerCase()} but cannot change them.</div> : null}

      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              {resource.columns.map((col, i) => <th key={`${col.key}-${i}`} scope="col">{col.label || "Image"}</th>)}
              {canWrite ? <th scope="col"><span className="sr-only">Actions</span></th> : null}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={resource.columns.length + (canWrite ? 1 : 0)} className="admin-table__empty">
                  Nothing here yet.{canWrite ? <> Use <strong>+ New {resource.singular.toLowerCase()}</strong> to add the first record.</> : null}
                </td>
              </tr>
            ) : rows.map((row) => {
              const id = String(row.id);
              const title = String(row[resource.titleField] ?? "Untitled").slice(0, 140);
              const editHref = `/admin/${resource.key}/${id}`;
              const wide = resource.columns.length <= 4;
              return (
                <tr key={id}>
                  {resource.columns.map((col, i) => {
                    const value = row[col.key];
                    if (col.type === "image") {
                      const src = typeof value === "string" ? value : "";
                      return <td key={`${col.key}-${i}`}>{src && isImageSrc(src) ? <img className="admin-thumb" src={src} alt="" loading="lazy" /> : <span className="admin-thumb" aria-hidden="true" />}</td>;
                    }
                    if (col.type === "bool") {
                      return <td key={`${col.key}-${i}`}><span className={`admin-badge admin-badge--${value ? "yes" : "no"}`}>{value ? "Yes" : "No"}</span></td>;
                    }
                    if (col.type === "status") {
                      const s = String(value ?? "draft");
                      return <td key={`${col.key}-${i}`}><span className={`admin-badge admin-badge--${s}`}>{s}</span></td>;
                    }
                    if (col.type === "date") {
                      return <td key={`${col.key}-${i}`} style={{ whiteSpace: "nowrap" }}>{value ? formatDate(String(value)) || "—" : "—"}</td>;
                    }
                    if (col.type === "datetime") {
                      return <td key={`${col.key}-${i}`} style={{ whiteSpace: "nowrap" }}>{value ? formatDateTime(String(value)) || "—" : "—"}</td>;
                    }
                    const text = value === null || value === undefined || value === "" ? "—" : String(value);
                    const isTitle = col.key === resource.titleField;
                    const content = isTitle && canWrite ? <Link href={editHref} className="admin-link">{title}</Link> : <span title={text.length > 60 ? text : undefined}>{text.length > 80 ? `${text.slice(0, 80)}…` : text}</span>;
                    return <td key={`${col.key}-${i}`} className={wide ? "admin-table__cell--wide" : "admin-table__cell--clip"}>{content}</td>;
                  })}
                  {canWrite ? (
                    <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                      <Link href={editHref} className="admin-btn admin-btn--sm admin-btn--ghost">Edit</Link>
                    </td>
                  ) : null}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="admin-kicker" style={{ marginTop: 12 }}>{rows.length} record{rows.length === 1 ? "" : "s"} · ordered by {resource.orderBy}</p>
    </>
  );
}
