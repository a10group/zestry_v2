"use client";

import * as React from "react";
import { useActionState, useEffect } from "react";
import { Check, Copy, Loader2 } from "lucide-react";
import { toast } from "sonner"; // Swap with your toast hook if different
import { createInvitationAction } from "@/modules/team/actions";

const fieldClass =
  "min-h-10 w-full rounded-lg border border-[#243831] bg-[#0D1412] px-3.5 py-2.5 text-sm text-white placeholder:text-neutral-500 transition-colors focus:border-lime-400 focus:outline-none focus:ring-2 focus:ring-lime-400/20 [color-scheme:dark]";

export function InviteForm({
  businessId,
  roles,
}: {
  businessId: string;
  roles: { key: string; label: string }[];
}) {
  const [state, action, pending] = useActionState(createInvitationAction, null);
  const [copied, setCopied] = React.useState(false);

  useEffect(() => {
    if (state?.link) {
      toast.success(`Invite link created for ${state.label}`);
      setCopied(false);
    }
  }, [state?.link, state?.label]);

  async function copy() {
    if (!state?.link) return;
    try {
      await navigator.clipboard.writeText(state.link);
      setCopied(true);
      toast.success("Invite link copied to clipboard");
    } catch {
      setCopied(false);
      toast.error("Could not copy link. Please copy it manually.");
    }
  }

  return (
    <div className="space-y-4">
      <form action={action} className="space-y-3">
        <input type="hidden" name="businessId" value={businessId} />

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <input
            name="label"
            placeholder="Person's name"
            aria-label="Person's name"
            className={`${fieldClass} sm:col-span-2`}
            required
          />
          <select
            name="roleKey"
            aria-label="Role"
            className={fieldClass}
            defaultValue={roles[0]?.key}
          >
            {roles.map((r) => (
              <option key={r.key} value={r.key}>
                {r.label}
              </option>
            ))}
          </select>
        </div>

        {state?.error && (
          <div
            role="alert"
            className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300"
          >
            {state.error}
          </div>
        )}

        <button
          disabled={pending}
          className="flex min-h-10 w-full items-center justify-center gap-2 rounded-lg bg-lime-400 px-4 py-2.5 text-sm font-semibold text-[#0B0F0E] transition-colors hover:bg-lime-300 disabled:opacity-50 sm:w-auto"
        >
          {pending && <Loader2 className="h-4 w-4 animate-spin" />}
          {pending ? "Creating..." : "Create invite link"}
        </button>
      </form>

      {state?.link && (
        <div className="space-y-2.5 rounded-xl border border-lime-400/30 bg-[#0D1412] p-4">
          <p className="text-xs text-neutral-300">
            Invite for{" "}
            <strong className="font-semibold text-white">{state.label}</strong>.
            Send this link now—it is shown only once.
          </p>
          <p className="select-all break-all rounded-lg border border-[#243831] bg-[#111916] p-2.5 font-mono text-xs text-lime-300">
            {state.link}
          </p>
          <button
            type="button"
            onClick={copy}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-[#2C453C] bg-[#15221D] px-3.5 text-xs font-medium text-white transition-colors hover:border-lime-400/50 hover:text-lime-300"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-lime-400" />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                Copy link
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
}
