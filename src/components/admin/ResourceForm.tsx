"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { saveResourceAction, type ActionState } from "@/app/admin/actions";
import type { FieldDef } from "@/lib/admin-resources";

interface Props {
  resourceKey: string;
  id: string | null;
  fields: FieldDef[];
  initial: Record<string, string | boolean>;
  releaseOptions?: { value: string; label: string }[];
  viewUrl?: string | null;
  cancelHref: string;
}

const initialState: ActionState = { ok: false };

function ImageField({ field, value, onChange, error }: { field: FieldDef; value: string; onChange: (v: string) => void; error?: string }) {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [msgError, setMsgError] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const inputId = `fld-${field.name}`;

  async function upload(file: File) {
    setMsg("");
    setMsgError(false);
    if (!/^image\/(jpeg|png|webp|gif)$/i.test(file.type)) {
      setMsg("Choose a JPG, PNG, WebP or GIF image.");
      setMsgError(true);
      return;
    }
    if (file.size > 3 * 1024 * 1024) {
      setMsg("That image is larger than 3 MB. Compress it, or paste a hosted image URL instead.");
      setMsgError(true);
      return;
    }
    setBusy(true);
    setMsg("Uploading…");
    try {
      const body = new FormData();
      body.append("file", file);
      body.append("folder", `admin/${field.name.replace(/_url$/, "")}`);
      const res = await fetch("/api/admin/upload", { method: "POST", body });
      const json = (await res.json().catch(() => ({}))) as { url?: string; error?: string; source?: string };
      if (!res.ok || !json.url) throw new Error(json.error || "Upload failed.");
      onChange(json.url);
      setMsg(json.source === "cloudinary" ? "Uploaded to Cloudinary." : "Uploaded to the site media library.");
      setMsgError(false);
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "Upload failed. Paste an image URL instead.");
      setMsgError(true);
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  return (
    <div className={`image-field${error ? " field--invalid" : ""}`}>
      <div className="image-field__preview">
        {value ? <img src={value} alt="" /> : <span>No image yet</span>}
      </div>
      <div className="image-field__body">
        <span className="field__label">{field.label}{field.required ? <span className="field__req">*</span> : null}</span>
        <div className="image-field__upload">
          <input ref={fileRef} id={inputId} type="file" accept="image/jpeg,image/png,image/webp,image/gif" disabled={busy} onChange={(e) => { const f = e.target.files?.[0]; if (f) upload(f); }} aria-label={`Upload ${field.label}`} />
          <label htmlFor={inputId} className="admin-btn admin-btn--sm admin-btn--ghost" aria-disabled={busy}>{busy ? "Uploading…" : "Upload image"}</label>
          <input type="text" aria-label={`${field.label} URL`} value={value} onChange={(e) => onChange(e.target.value)} placeholder="https://… or /api/media/…" style={{ flex: "1 1 220px", minWidth: 0, minHeight: 38, padding: "7px 9px", border: "1px solid #95a3a8", fontSize: 13 }} />
          {value ? <button type="button" className="image-field__clear" onClick={() => { onChange(""); setMsg(""); }}>Remove</button> : null}
        </div>
        <p className={`image-field__msg${msgError ? " image-field__msg--error" : ""}`} role="status" aria-live="polite">{msg}</p>
        {field.help ? <p className="field__help">{field.help}</p> : null}
        {error ? <p className="field__error">{error}</p> : null}
        <input type="hidden" name={field.name} value={value} />
      </div>
    </div>
  );
}

export function ResourceForm({ resourceKey, id, fields, initial, releaseOptions, viewUrl, cancelHref }: Props) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState(saveResourceAction, initialState);
  const [values, setValues] = useState<Record<string, string | boolean>>(initial);
  const errors = state.errors || {};

  useEffect(() => {
    if (state.ok) router.refresh();
  }, [state, router]);

  function setValue(name: string, value: string | boolean) {
    setValues((prev) => ({ ...prev, [name]: value }));
  }

  // Image fields are rendered as wide upload blocks; keeps the grid calm.
  const imageFields = fields.filter((f) => f.type === "image");
  const normalFields = fields.filter((f) => f.type !== "image");

  function renderField(field: FieldDef) {
    const idAttr = `fld-${field.name}`;
    const value = values[field.name];
    const error = errors[field.name];
    const errId = error ? `${idAttr}-error` : undefined;

    if (field.type === "checkbox") {
      return (
        <div className="field field--check field--full" key={field.name}>
          <input id={idAttr} name={field.name} type="checkbox" checked={Boolean(value)} onChange={(e) => setValue(field.name, e.target.checked)} />
          <label htmlFor={idAttr}>{field.label}</label>
          {field.help ? <p className="field__help" style={{ flexBasis: "100%" }}>{field.help}</p> : null}
        </div>
      );
    }

    const full = field.full || field.type === "textarea" || field.type === "json" || field.type === "tags";
    const common = { id: idAttr, name: field.name, "aria-invalid": error ? true : undefined, "aria-describedby": errId, placeholder: field.placeholder };

    return (
      <div className={`field${full ? " field--full" : ""}${field.type === "json" ? " field--mono" : ""}${error ? " field--invalid" : ""}`} key={field.name}>
        <label htmlFor={idAttr}>
          {field.label}
          {field.required ? <span className="field__req" aria-hidden="true"> *</span> : null}
        </label>
        {field.type === "textarea" || field.type === "json" ? (
          <textarea {...common} rows={field.type === "json" ? 6 : field.rows || 4} value={String(value ?? "")} onChange={(e) => setValue(field.name, e.target.value)} spellCheck={field.type === "json" ? false : undefined} />
        ) : field.type === "select" || field.type === "release" ? (
          <select {...common} value={String(value ?? "")} onChange={(e) => setValue(field.name, e.target.value)}>
            {!field.required || field.type === "release" ? <option value="">{field.type === "release" ? "Choose a release…" : "— None —"}</option> : null}
            {field.type === "release"
              ? (releaseOptions || []).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)
              : (field.options || []).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        ) : (
          <input
            {...common}
            type={field.type === "number" ? "number" : field.type === "date" ? "date" : field.type === "datetime" ? "datetime-local" : "text"}
            value={String(value ?? "")}
            onChange={(e) => setValue(field.name, e.target.value)}
            maxLength={field.type === "number" || field.type === "date" || field.type === "datetime" ? undefined : field.max}
            step={field.type === "number" ? 1 : undefined}
          />
        )}
        {field.help ? <p className="field__help">{field.help}</p> : null}
        {error ? <p className="field__error" id={errId}>{error}</p> : null}
      </div>
    );
  }

  return (
    <form action={formAction} className="admin-form" noValidate>
      <input type="hidden" name="__resource" value={resourceKey} />
      <input type="hidden" name="__id" value={id || ""} />
      {state.error && !state.errors ? <div className="admin-alert admin-alert--error" role="alert">{state.error}</div> : null}
      {state.error && state.errors && Object.keys(state.errors).length > 0 ? <div className="admin-alert admin-alert--error" role="alert">{state.error}</div> : null}
      {state.ok && state.message ? <div className="admin-alert admin-alert--success" role="status">{state.message}</div> : null}
      <div className="admin-form__grid">
        {normalFields.slice(0, 2).map(renderField)}
        {imageFields.map((f) => (
          <ImageField key={f.name} field={f} value={String(values[f.name] ?? "")} onChange={(v) => setValue(f.name, v)} error={errors[f.name]} />
        ))}
        {normalFields.slice(2).map(renderField)}
      </div>
      <div className="admin-form__actions">
        <button type="submit" className="admin-btn admin-btn--primary" disabled={pending}>{pending ? "Saving…" : id ? "Save changes" : "Create & continue"}</button>
        {viewUrl ? <a href={viewUrl} target="_blank" rel="noreferrer" className="admin-btn admin-btn--ghost">View on site ↗</a> : null}
        <Link href={cancelHref} className="admin-link" style={{ marginLeft: "auto", fontSize: 13 }}>Back to list</Link>
      </div>
    </form>
  );
}
