"use client";

import { useActionState } from "react";
import { loginAction, type ActionState } from "@/app/admin/actions";

const initial: ActionState = { ok: false };

export function LoginForm() {
  const [state, formAction, pending] = useActionState(loginAction, initial);
  return (
    <form action={formAction} className="login-card__form" aria-label="Admin sign in">
      {state.error ? <div className="admin-alert admin-alert--error" role="alert">{state.error}</div> : null}
      <div className="field">
        <label htmlFor="login-email">Email address</label>
        <input id="login-email" name="email" type="email" autoComplete="username" required maxLength={254} placeholder="owner@fatboysse.com" />
      </div>
      <div className="field">
        <label htmlFor="login-password">Password</label>
        <input id="login-password" name="password" type="password" autoComplete="current-password" required maxLength={200} />
      </div>
      <button type="submit" className="admin-btn admin-btn--primary" disabled={pending}>
        {pending ? "Signing in…" : "Enter the control room"}
      </button>
    </form>
  );
}
