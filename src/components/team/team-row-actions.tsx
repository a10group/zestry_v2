"use client";

import * as React from "react";
import { useActionState, useEffect, useRef, useState } from "react";
import { Loader2, AlertTriangle } from "lucide-react";
import { toast } from "sonner"; // Swap with your toast hook if different
import { revokeInvitationAction } from "@/modules/team/actions";
import {
  changeRoleAction,
  disableMemberAction,
} from "@/modules/team/member-actions";

type RoleOption = { key: string; label: string };
type ActionResult =
  { ok: true; ts: number } | { error: string; ts: number } | null;

const dangerBtnClass =
  "inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-red-500/30 bg-red-500/10 px-3.5 text-xs font-medium text-red-300 transition-colors hover:bg-red-500/20 hover:text-red-200 disabled:opacity-50";

function ConfirmModal({
  open,
  title,
  description,
  confirmLabel,
  pending,
  onCancel,
  onConfirm,
}: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  pending: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onCancel={onCancel}
      onClick={(e) => {
        if (e.target === e.currentTarget && !pending) onCancel();
      }}
      className="m-auto w-full max-w-sm rounded-2xl border border-[#1E312B] bg-[#111916] p-6 text-white shadow-2xl shadow-black/60 backdrop:bg-black/60"
    >
      <div className="flex items-start gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-red-500/10 text-red-400">
          <AlertTriangle className="h-4 w-4" />
        </div>
        <div className="space-y-1">
          <h3 className="text-base font-semibold text-white">{title}</h3>
          <p className="text-xs leading-relaxed text-neutral-400">
            {description}
          </p>
        </div>
      </div>

      <div className="mt-6 flex justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          disabled={pending}
          className="min-h-10 rounded-lg border border-[#243831] bg-[#0D1412] px-4 text-xs font-medium text-neutral-300 transition-colors hover:border-[#325045] hover:text-white disabled:opacity-50"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={pending}
          className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-red-500 px-4 text-xs font-semibold text-white transition-colors hover:bg-red-400 disabled:opacity-50"
        >
          {pending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
          {confirmLabel}
        </button>
      </div>
    </dialog>
  );
}

export function RevokeInviteButton({
  businessId,
  invitationId,
  label,
}: {
  businessId: string;
  invitationId: string;
  label: string;
}) {
  const [open, setOpen] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  const [state, action, pending] = useActionState<ActionResult, FormData>(
    async (_prev, formData) => {
      try {
        await revokeInvitationAction(formData);
        return { ok: true, ts: Date.now() };
      } catch {
        return {
          error: "Could not revoke invite. Please try again.",
          ts: Date.now(),
        };
      }
    },
    null,
  );

  useEffect(() => {
    if (!state) return;
    if ("error" in state) {
      toast.error(state.error);
    } else {
      toast.success(`Invite revoked for ${label}`);
      setOpen(false);
    }
  }, [state, label]);

  return (
    <>
      <form ref={formRef} action={action}>
        <input type="hidden" name="businessId" value={businessId} />
        <input type="hidden" name="invitationId" value={invitationId} />
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label={`Revoke invite for ${label}`}
          className={dangerBtnClass}
        >
          Revoke
        </button>
      </form>

      <ConfirmModal
        open={open}
        title="Revoke invitation?"
        description={`The invite link for ${label} will stop working immediately.`}
        confirmLabel={pending ? "Revoking..." : "Revoke invite"}
        pending={pending}
        onCancel={() => setOpen(false)}
        onConfirm={() => formRef.current?.requestSubmit()}
      />
    </>
  );
}

export function MemberRowActions({
  businessId,
  membershipId,
  displayName,
  currentRole,
  roles,
}: {
  businessId: string;
  membershipId: string;
  displayName: string;
  currentRole: string;
  roles: RoleOption[];
}) {
  const [selectedRole, setSelectedRole] = useState(currentRole);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const disableFormRef = useRef<HTMLFormElement>(null);

  const [roleState, roleAction, rolePending] = useActionState<
    ActionResult,
    FormData
  >(async (_prev, formData) => {
    try {
      await changeRoleAction(formData);
      return { ok: true, ts: Date.now() };
    } catch {
      return {
        error: "Could not update role. Please try again.",
        ts: Date.now(),
      };
    }
  }, null);

  const [disableState, disableAction, disablePending] = useActionState<
    ActionResult,
    FormData
  >(async (_prev, formData) => {
    try {
      await disableMemberAction(formData);
      return { ok: true, ts: Date.now() };
    } catch {
      return {
        error: "Could not disable member. Please try again.",
        ts: Date.now(),
      };
    }
  }, null);

  const isDirty = selectedRole !== currentRole;

  useEffect(() => {
    if (!roleState) return;
    if ("error" in roleState) {
      toast.error(roleState.error);
    } else {
      const label =
        roles.find((r) => r.key === selectedRole)?.label ?? selectedRole;
      toast.success(`Updated ${displayName} to ${label}`);
    }
  }, [roleState]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!disableState) return;
    if ("error" in disableState) {
      toast.error(disableState.error);
    } else {
      toast.success(`${displayName} has been disabled`);
      setConfirmOpen(false);
    }
  }, [disableState, displayName]);

  return (
    <div className="flex flex-wrap items-center gap-2 border-t border-[#1E312B] pt-3">
      <form action={roleAction} className="flex min-w-0 flex-1 gap-2">
        <input type="hidden" name="businessId" value={businessId} />
        <input type="hidden" name="membershipId" value={membershipId} />
        <select
          name="roleKey"
          value={selectedRole}
          onChange={(e) => setSelectedRole(e.target.value)}
          aria-label={`Role for ${displayName}`}
          className="min-h-10 min-w-0 flex-1 rounded-lg border border-[#243831] bg-[#111916] px-3 text-xs text-white transition-colors focus:border-lime-400 focus:outline-none focus:ring-2 focus:ring-lime-400/20 [color-scheme:dark]"
        >
          {roles.map((r) => (
            <option key={r.key} value={r.key}>
              {r.label}
            </option>
          ))}
        </select>
        <button
          disabled={!isDirty || rolePending}
          aria-label={`Save role for ${displayName}`}
          className="inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-[#2C453C] bg-[#15221D] px-3.5 text-xs font-medium text-white transition-colors hover:border-lime-400/50 hover:text-lime-300 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {rolePending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
          {rolePending ? "Saving..." : "Save"}
        </button>
      </form>

      <form ref={disableFormRef} action={disableAction}>
        <input type="hidden" name="businessId" value={businessId} />
        <input type="hidden" name="membershipId" value={membershipId} />
        <button
          type="button"
          onClick={() => setConfirmOpen(true)}
          aria-label={`Disable ${displayName}`}
          className={dangerBtnClass}
        >
          Disable
        </button>
      </form>

      <ConfirmModal
        open={confirmOpen}
        title={`Disable ${displayName}?`}
        description="They will lose access to this workspace immediately and won't be able to sign in."
        confirmLabel={disablePending ? "Disabling..." : "Disable member"}
        pending={disablePending}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={() => disableFormRef.current?.requestSubmit()}
      />
    </div>
  );
}
