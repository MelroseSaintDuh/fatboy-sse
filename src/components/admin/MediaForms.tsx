"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { addMediaFromUrlAction, deleteMediaAction, type ActionState } from "@/app/admin/actions";

const initial: ActionState = { ok: false };

export function MediaUploadForm() {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [isError, setIsError] = useState(false);
  const [fileName, setFileName] = useState("");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const form = e.currentTarget;
    const fd = new FormData(form);
    const file = fd.get("file");
    if (!(file instanceof File) || file.size === 0) {
      setMsg("Choose an image file first.");
      setIsError(true);
      return;
    }
    if (file.size > 3 * 1024 * 1024) {
      setMsg("Images must be 3 MB or smaller.");
      setIsError(true);
      return;
    }
    setBusy(true);
    setMsg("Uploading…");
    setIsError(false);
    try {
      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const json = (await res.json().catch(() => ({}))) as { url?: string; error?: string; source?: string };
      if (!res.ok || !json.url) throw new Error(json.error || "Upload failed.");
      setMsg(json.source === "cloudinary" ? "Uploaded to Cloudinary. It is now in the library." : "Uploaded to the site media library (Postgres storage).");
      setIsError(false);
      form.reset();
      setFileName("");
      router.refresh();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "Upload failed.");
      setIsError(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form ref={formRef} onSubmit={onSubmit} className="upload-box" aria-label="Upload an image">
      <p className="admin-form__section" style={{ margin: 0, padding: 0, border: 0 }}>Upload an image</p>
      <div className="field">
        <label htmlFor="media-file">Image file (JPG, PNG, WebP or GIF · max 3 MB)</label>
        <input id="media-file" name="file" type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={(e) => setFileName(e.target.files?.[0]?.name || "")} />
      </div>
      <div className="field">
        <label htmlFor="media-alt">Alt text (describe the image for screen readers)</label>
        <input id="media-alt" name="alt" type="text" maxLength={240} placeholder="e.g. Fatboy SSE on stage at a club show" />
      </div>
      <input type="hidden" name="folder" value="library" />
      <button type="submit" className="admin-btn admin-btn--primary" disabled={busy}>{busy ? "Uploading…" : fileName ? "Upload image" : "Choose a file to upload"}</button>
      {msg ? <p className={`image-field__msg${isError ? " image-field__msg--error" : ""}`} role="status" aria-live="polite">{msg}</p> : null}
    </form>
  );
}

export function AddMediaUrlForm() {
  const router = useRouter();
  const [state, formAction, pending] = useActionState(addMediaFromUrlAction, initial);
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.ok) {
      formRef.current?.reset();
      router.refresh();
    }
  }, [state, router]);
  return (
    <form ref={formRef} action={formAction} className="upload-box" aria-label="Add an image from a URL">
      <p className="admin-form__section" style={{ margin: 0, padding: 0, border: 0 }}>Add from URL</p>
      {state.error ? <div className="admin-alert admin-alert--error" role="alert" style={{ margin: 0 }}>{state.error}</div> : null}
      {state.ok && state.message ? <div className="admin-alert admin-alert--success" role="status" style={{ margin: 0 }}>{state.message}</div> : null}
      <div className="field">
        <label htmlFor="media-url">https:// image URL</label>
        <input id="media-url" name="url" type="url" required maxLength={700} placeholder="https://res.cloudinary.com/…" />
      </div>
      <div className="field">
        <label htmlFor="media-url-alt">Alt text</label>
        <input id="media-url-alt" name="alt" type="text" maxLength={240} />
      </div>
      <input type="hidden" name="folder" value="links" />
      <button type="submit" className="admin-btn" disabled={pending}>{pending ? "Adding…" : "Add to library"}</button>
    </form>
  );
}

export function MediaDeleteButton({ id, label }: { id: string; label: string }) {
  return (
    <form
      action={deleteMediaAction}
      onSubmit={(e) => {
        if (!window.confirm(`Remove “${label}” from the media library? Any page still using its URL will keep the link, so check usages first.`)) e.preventDefault();
      }}
    >
      <input type="hidden" name="id" value={id} />
      <button type="submit" className="admin-btn admin-btn--sm admin-btn--danger">Remove</button>
    </form>
  );
}
