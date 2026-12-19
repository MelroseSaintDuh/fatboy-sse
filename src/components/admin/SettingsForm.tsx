"use client";

import { useState } from "react";
import { saveSiteSettingsAction, type ActionState } from "@/app/admin/actions";
import type { SiteSettings } from "@/lib/types";

const initial: ActionState = { ok: false };

function Err({ msg }: { msg?: string }) {
  return msg ? <p className="field__error">{msg}</p> : null;
}

export function SettingsForm({ settings, canWrite }: { settings: SiteSettings; canWrite: boolean }) {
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
      setState(await saveSiteSettingsAction(state, fd));
    } catch {
      setState({ ok: false, error: "Settings could not be saved." });
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="admin-form" aria-label="Site settings" noValidate>
      {state.error ? <div className="admin-alert admin-alert--error" role="alert">{state.error}</div> : null}
      {state.ok && state.message ? <div className="admin-alert admin-alert--success" role="status">{state.message}</div> : null}
      {!canWrite ? <div className="admin-alert admin-alert--info">Your role can read settings but not change them.</div> : null}
      <fieldset disabled={!canWrite || pending} style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }}>
        <div className="admin-form__grid">
          <h2 className="admin-form__section">Identity &amp; homepage</h2>
          <div className="field">
            <label htmlFor="set-name">Site name</label>
            <input id="set-name" name="name" type="text" defaultValue={settings.name} maxLength={80} />
            <Err msg={e.name} />
          </div>
          <div className="field">
            <label htmlFor="set-tagline">Tagline</label>
            <input id="set-tagline" name="tagline" type="text" defaultValue={settings.tagline} maxLength={160} />
            <Err msg={e.tagline} />
          </div>
          <div className="field">
            <label htmlFor="set-kicker">Hero kicker (small label)</label>
            <input id="set-kicker" name="heroKicker" type="text" defaultValue={settings.heroKicker} maxLength={80} />
            <Err msg={e.heroKicker} />
          </div>
          <div className="field">
            <label htmlFor="set-heroline">Hero headline line</label>
            <input id="set-heroline" name="heroLine" type="text" defaultValue={settings.heroLine} maxLength={120} />
            <Err msg={e.heroLine} />
          </div>
          <div className="field">
            <label htmlFor="set-fr">Featured release slug</label>
            <input id="set-fr" name="featuredReleaseSlug" type="text" defaultValue={settings.featuredReleaseSlug} maxLength={120} />
            <p className="field__help">Slug of a published release, e.g. one of the titles in Releases. Used by the homepage featured release block.</p>
            <Err msg={e.featuredReleaseSlug} />
          </div>
          <div className="field">
            <label htmlFor="set-fv">Featured video slug</label>
            <input id="set-fv" name="featuredVideoSlug" type="text" defaultValue={settings.featuredVideoSlug} maxLength={120} />
            <Err msg={e.featuredVideoSlug} />
          </div>
          <div className="field">
            <label htmlFor="set-fvid">Featured video YouTube ID</label>
            <input id="set-fvid" name="featuredVideoId" type="text" defaultValue={settings.featuredVideoId} maxLength={20} />
            <Err msg={e.featuredVideoId} />
          </div>
          <div className="field">
            <label htmlFor="set-bne">Booking notification email (internal)</label>
            <input id="set-bne" name="bookingNotificationEmail" type="email" defaultValue={settings.bookingNotificationEmail} maxLength={254} />
            <p className="field__help">Only used to send internal inquiry alerts. Never shown publicly.</p>
            <Err msg={e.bookingNotificationEmail} />
          </div>
          <div className="field field--full field--mono">
            <label htmlFor="set-slides">Hero slides (JSON array of up to 6)</label>
            <textarea id="set-slides" name="heroSlides" rows={8} defaultValue={JSON.stringify(settings.heroSlides, null, 2)} spellCheck={false} />
            <p className="field__help">Each slide: {"{ \"image\": \"https://…\", \"alt\": \"…\", \"kicker\": \"…\", \"line\": \"…\" }"}. Images should be official stills or photography.</p>
            <Err msg={e.heroSlides} />
          </div>

          <h2 className="admin-form__section">Biography &amp; press</h2>
          <div className="field field--full">
            <label htmlFor="set-bioshort">Short biography</label>
            <textarea id="set-bioshort" name="bioShort" rows={3} defaultValue={settings.bioShort} maxLength={800} />
            <Err msg={e.bioShort} />
          </div>
          <div className="field field--full">
            <label htmlFor="set-biolong">Long biography</label>
            <textarea id="set-biolong" name="bioLong" rows={8} defaultValue={settings.bioLong} maxLength={7000} />
            <Err msg={e.bioLong} />
          </div>
          <div className="field field--full">
            <label htmlFor="set-pressbio">Press biography</label>
            <textarea id="set-pressbio" name="pressBio" rows={7} defaultValue={settings.pressBio} maxLength={4000} />
            <Err msg={e.pressBio} />
          </div>
          <div className="field">
            <label htmlFor="set-pbs">Press bio approval</label>
            <select id="set-pbs" name="pressBioStatus" defaultValue={settings.pressBioStatus}>
              <option value="pending_owner_approval">Working draft — pending owner approval</option>
              <option value="approved">Approved by owner for press use</option>
            </select>
            <p className="field__help">The public Press download is labelled “working” until you set it to approved.</p>
          </div>

          <h2 className="admin-form__section">Booking desk copy &amp; social links</h2>
          <div className="field field--full">
            <label htmlFor="set-bi">Booking page intro</label>
            <textarea id="set-bi" name="bookingIntro" rows={3} defaultValue={settings.bookingIntro} maxLength={800} />
            <Err msg={e.bookingIntro} />
          </div>
          <div className="field field--full">
            <label htmlFor="set-brn">Booking response note</label>
            <input id="set-brn" name="bookingResponseNote" type="text" defaultValue={settings.bookingResponseNote} maxLength={400} />
            <Err msg={e.bookingResponseNote} />
          </div>
          <div className="field field--full field--mono">
            <label htmlFor="set-social">Official social links (JSON array)</label>
            <textarea id="set-social" name="socialLinks" rows={10} defaultValue={JSON.stringify(settings.socialLinks, null, 2)} spellCheck={false} />
            <p className="field__help">Each link: {"{ \"platform\": \"Instagram\", \"handle\": \"@fatboy\", \"url\": \"https://…\", \"note\": \"Official account\" }"}. Only verified official accounts. These drive the footer, Social page and structured data.</p>
            <Err msg={e.socialLinks} />
          </div>
        </div>
        {canWrite ? (
          <div className="admin-form__actions">
            <button type="submit" className="admin-btn admin-btn--primary" disabled={pending}>{pending ? "Saving…" : "Save site settings"}</button>
            <span className="field__help">Changes are written to Postgres and revalidated immediately.</span>
          </div>
        ) : null}
      </fieldset>
    </form>
  );
}
