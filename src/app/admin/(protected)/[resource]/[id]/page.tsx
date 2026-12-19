import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requirePermission } from "@/lib/auth";
import { one, query } from "@/lib/db";
import { can } from "@/lib/permissions";
import { RESOURCES } from "@/lib/admin-resources";
import { formValuesFromObject } from "@/lib/resource-validation";
import { ResourceForm } from "@/components/admin/ResourceForm";
import { DeleteButton } from "@/components/admin/DeleteButton";

export const dynamic = "force-dynamic";

type Row = Record<string, unknown>;

const NEW_DEFAULTS: Record<string, Record<string, unknown>> = {
  releases: { kind: "single", status: "draft", streaming_links: {}, featured_artists: [], sort_order: 0 },
  videos: { category: "music_video", collection: "Music videos", status: "draft", sort_order: 100 },
  social: { platform: "youtube", status: "draft", published_at: null },
  announcements: { category: "news", status: "draft", pinned: false },
  events: { event_type: "performance", event_status: "announced", status: "draft" },
  press: { kind: "article", status: "draft", verified: true },
  portfolio: { category: "music", status: "draft", verified: true, sort_order: 50 },
  photos: { category: "official", status: "draft", sort_order: 50 },
  tracks: { position: 1 },
};

export default async function ResourceEditPage({
  params,
  searchParams,
}: {
  params: Promise<{ resource: string; id: string }>;
  searchParams: Promise<{ saved?: string }>;
}) {
  const { resource: key, id } = await params;
  const resource = RESOURCES[key];
  if (!resource) notFound();
  const user = await requirePermission(resource.readPermission);
  const canWrite = can(user.role, resource.writePermission);
  if (!canWrite) redirect(`/admin/${resource.key}?notice=Your+role+is+read-only+for+this+module.`);
  const sp = await searchParams;
  const isNew = id === "new";

  let row: Row | null = null;
  if (!isNew) {
    if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
    row = await one<Row>(`select * from ${resource.table} where id = $1`, [id]);
    if (!row) notFound();
  }

  const initial = isNew
    ? formValuesFromObject(resource, NEW_DEFAULTS[resource.key] || { status: "draft" })
    : formValuesFromObject(resource, row || {});

  const releaseOptions = resource.key === "tracks"
    ? (await query<{ id: string; title: string }>("select id, title from releases order by release_date desc nulls last, title asc")).rows.map((r) => ({ value: r.id, label: r.title }))
    : undefined;

  const title = isNew ? `New ${resource.singular.toLowerCase()}` : String(row?.[resource.titleField] ?? resource.singular);
  const publishedSlug = row && resource.slugFrom && row.slug && row.status === "published" ? String(row.slug) : null;
  const viewUrl = publishedSlug && resource.publicPath ? `/${resource.publicPath}/${publishedSlug}` : null;

  return (
    <>
      <p className="admin-crumbs">
        <Link href="/admin">HQ</Link> / <Link href={`/admin/${resource.key}`}>{resource.label}</Link> / <span>{isNew ? "New" : "Edit"}</span>
      </p>
      <div className="admin-page-head">
        <div>
          <p className="admin-kicker"><span>HQ</span> / {resource.label} / {isNew ? "Create" : "Edit"}</p>
          <h1 className="admin-title">{title}</h1>
          <p className="admin-sub">
            {resource.key === "tracks"
              ? "Attach this track to a release. Only official preview URLs appear in the site player."
              : isNew
                ? `Fill the fields and create the ${resource.singular.toLowerCase()}. It stays off the public site until the publish status allows it.`
                : "Changes go live as soon as the publish status and date allow it."}
          </p>
        </div>
        <div className="admin-page-head__actions">
          {!isNew ? <DeleteButton resourceKey={resource.key} id={id} label={title} /> : null}
        </div>
      </div>

      {sp.saved ? <div className="admin-alert admin-alert--success" role="status">Created. You can keep editing below.</div> : null}
      {resource.key === "tracks" && releaseOptions && releaseOptions.length === 0 ? (
        <div className="admin-alert admin-alert--error" role="alert">Create a release first, then add tracks to it. <Link href="/admin/releases/new">New release →</Link></div>
      ) : null}

      <ResourceForm
        resourceKey={resource.key}
        id={isNew ? null : id}
        fields={resource.fields}
        initial={initial}
        releaseOptions={releaseOptions}
        viewUrl={viewUrl}
        cancelHref={`/admin/${resource.key}`}
      />

      {resource.key === "releases" && !isNew ? (
        <div className="admin-alert admin-alert--info" style={{ marginTop: 18 }}>
          Manage the tracklist for this release in <Link href="/admin/tracks">Tracks</Link>. Public streaming buttons only use links stored on this release.
        </div>
      ) : null}
    </>
  );
}
