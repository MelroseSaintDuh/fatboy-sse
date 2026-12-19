"use client";

import { deleteResourceAction } from "@/app/admin/actions";

export function DeleteButton({ resourceKey, id, label, small }: { resourceKey: string; id: string; label: string; small?: boolean }) {
  return (
    <form
      action={deleteResourceAction}
      onSubmit={(e) => {
        if (!window.confirm(`Delete “${label}”? This cannot be undone.`)) e.preventDefault();
      }}
    >
      <input type="hidden" name="resource" value={resourceKey} />
      <input type="hidden" name="id" value={id} />
      <button type="submit" className={`admin-btn admin-btn--danger${small ? " admin-btn--sm" : ""}`}>Delete</button>
    </form>
  );
}
