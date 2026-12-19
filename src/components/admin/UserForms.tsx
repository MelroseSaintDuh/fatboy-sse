"use client";

import { useActionState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { createUserAction, type ActionState } from "@/app/admin/actions";
import { ROLE_LABEL } from "@/lib/permissions";
import type { Role } from "@/lib/types";

const initial: ActionState = { ok: false };
const ROLES: Role[] = ["owner", "admin", "editor", "booker", "viewer"];

export function CreateUserForm() {
  const [state, formAction, pending] = useActionState(createUserAction, initial);
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.ok) {
      formRef.current?.reset();
      router.refresh();
    }
  }, [state, router]);

  return (
    <form ref={formRef} action={formAction} className="admin-form" aria-label="Create an admin account">
      {state.error ? <div className="admin-alert admin-alert--error" role="alert">{state.error}</div> : null}
      {state.ok && state.message ? <div className="admin-alert admin-alert--success" role="status">{state.message}</div> : null}
      <div className="admin-form__grid">
        <div className="field">
          <label htmlFor="new-user-name">Full name <span className="field__req">*</span></label>
          <input id="new-user-name" name="name" type="text" maxLength={120} autoComplete="off" />
          {state.errors?.name ? <p className="field__error">{state.errors.name}</p> : null}
        </div>
        <div className="field">
          <label htmlFor="new-user-email">Email <span className="field__req">*</span></label>
          <input id="new-user-email" name="email" type="email" maxLength={254} autoComplete="off" />
          {state.errors?.email ? <p className="field__error">{state.errors.email}</p> : null}
        </div>
        <div className="field">
          <label htmlFor="new-user-role">Role <span className="field__req">*</span></label>
          <select id="new-user-role" name="role" defaultValue="editor">
            {ROLES.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
          </select>
          {state.errors?.role ? <p className="field__error">{state.errors.role}</p> : null}
        </div>
        <div className="field">
          <label htmlFor="new-user-password">Temporary password <span className="field__req">*</span></label>
          <input id="new-user-password" name="password" type="password" minLength={12} maxLength={200} autoComplete="new-password" />
          <p className="field__help">At least 12 characters. Share it securely; it is never shown again.</p>
          {state.errors?.password || state.errors?.new_password ? <p className="field__error">{state.errors.password || state.errors.new_password}</p> : null}
        </div>
      </div>
      <div className="admin-form__actions">
        <button type="submit" className="admin-btn admin-btn--primary" disabled={pending}>{pending ? "Creating…" : "Create account"}</button>
      </div>
    </form>
  );
}
