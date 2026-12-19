import { requirePermission } from "@/lib/auth";
import { query } from "@/lib/db";
import { formatDateTime } from "@/lib/format";
import type { ActivityLog } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function AdminActivityPage() {
  await requirePermission("activity:read");
  const logs = (await query<ActivityLog>("select * from activity_logs order by created_at desc limit 150")).rows;

  return (
    <>
      <div className="admin-page-head">
        <div>
          <p className="admin-kicker"><span>HQ</span> / System / Activity</p>
          <h1 className="admin-title">Activity log</h1>
          <p className="admin-sub">Every sign-in, content change, upload, booking update and settings change is recorded here with the account that made it. Latest 150 entries.</p>
        </div>
      </div>

      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead><tr><th scope="col">When</th><th scope="col">Who</th><th scope="col">Action</th><th scope="col">Record</th><th scope="col">Summary</th></tr></thead>
          <tbody>
            {logs.length === 0 ? (
              <tr><td colSpan={5} className="admin-table__empty">No activity recorded yet.</td></tr>
            ) : logs.map((l) => (
              <tr key={l.id}>
                <td style={{ whiteSpace: "nowrap" }}>{formatDateTime(l.created_at)}</td>
                <td>{l.actor_email || "system"}</td>
                <td><span className="admin-badge admin-badge--no">{l.action}</span></td>
                <td>{l.entity_type}{l.entity_id ? <span style={{ color: "#5a696f" }}> · {l.entity_id.slice(0, 8)}</span> : null}</td>
                <td className="admin-table__cell--wide">{l.summary}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
