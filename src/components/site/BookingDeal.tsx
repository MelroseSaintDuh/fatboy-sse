"use client";

import { useEffect, useRef, useState } from "react";
import { submitBookingAction } from "@/app/actions/booking";
import type { BookingActionState } from "@/lib/booking-types";
import { BUDGET_RANGES } from "@/lib/constants";

/**
 * Home booking block in the reference "deal desk" layout (solid green section,
 * cream ticket stub). It posts to the real submitBookingAction and shows real
 * validation errors. No price is shown here because our booking data has ranges,
 * not fixed feature prices.
 */

type Tab = "feature" | "show";

const NEEDS: Record<Tab, string[]> = {
  feature: ["Verse", "Hook", "Open verse", "Full song"],
  show: ["Club show", "Concert", "Festival", "Hosting", "Private event"],
};

const SHOW_CATEGORY: Record<string, string> = {
  "Club show": "club_show",
  Concert: "concert",
  Festival: "festival",
  Hosting: "hosting",
  "Private event": "private_event",
};

const ADDONS = ["Video and promo", "Collab merch drop", "Skit content"];

const BUDGET_SHORT: Record<string, string> = {
  under_2500: "Under $2.5K",
  "2500_5000": "$2.5K – $5K",
  "5000_10000": "$5K – $10K",
  "10000_25000": "$10K – $25K",
  "25000_plus": "$25K+",
  discuss: "To discuss",
};

const PLACES = [
  { value: "Online", label: "Online" },
  { value: "Irvington, NJ", label: "Irvington" },
  { value: "Out of town", label: "Out of town" },
];

