"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { updateBookingAction, type ActionState } from "@/app/admin/actions";
import { BOOKING_STATUSES, BOOKING_STATUS_LABEL } from "@/lib/constants";

const initial: ActionState = { ok: false };

export function BookingStatusForm({ bookingId, initialStatus, initialNotes, canWrite }: { bookingId: string; initialStatus: string; initialNotes: string; canWrite: boolean }) {
  const [state, setState] = useState<ActionState>(initial);
  const [pending, setPending] = useState(false);
  // Controlled so a validation error never resets the chosen status and a
  // refreshed page shows what was actually saved.
  const [status, setStatus] = useState(initialStatus);
  const [notes, setNotes] = useState(initialNotes);
  const router = useRouter();
  useEffect(() => { if (state.ok) router.refresh(); }, [state, router]);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (pending) return;
    const fd = new FormData();
    fd.set("id", bookingId);
    fd.set("status", status);
    fd.set("internal_notes", notes);
    setPending(true);
    try {
      const result = await updateBookingAction(state, fd);
      setState(result);
    } catch {
      setState({ ok: false, error: "The booking could not be updated. Try again." });
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="admin-form" aria-label="Booking status and notes">
      {state.error ? <div className="admin-alert admin-alert--error" role="alert">{state.error}</div> : null}
      {state.ok && state.message ? <div className="admin-alert admin-alert--success" role="status">{state.message}</div> : null}
      <fieldset disabled={!canWrite || pending} style={{ border: 0, padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: 14 }}>
        <legend className="admin-form__section" style={{ padding: 0, width: "100%" }}>Pipeline status</legend>
        <div className="field">
          <label htmlFor="booking-status">Status</label>
          <select id="booking-status" name="status" value={status} onChange={(e) => setStatus(e.target.value)}>
            {BOOKING_STATUSES.map((s) => <option key={s} value={s}>{BOOKING_STATUS_LABEL[s]}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="booking-notes">Internal notes</label>
          <textarea id="booking-notes" name="internal_notes" rows={8} value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={6000} placeholder="Never shown to the enquirer. Log calls, fees discussed, holds and decisions here." />
          <p className="field__help">Private to the team. Never shown on the public site.</p>
        </div>
        {canWrite ? <button type="submit" className="admin-btn admin-btn--primary" disabled={pending}>{pending ? "Saving…" : "Save booking"}</button> : <p className="field__help">Your role can read bookings but not change them.</p>}
      </fieldset>
    </form>
  );
}
