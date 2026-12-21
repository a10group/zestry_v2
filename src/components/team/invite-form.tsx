"use client";

import * as React from "react";
import { useActionState } from "react";
import { createInvitationAction } from "@/modules/team/actions";

const field = "w-full rounded-lg border px-3 py-2";

export function InviteForm({
  businessId,
  roles,
}: {
  businessId: string;
  roles: { key: string; label: string }[];
}) {
  const [state, action, pending] = useActionState(createInvitationAction, null);
  const [copied, setCopied] = React.useState(false);

  async function copy() {
    if (!state?.link) return;
    try {
      await navigator.clipboard.writeText(state.link);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="space-y-3">
      <form action={action} className="space-y-3">
        <input type="hidden" name="businessId" value={businessId} />
        <input
          name="label"
          placeholder="Person's name"
          className={field}
          required
        />
        <select name="roleKey" className={field} defaultValue={roles[0]?.key}>
          {roles.map((r) => (
            <option key={r.key} value={r.key}>
              {r.label}
            </option>
          ))}
        </select>
        {state?.error && <p className="text-sm text-red-600">{state.error}</p>}
        <button
          disabled={pending}
          className="w-full rounded-lg bg-black px-3 py-2 text-white disabled:opacity-50"
        >
          {pending ? "Creating..." : "Create invite link"}
        </button>
      </form>

      {state?.link && (
        <div className="space-y-2 rounded-lg border p-3 text-sm">
          <p>
            Invite for {state.label}. Send this link (it is shown only once):
          </p>
          <p className="break-all rounded bg-neutral-100 p-2">{state.link}</p>
          <button
            type="button"
            onClick={copy}
            className="rounded-lg border px-3 py-1.5"
          >
            {copied ? "Copied" : "Copy link"}
          </button>
        </div>
      )}
    </div>
  );
}