export function BookingDeal() {
  const [tab, setTab] = useState<Tab>("feature");
  const [need, setNeed] = useState("");
  const [addons, setAddons] = useState<string[]>([]);
  const [place, setPlace] = useState("Online");
  const [date, setDate] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [details, setDetails] = useState("");
  const [budget, setBudget] = useState("");
  const [song, setSong] = useState("");
  const [pending, setPending] = useState(false);
  const [state, setState] = useState<BookingActionState>({ status: "idle" });
  const startedAt = useRef(0);
  const photoRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    startedAt.current = Date.now();
  }, []);

  function switchTab(next: Tab) {
    setTab(next);
    setNeed("");
  }

  function toggleAddon(a: string) {
    setAddons((prev) => (prev.includes(a) ? prev.filter((x) => x !== a) : [...prev, a]));
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (pending) return;
    setState({ status: "idle" });
    setPending(true);
    const fd = new FormData();
    fd.set("name", name);
    fd.set("email", email);
    fd.set("category", tab === "feature" ? "business" : SHOW_CATEGORY[need] || "performance");
    fd.set("location", place);
    fd.set("event_date", date);
    fd.set("budget_range", budget);
    fd.set("description", details);
    fd.set("extra_info", `${tab === "feature" ? "Feature" : "Show"} request · Need: ${need || "open"}${addons.length ? ` · Add-ons: ${addons.join(", ")}` : ""}${song ? ` · Song: ${song}` : ""}`);
    fd.set("company", "");
    fd.set("phone", "");
    fd.set("website", "");
    fd.set("form_started_at", String(startedAt.current));
    try {
      const result = await submitBookingAction(state, fd);
      setState(result);
      if (result.status === "error") startedAt.current = Date.now();
    } catch {
      setState({ status: "error", message: "The booking desk is temporarily unavailable. Please use the booking page." });
      startedAt.current = Date.now();
    } finally {
      setPending(false);
    }
  }

  const errors = state.status === "error" ? state.fieldErrors || {} : {};
  const errorText = Object.values(errors)[0] || (state.status === "error" ? state.message : "");
  const budgetLabel = BUDGET_SHORT[budget] || "To discuss";
  const needLabel = need || "Not chosen yet";
  const typeLabel = tab === "feature" ? "Feature" : "Show";

  return (
    <section id="book" className="booking-section">
      <div className="booking-bg-texture" aria-hidden="true"></div>
      <div className="section-divider-glow" aria-hidden="true"></div>
      <div className="booking-inner">
        <div className="deal-head">
          <div className="deal-head-text">
            <h2 className="booking-title">
              WORK WITH <span className="title-outline">FATBOY SSE</span>
            </h2>
            <p className="deal-lede">Send Fatboy your song. If he likes it, he&apos;s on it.</p>
            <ol className="deal-steps">
              <li>You send the song.</li>
              <li>Fatboy approves it or passes.</li>
              <li>You only pay if it&apos;s a yes.</li>
            </ol>
          </div>
          <div className="deal-photo">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img ref={photoRef} src="/assets/photos/photo-07.jpg" alt="FATBOY SSE" loading="lazy" style={{ objectPosition: "77% 0%" }} decoding="async" />
          </div>
        </div>

        <div className="deal-desk">
          <div className="deal-main">
            {state.status === "success" ? (
              <div className="fbs-deal-ok" role="status" aria-live="polite">
                <p className="deal-side">Inquiry received — not a confirmed booking</p>
                <h3>We have your brief.</h3>
                <span className="ref">Reference {state.reference}</span>
                <p>
                  Your inquiry is saved for the team to review. Nothing is booked until both sides agree in writing.
                  The team will contact you at the email you gave if they want to take it further.
                </p>
                <a className="btn" href="/booking">Send another inquiry</a>
              </div>
            ) : (
              <form onSubmit={onSubmit} noValidate={false}>
                <div className="deal-tabs" role="group" aria-label="What kind of request">
                  <button type="button" className="deal-tab" aria-pressed={tab === "feature"} onClick={() => switchTab("feature")}>
                    Get a feature
                  </button>
                  <button type="button" className="deal-tab" aria-pressed={tab === "show"} onClick={() => switchTab("show")}>
                    Book a show
                  </button>
                </div>

                <fieldset className="deal-options">
                  <legend>What do you need?</legend>
                  {NEEDS[tab].map((n) => (
                    <label key={n} className="deal-option">
                      <input type="radio" name="deal-type" value={n} checked={need === n} onChange={() => setNeed(n)} />
                      <span>{n}</span>
                    </label>
                  ))}
                </fieldset>

                {tab === "feature" && (
                  <fieldset className="deal-options">
                    <legend>Add to it</legend>
                    {ADDONS.map((a) => (
                      <label key={a} className="deal-option deal-addon">
                        <input type="checkbox" checked={addons.includes(a)} onChange={() => toggleAddon(a)} />
                        <span>
                          <span className="deal-addon-box" aria-hidden="true">
                            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-check" aria-hidden="true">
                              <path d="M20 6 9 17l-5-5"></path>
                            </svg>
                          </span>
                          <span className="deal-addon-text">
                            <b>{a}</b>
                            {a === "Video and promo" ? "He's in your video and posts the song" : a === "Collab merch drop" ? "A shirt with both your names, dropped together" : "He films a skit to push the song"}
                          </span>
                          <b>Ask</b>
                        </span>
                      </label>
                    ))}
                  </fieldset>
                )}

                <fieldset className="deal-options">
                  <legend>Where do you need him?</legend>
                  {PLACES.map((p) => (
                    <label key={p.value} className="deal-option">
                      <input type="radio" name="deal-place" value={p.value} checked={place === p.value} onChange={() => setPlace(p.value)} />
                      <span>{p.label}</span>
                    </label>
                  ))}
                </fieldset>

                <label className="deal-field">
                  <span>Your song (link or title) <em>optional</em></span>
                  <input type="text" value={song} onChange={(e) => setSong(e.target.value)} placeholder="Paste a link or type the title" />
                </label>

                <div className="deal-row">
                  <label className="deal-field">
                    <span>Needed by <em>optional</em></span>
                    <span className="deal-date" data-empty={date ? "false" : "true"}>
                      <input type="date" value={date} onChange={(e) => setDate(e.target.value)} aria-label="Needed by" />
                      <span className="deal-date-ph" aria-hidden="true">Any time works</span>
                      <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-calendar-days deal-date-icon" aria-hidden="true">
                        <path d="M8 2v4"></path><path d="M16 2v4"></path><rect width="18" height="18" x="3" y="4" rx="2"></rect><path d="M3 10h18"></path><path d="M8 14h.01"></path><path d="M12 14h.01"></path><path d="M16 14h.01"></path><path d="M8 18h.01"></path><path d="M12 18h.01"></path><path d="M16 18h.01"></path>
                      </svg>
                    </span>
                  </label>
                  <label className="deal-field">
                    <span>Budget <em>optional</em></span>
                    <select value={budget} onChange={(e) => setBudget(e.target.value)} aria-label="Budget range" style={{ width: "100%", border: 0, outline: 0, background: "transparent", font: "inherit", color: "inherit", padding: 0 }}>
                      {BUDGET_RANGES.map((b) => (
                        <option key={b.value} value={b.value}>{b.label}</option>
                      ))}
                    </select>
                  </label>
                </div>

                <div className="deal-row">
                  <label className="deal-field">
                    <span>Your name</span>
                    <input type="text" autoComplete="name" required placeholder="First and last" value={name} onChange={(e) => setName(e.target.value)} aria-invalid={errors.name ? "true" : undefined} />
                    {errors.name && <span className="fbs-deal-err">{errors.name}</span>}
                  </label>
                  <label className="deal-field">
                    <span>Email</span>
                    <input type="email" autoComplete="email" required placeholder="you@mail.com" value={email} onChange={(e) => setEmail(e.target.value)} aria-invalid={errors.email ? "true" : undefined} />
                    {errors.email && <span className="fbs-deal-err">{errors.email}</span>}
                  </label>
                </div>

                <label className="deal-field">
                  <span>Details</span>
                  <textarea rows={3} required minLength={20} placeholder="The vibe, the BPM, who else is on it" value={details} onChange={(e) => setDetails(e.target.value)} aria-invalid={errors.description ? "true" : undefined}></textarea>
                  {errors.description && <span className="fbs-deal-err">{errors.description}</span>}
                </label>

                <button type="submit" className="deal-send" disabled={pending}>
                  {pending ? "Sending…" : "Send to Fatboy"}
                </button>
                {errorText && (
                  <p className="fbs-deal-msg fbs-deal-msg--err" role="alert">
                    {errorText}
                  </p>
                )}
                <p className="fbs-deal-msg" style={{ fontWeight: 400, fontSize: ".78rem" }}>
                  This sends a real inquiry to the booking desk. It does not confirm a date or a fee.
                </p>
              </form>
            )}
          </div>

          <aside className="deal-ticket" aria-label="Your request">
            <div className="deal-ticket-top">
              <p className="deal-side">Your request</p>
              <span className="deal-status" data-status={state.status === "success" ? "ready" : "draft"}>
                {state.status === "success" ? "Sent" : "Draft"}
              </span>
            </div>
            <p className="deal-ticket-type">{typeLabel}</p>
            <p className="deal-from">Budget</p>
            <p className="deal-ticket-offer" data-empty="false">{budget ? budgetLabel : "To discuss"}</p>
            <dl className="deal-ticket-rows">
              <div data-empty={name ? "false" : "true"}><dt>From</dt><dd>{name || "Your name"}</dd></div>
              <div data-empty={email ? "false" : "true"}><dt>Contact</dt><dd>{email || "Email"}</dd></div>
              <div data-empty={need ? "false" : "true"}><dt>Need</dt><dd>{needLabel}{addons.length ? ` + ${addons.length} add-on${addons.length > 1 ? "s" : ""}` : ""}</dd></div>
              <div><dt>Where</dt><dd>{place}</dd></div>
              <div data-empty={date ? "false" : "true"}><dt>Needed by</dt><dd>{date || "Any time"}</dd></div>
              <div data-empty={budget ? "false" : "true"}><dt>Budget</dt><dd>{budget ? budgetLabel : "To be discussed"}</dd></div>
            </dl>
            <div className="deal-serial" aria-hidden="true">
              <span className="deal-barcode"></span>
              <span>FATBOY SSE · {typeLabel} request</span>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}

