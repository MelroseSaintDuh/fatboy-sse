import { requirePermission } from "@/lib/auth";
import { query } from "@/lib/db";
import { can } from "@/lib/permissions";
import { getIntegrationStatus, getSiteSettings } from "@/lib/repository";
import { addNavigationItemAction, deleteNavigationItemAction, saveNavItemAction } from "@/app/admin/actions";
import { SettingsForm } from "@/components/admin/SettingsForm";
import type { NavItem } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage({ searchParams }: { searchParams: Promise<{ nav_error?: string; nav_saved?: string }> }) {
  const user = await requirePermission("settings:read");
  const canWrite = can(user.role, "settings:write");
  const sp = await searchParams;
  const [settings, navRes] = await Promise.all([
    getSiteSettings(),
    query<NavItem>("select id,label,href,location,position,visible,is_external from navigation_items order by case when location = 'primary' then 0 else 1 end, position asc, label asc"),
  ]);
  const navItems = navRes.rows;
  const integrations = getIntegrationStatus();

  return (
    <>
      <div className="admin-page-head">
        <div>
          <p className="admin-kicker"><span>HQ</span> / System / Site settings</p>
          <h1 className="admin-title">Site settings</h1>
          <p className="admin-sub">Homepage copy and slides, featured content, biography and press wording, booking desk copy, official social links and navigation. No code edits needed.</p>
        </div>
        <div className="admin-page-head__actions">
          <a href="/" target="_blank" rel="noreferrer" className="admin-btn admin-btn--ghost">View public site ↗</a>
        </div>
      </div>

      <SettingsForm settings={settings} canWrite={canWrite} />

      <section className="admin-panel" id="navigation" style={{ marginTop: 26 }}>
        <div className="admin-panel__head">
          <h2>Navigation control</h2>
          <span className="admin-kicker" style={{ margin: 0 }}>Header = primary · Footer = footer</span>
        </div>
        <div className="admin-panel__body">
          {sp.nav_error ? <div className="admin-alert admin-alert--error" role="alert">{sp.nav_error}</div> : null}
          {sp.nav_saved ? <div className="admin-alert admin-alert--success" role="status">Navigation updated and live.</div> : null}
          {!canWrite ? <div className="admin-alert admin-alert--info">Your role can view navigation but not change it.</div> : null}

          {navItems.length === 0 ? (
            <p className="field__help">No navigation rows found in the database. Add items below; the site falls back to its built-in navigation until rows exist.</p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 12, marginBottom: 18 }}>
              {navItems.map((item) => (
                <div className="user-card" key={item.id} style={{ marginBottom: 0 }}>
                  {canWrite ? (
                    <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
                      <form action={saveNavItemAction} className="nav-row-form" style={{ flex: "1 1 520px" }} aria-label={`Edit navigation item ${item.label}`}>
                        <input type="hidden" name="id" value={item.id} />
                        <div className="field" style={{ flex: "1 1 130px" }}>
                          <label htmlFor={`nav-label-${item.id}`}>Label</label>
                          <input id={`nav-label-${item.id}`} name="label" type="text" defaultValue={item.label} maxLength={60} />
                        </div>
                        <div className="field" style={{ flex: "1 1 190px" }}>
                          <label htmlFor={`nav-href-${item.id}`}>Link or path</label>
                          <input id={`nav-href-${item.id}`} name="href" type="text" defaultValue={item.href} maxLength={300} />
                        </div>
                        <div className="field" style={{ flex: "0 1 130px" }}>
                          <label htmlFor={`nav-loc-${item.id}`}>Where</label>
                          <select id={`nav-loc-${item.id}`} name="location" defaultValue={item.location}>
                            <option value="primary">Header</option>
                            <option value="footer">Footer</option>
                          </select>
                        </div>
                        <div className="field" style={{ flex: "0 1 80px" }}>
                          <label htmlFor={`nav-pos-${item.id}`}>Order</label>
                          <input id={`nav-pos-${item.id}`} name="position" type="number" defaultValue={item.position} step={1} />
                        </div>
                        <div className="field field--check" style={{ flex: "0 0 auto" }}>
                          <input id={`nav-vis-${item.id}`} name="visible" type="checkbox" defaultChecked={item.visible} />
                          <label htmlFor={`nav-vis-${item.id}`}>Visible</label>
                        </div>
                        <button type="submit" className="admin-btn admin-btn--sm admin-btn--primary">Save</button>
                      </form>
                      <form action={deleteNavigationItemAction} aria-label={`Remove ${item.label}`}>
                        <input type="hidden" name="id" value={item.id} />
                        <button type="submit" className="admin-btn admin-btn--sm admin-btn--danger">Remove</button>
                      </form>
                    </div>
                  ) : (
                    <div className="nav-row-form">
                      <strong>{item.label}</strong><span className="user-card__email">{item.href}</span>
                      <span className="admin-badge admin-badge--no">{item.location === "primary" ? "Header" : "Footer"}</span>
                      <span className="admin-badge admin-badge--no">Order {item.position}</span>
                      <span className={`admin-badge admin-badge--${item.visible ? "yes" : "no"}`}>{item.visible ? "Visible" : "Hidden"}</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {canWrite ? (
            <form action={addNavigationItemAction} className="nav-add" aria-label="Add a navigation item">
              <div className="field">
                <label htmlFor="nav-new-label">New item label</label>
                <input id="nav-new-label" name="label" type="text" maxLength={60} placeholder="e.g. Press" />
              </div>
              <div className="field">
                <label htmlFor="nav-new-href">Path or https URL</label>
                <input id="nav-new-href" name="href" type="text" maxLength={300} placeholder="/press or https://…" />
              </div>
              <div className="field">
                <label htmlFor="nav-new-loc">Where</label>
                <select id="nav-new-loc" name="location" defaultValue="footer">
                  <option value="primary">Header</option>
                  <option value="footer">Footer</option>
                </select>
              </div>
              <div className="field">
                <label htmlFor="nav-new-pos">Order</label>
                <input id="nav-new-pos" name="position" type="number" defaultValue={60} step={1} />
              </div>
              <div className="field field--check">
                <input id="nav-new-vis" name="visible" type="checkbox" defaultChecked />
                <label htmlFor="nav-new-vis">Visible</label>
              </div>
              <button type="submit" className="admin-btn admin-btn--primary">Add item</button>
            </form>
          ) : null}
          <p className="field__help" style={{ marginTop: 12 }}>Header navigation shows the primary links on desktop and in the mobile menu. Footer links appear in the footer link columns. External links open in a new tab automatically.</p>
        </div>
      </section>

      <section className="admin-panel" style={{ marginTop: 26 }}>
        <div className="admin-panel__head"><h2>Environment credentials (read only)</h2></div>
        <ul className="admin-checks">
          <li><span>Booking alert email<small>{settings.bookingNotificationEmail || "Not set in site settings"} · sender: {process.env.BOOKING_FROM || "onboarding@resend.dev (default)"} · API key {integrations.resend ? "present" : "missing (RESEND_API_KEY)"}</small></span><span className={`admin-pill ${integrations.resend && settings.bookingNotificationEmail ? "admin-pill--on" : "admin-pill--off"}`}>{integrations.resend && settings.bookingNotificationEmail ? "Ready" : "Not configured"}</span></li>
          <li><span>Cloudinary uploads<small>{integrations.cloudinary ? "Server key present" : "Missing CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET"}</small></span><span className={`admin-pill ${integrations.cloudinary ? "admin-pill--on" : "admin-pill--off"}`}>{integrations.cloudinary ? "Connected" : "Not configured"}</span></li>
          <li><span>YouTube import<small>{integrations.youtube ? "YOUTUBE_API_KEY present" : "Missing YOUTUBE_API_KEY"}</small></span><span className={`admin-pill ${integrations.youtube ? "admin-pill--on" : "admin-pill--off"}`}>{integrations.youtube ? "Connected" : "Not configured"}</span></li>
          <li><span>Social platform APIs<small>{integrations.socialApis ? "Token present" : "Missing INSTAGRAM_ACCESS_TOKEN / TIKTOK_ACCESS_TOKEN / FACEBOOK_PAGE_ACCESS_TOKEN"}</small></span><span className={`admin-pill ${integrations.socialApis ? "admin-pill--on" : "admin-pill--off"}`}>{integrations.socialApis ? "Connected" : "Not configured"}</span></li>
        </ul>
        <div className="admin-panel__body" style={{ paddingTop: 0 }}>
          <p className="field__help">Secrets are read only from server environment variables. They are never shown in this interface and never sent to the browser. Change them in the hosting project settings, then redeploy.</p>
        </div>
      </section>
    </>
  );
}
