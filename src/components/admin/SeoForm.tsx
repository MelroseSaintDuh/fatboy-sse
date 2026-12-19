"use client";

import { useState } from "react";
import { saveSeoAction, type ActionState } from "@/app/admin/actions";
import type { PageSeo, SeoSettings } from "@/lib/types";

const initial: ActionState = { ok: false };

function Err({ msg }: { msg?: string }) {
  return msg ? <p className="field__error">{msg}</p> : null;
}

export function SeoForm({ seo, pages, canWrite }: { seo: SeoSettings; pages: Array<{ path: string; label: string; entry: PageSeo | null }>; canWrite: boolean }) {
  const [state, setState] = useState<ActionState>(initial);
  const [pending, setPending] = useState(false);
  const e = state.errors || {};

  // Manual submit keeps every edited field in place when validation reports an error.
  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const fd = new FormData(event.currentTarget);
    setPending(true);
    try {
      setState(await saveSeoAction(state, fd));
    } catch {
      setState({ ok: false, error: "SEO settings could not be saved." });
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="admin-form" aria-label="SEO settings" noValidate>
      {state.error ? <div className="admin-alert admin-alert--error" role="alert">{state.error}</div> : null}
      {state.ok && state.message ? <div className="admin-alert admin-alert--success" role="status">{state.message}</div> : null}
      {!canWrite ? <div className="admin-alert admin-alert--info">Your role can read SEO settings but not change them.</div> : null}
      <fieldset disabled={!canWrite || pending} style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }}>
        <div className="admin-form__grid">
          <h2 className="admin-form__section">Global defaults</h2>
          <div className="field">
            <label htmlFor="seo-title">Default title</label>
            <input id="seo-title" name="defaultTitle" type="text" defaultValue={seo.defaultTitle} maxLength={160} />
            <p className="field__help">Shown on the homepage and as the base for social cards.</p>
            <Err msg={e.defaultTitle} />
          </div>
          <div className="field">
            <label htmlFor="seo-template">Title template</label>
            <input id="seo-template" name="titleTemplate" type="text" defaultValue={seo.titleTemplate} maxLength={80} />
            <p className="field__help">Use %s where the page title goes.</p>
            <Err msg={e.titleTemplate} />
          </div>
          <div className="field field--full">
            <label htmlFor="seo-desc">Default meta description</label>
            <textarea id="seo-desc" name="defaultDescription" rows={3} defaultValue={seo.defaultDescription} maxLength={320} />
            <Err msg={e.defaultDescription} />
          </div>
          <div className="field">
            <label htmlFor="seo-keywords">Keywords</label>
            <input id="seo-keywords" name="keywords" type="text" defaultValue={seo.keywords} maxLength={500} />
            <p className="field__help">Comma-separated. Keep them factual.</p>
            <Err msg={e.keywords} />
          </div>
          <div className="field">
            <label htmlFor="seo-og">Default Open Graph image URL</label>
            <input id="seo-og" name="ogImageUrl" type="url" defaultValue={seo.ogImageUrl} maxLength={600} />
            <p className="field__help">1200×630 recommended. Leave as the generated image unless you need a custom one.</p>
            <Err msg={e.ogImageUrl} />
          </div>
          <div className="field">
            <label htmlFor="seo-tw">Twitter / X handle (optional)</label>
            <input id="seo-tw" name="twitterHandle" type="text" defaultValue={seo.twitterHandle} maxLength={40} placeholder="@handle" />
            <Err msg={e.twitterHandle} />
          </div>
        </div>

        <h2 className="admin-form__section" style={{ marginTop: 26 }}>Page overrides</h2>
        <p className="field__help" style={{ margin: "0 0 12px" }}>Leave a field blank to use the built-in title and description for that page. “No index” hides the page from search engines.</p>
        <div className="seo-pages">
          {pages.map(({ path, label, entry }) => {
            const pageErr = ["title", "description", "og_image_url", "keywords"].map((k) => e[`${k}__${path}`]).filter(Boolean)[0];
            return (
              <div className="seo-page" key={path}>
                <div className="seo-page__path">{label}<br /><span style={{ color: "#5a696f" }}>{path}</span></div>
                <div className="field">
                  <label htmlFor={`seo-title-${path}`}>Title</label>
                  <input id={`seo-title-${path}`} name={`title__${path}`} type="text" defaultValue={entry?.title || ""} maxLength={120} placeholder="Leave blank for default" />
                </div>
                <div className="field">
                  <label htmlFor={`seo-desc-${path}`}>Meta description</label>
                  <textarea id={`seo-desc-${path}`} name={`description__${path}`} rows={3} defaultValue={entry?.description || ""} maxLength={320} placeholder="Leave blank for default" />
                </div>
                <div className="seo-page__row2">
                  <div className="field">
                    <label htmlFor={`seo-og-${path}`}>Social image URL (optional)</label>
                    <input id={`seo-og-${path}`} name={`og_image_url__${path}`} type="url" defaultValue={entry?.og_image_url || ""} maxLength={600} placeholder="https://…" />
                  </div>
                  <div className="field field--check">
                    <input id={`seo-noindex-${path}`} name={`noindex__${path}`} type="checkbox" defaultChecked={Boolean(entry?.noindex)} />
                    <label htmlFor={`seo-noindex-${path}`}>No index</label>
                  </div>
                </div>
                {pageErr ? <p className="field__error" style={{ gridColumn: "1 / -1" }}>{pageErr}</p> : null}
              </div>
            );
          })}
        </div>
        {canWrite ? (
          <div className="admin-form__actions">
            <button type="submit" className="admin-btn admin-btn--primary" disabled={pending}>{pending ? "Saving…" : "Save SEO settings"}</button>
          </div>
        ) : null}
      </fieldset>
    </form>
  );
}
