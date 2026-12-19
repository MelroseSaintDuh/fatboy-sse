"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ADMIN_NAV } from "@/lib/admin-resources";
import { ROLE_LABEL, can } from "@/lib/permissions";
import type { Role } from "@/lib/types";
import { logoutAction } from "@/app/admin/actions";
import { AdminLiveBridge } from "@/components/admin/AdminLiveBridge";

export function AdminShell({ user, children }: { user: { name: string; email: string; role: Role }; children: React.ReactNode }) {
  const pathname = usePathname();
  const groups = ADMIN_NAV.map((g) => ({ ...g, items: g.items.filter((i) => can(user.role, i.permission)) })).filter((g) => g.items.length > 0);

  return (
    <div className="admin-shell">
      <aside className="admin-side" aria-label="Admin sections">
        <Link href="/admin" className="admin-side__brand">
          <strong>Fatboy SSE</strong>
          <span>HQ</span>
        </Link>
        <div className="admin-side__tag">Control room · v1.0</div>
        <nav className="admin-nav" aria-label="Admin modules">
          {groups.map((group) => (
            <div className="admin-nav__group" key={group.group}>
              <div className="admin-nav__group-label">{group.group}</div>
              {group.items.map((item) => {
                const active = item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`);
                return (
                  <Link key={item.href} href={item.href} className={active ? "is-active" : undefined} aria-current={active ? "page" : undefined}>
                    {item.label}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>
        <div className="admin-side__foot">
          <Link href="/" className="admin-link" style={{ color: "var(--lime)" }}>Open public site ↗</Link>
        </div>
      </aside>
      <div className="admin-main">
        <div className="admin-top">
          <div className="admin-top__who">
            <span className="admin-top__dot" aria-hidden="true" />
            <span>Signed in as <strong>{user.name || user.email}</strong></span>
            <span className="admin-top__role">{ROLE_LABEL[user.role]}</span>
          </div>
          <div className="admin-top__right">
            <AdminLiveBridge />
            <form action={logoutAction}>
              <button type="submit" className="admin-btn admin-btn--sm admin-btn--ghost">Sign out</button>
            </form>
          </div>
        </div>
        <div className="admin-content">{children}</div>
      </div>
    </div>
  );
}
