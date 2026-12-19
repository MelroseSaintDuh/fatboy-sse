"use client";

import { useEffect, useRef, useState } from "react";
import { submitBookingAction } from "@/app/actions/booking";
import type { BookingActionState } from "@/lib/booking-types";
import { BOOKING_CATEGORIES, BUDGET_RANGES } from "@/lib/constants";
import { ArrowRightIcon, CheckIcon } from "@/components/ui/Icons";

const initialState: BookingActionState = { status: "idle" };

export function BookingForm({ defaultCategory = "" }: { defaultCategory?: string }) {
  const [state, setState] = useState<BookingActionState>(initialState);
  const [pending, setPending] = useState(false);
  // Timestamp for the anti-spam timing check. Refreshed after each attempt so a
  // corrected resubmission is never rejected as "too fast".
  const startedAtRef = useRef(0);
  const successRef = useRef<HTMLDivElement | null>(null);

  // Stamp the form start time after mount (kept in a ref so it never re-renders).
  useEffect(() => {
    startedAtRef.current = Date.now();
  }, []);

  // Submit manually instead of using <form action>, because React 19 resets
  // uncontrolled fields after an action and would wipe the brief on an error.
  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (pending) return;
    const form = e.currentTarget;
    const fd = new FormData(form);
    fd.set("form_started_at", String(startedAtRef.current));
    setPending(true);
    try {
      const result = await submitBookingAction(state, fd);
      setState(result);
      if (result.status === "error") startedAtRef.current = Date.now();
    } catch {
      setState({ status: "error", message: "The booking desk is temporarily unavailable. Please try again shortly." });
      startedAtRef.current = Date.now();
    } finally {
      setPending(false);
    }
  }

  useEffect(() => {
    if (state.status === "success") successRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [state.status]);

  if (state.status === "success") {
    return (
      <div className="booking-success" ref={successRef} role="status" aria-live="polite">
        <span className="mono booking-success__kicker"><CheckIcon width={16} height={16} /> Inquiry received — not a confirmed booking</span>
        <h2>We have your brief.</h2>
        <p className="booking-success__ref">Reference <strong>{state.reference}</strong></p>
        <p>
          Your inquiry is saved for the team to review. A submission does not confirm a date, a fee, or that Fatboy SSE will appear.
          The team will contact you at the email address you gave if they want to take it further.
        </p>
        <ol className="booking-success__steps">
          <li><span className="mono">01</span> The team reviews the brief and the date.</li>
          <li><span className="mono">02</span> If it is a fit, they reply to discuss availability and terms.</li>
          <li><span className="mono">03</span> Nothing is booked until both sides agree in writing.</li>
        </ol>
        <button type="button" className="btn btn--ink" onClick={() => window.location.reload()}>Send another inquiry</button>
      </div>
    );
  }

  const errors = state.status === "error" ? state.fieldErrors || {} : {};

  return (
    <form onSubmit={onSubmit} className="booking-form" noValidate>
      {state.status === "error" && state.message && (
        <div className="form-alert" role="alert">{state.message}</div>
      )}

      <div className="booking-form__grid">
        <label className="field">
          <span className="field__label">Name <em>*</em></span>
          <input name="name" type="text" autoComplete="name" required maxLength={120} aria-invalid={!!errors.name} aria-describedby={errors.name ? "err-name" : undefined} />
          {errors.name && <span className="field__error" id="err-name">{errors.name}</span>}
        </label>
        <label className="field">
          <span className="field__label">Company / organisation</span>
          <input name="company" type="text" autoComplete="organization" maxLength={160} />
        </label>
        <label className="field">
          <span className="field__label">Email <em>*</em></span>
          <input name="email" type="email" autoComplete="email" required maxLength={254} aria-invalid={!!errors.email} aria-describedby={errors.email ? "err-email" : undefined} />
          {errors.email && <span className="field__error" id="err-email">{errors.email}</span>}
        </label>
        <label className="field">
          <span className="field__label">Phone / WhatsApp</span>
          <input name="phone" type="tel" autoComplete="tel" maxLength={32} aria-invalid={!!errors.phone} aria-describedby={errors.phone ? "err-phone" : undefined} />
          {errors.phone && <span className="field__error" id="err-phone">{errors.phone}</span>}
        </label>
        <label className="field">
          <span className="field__label">Category <em>*</em></span>
          <select name="category" required defaultValue={defaultCategory} aria-invalid={!!errors.category} aria-describedby={errors.category ? "err-category" : undefined}>
            <option value="" disabled>Choose one</option>
            {BOOKING_CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
          </select>
          {errors.category && <span className="field__error" id="err-category">{errors.category}</span>}
        </label>
        <label className="field">
          <span className="field__label">Event / project date</span>
          <input name="event_date" type="date" aria-invalid={!!errors.event_date} aria-describedby={errors.event_date ? "err-date" : "hint-date"} />
          <span className="field__hint" id="hint-date">Leave blank if the date is not set. Past dates are not accepted.</span>
          {errors.event_date && <span className="field__error" id="err-date">{errors.event_date}</span>}
        </label>
        <label className="field">
          <span className="field__label">City / country or location <em>*</em></span>
          <input name="location" type="text" required maxLength={180} placeholder="e.g. Newark, NJ or remote / worldwide" aria-invalid={!!errors.location} aria-describedby={errors.location ? "err-location" : undefined} />
          {errors.location && <span className="field__error" id="err-location">{errors.location}</span>}
        </label>
        <label className="field">
          <span className="field__label">Budget range</span>
          <select name="budget_range" defaultValue="" aria-invalid={!!errors.budget_range}>
            {BUDGET_RANGES.map((b) => <option key={b.value} value={b.value}>{b.label}</option>)}
          </select>
        </label>
        <label className="field field--full">
          <span className="field__label">Tell us what you are planning <em>*</em></span>
          <textarea name="description" rows={6} required minLength={20} maxLength={4000} placeholder="The event or project, the audience, the format, the timing and anything else the team should know." aria-invalid={!!errors.description} aria-describedby={errors.description ? "err-description" : "hint-description"} />
          <span className="field__hint" id="hint-description">At least 20 characters. Do not include passwords or sensitive personal data.</span>
          {errors.description && <span className="field__error" id="err-description">{errors.description}</span>}
        </label>
        <label className="field field--full">
          <span className="field__label">Extra information</span>
          <textarea name="extra_info" rows={3} maxLength={2000} placeholder="Links, social handles, tech rider, travel notes, accessibility needs." />
        </label>
      </div>

      <div className="hp" aria-hidden="true">
        <label>Website (leave blank)<input name="website" type="text" tabIndex={-1} autoComplete="off" /></label>
      </div>
      <input type="hidden" name="form_started_at" defaultValue="" />

      <div className="booking-form__foot">
        <p className="mono booking-form__note">Sending this form is an inquiry only. It does not confirm a booking.</p>
        <button type="submit" className="btn btn--cobalt btn--big" disabled={pending}>
          {pending ? "Sending inquiry…" : "Send booking inquiry"} <ArrowRightIcon width={18} height={18} />
        </button>
      </div>
    </form>
  );
}
