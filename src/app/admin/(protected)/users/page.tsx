import { requirePermission } from "@/lib/auth";
import { getAllUsers } from "@/lib/auth";
import { can, ROLE_LABEL } from "@/lib/permissions";
import { formatDateTime } from "@/lib/format";
import { updateUserAction } from "@/app/admin/actions";
import { CreateUserForm } from "@/components/admin/UserForms";
import type { Role } from "@/lib/types";

export const dynamic = "force-dynamic";

const ROLES: Role[] = ["owner", "admin", "editor", "booker", "viewer"];

const ROLE_NOTES: Record<Role, string> = {
  owner: "Full control, including users, roles and settings.",
  admin: "All content, bookings, settings and SEO. Cannot create or edit owner accounts.",
  editor: "Content modules, media and SEO read; can read bookings but not change them.",
  booker: "Booking pipeline only, plus dashboard, media read and activity read.",
  viewer: "Read-only across every module. No edits, uploads or deletes.",
};

export default async function AdminUsersPage({ searchParams }: { searchParams: Promise<{ notice?: string }> }) {
  const actor = await requirePermission("users:read");
  const canWrite = can(actor.role, "users:write");
  const sp = await searchParams;
  const users = await getAllUsers();

  return (
    <>
      <div className="admin-page-head">
        <div>
          <p className="admin-kicker"><span>HQ</span> / System / Users &amp; roles</p>
          <h1 className="admin-title">Users &amp; roles</h1>
          <p className="admin-sub">Only people with an account here can reach the admin. Every sign-in and change is recorded in the activity log.</p>
        </div>
      </div>

      {sp.notice ? <div className="admin-alert admin-alert--info" role="status">{sp.notice}</div> : null}
      {!canWrite ? <div className="admin-alert admin-alert--info">Only the owner can create accounts or change roles and passwords. You can review the team below.</div> : null}

      <section className="admin-panel">
        <div className="admin-panel__head"><h2>Role reference</h2></div>
        <ul className="admin-checks">
          {ROLES.map((r) => <li key={r}><span><strong>{ROLE_LABEL[r]}</strong><small>{ROLE_NOTES[r]}</small></span></li>)}
        </ul>
      </section>

      {canWrite ? (
        <section className="admin-panel">
          <div className="admin-panel__head"><h2>Create an account</h2></div>
          <div className="admin-panel__body"><CreateUserForm /></div>
        </section>
      ) : null}

      <section>
        <h2 className="admin-kicker" style={{ marginBottom: 10 }}>Team accounts · {users.length}</h2>
        {users.map((u) => {
          const isSelf = u.id === actor.id;
          return (
            <article className="user-card" key={u.id}>
              <div className="user-card__head">
                <div>
                  <h3 className="user-card__name">{u.name} {isSelf ? <span className="admin-badge admin-badge--pending">You</span> : null} {!u.is_active ? <span className="admin-badge admin-badge--declined">Deactivated</span> : null}</h3>
                  <div className="user-card__email">{u.email}</div>
                </div>
                <div className="admin-kicker" style={{ margin: 0 }}>
                  {ROLE_LABEL[u.role]} · joined {formatDateTime(u.created_at)} · last sign-in {u.last_login_at ? formatDateTime(u.last_login_at) : "never"}
                </div>
              </div>
              {canWrite ? (
                <form action={updateUserAction} className="user-card__form" aria-label={`Edit ${u.email}`}>
                  <input type="hidden" name="id" value={u.id} />
                  <div className="field">
                    <label htmlFor={`role-${u.id}`}>Role</label>
                    <select id={`role-${u.id}`} name="role" defaultValue={u.role}>
                      {ROLES.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
                    </select>
                  </div>
                  <div className="field field--check">
                    <input id={`active-${u.id}`} name="is_active" type="checkbox" defaultChecked={u.is_active} />
                    <label htmlFor={`active-${u.id}`}>Account active</label>
                  </div>
                  <div className="field">
                    <label htmlFor={`pw-${u.id}`}>Set new password (optional)</label>
                    <input id={`pw-${u.id}`} name="new_password" type="password" minLength={12} maxLength={200} autoComplete="new-password" placeholder="Leave blank to keep the current password" />
                  </div>
                  <button type="submit" className="admin-btn admin-btn--primary">Save account</button>
                </form>
              ) : null}
            </article>
          );
        })}
      </section>
    </>
  );
}
