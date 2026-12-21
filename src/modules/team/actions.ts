"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/server/db";
import { requirePermission } from "@/server/auth/guards";
import { newToken, inviteExpiry, rolesInvitableBy } from "./invitations";

export type InviteState = {
  error?: string;
  link?: string;
  label?: string;
} | null;

const schema = z.object({
  label: z
    .string()
    .trim()
    .min(2, "Enter the person's name.")
    .max(60, "That name is too long."),
  roleKey: z.string(),
});

export async function createInvitationAction(
  _prev: InviteState,
  formData: FormData,
): Promise<InviteState> {
  const businessId = String(formData.get("businessId") ?? "");
  const { business, user, roleKeys } = await requirePermission(
    businessId,
    "team.manage",
  );

  const parsed = schema.safeParse({
    label: formData.get("label"),
    roleKey: formData.get("roleKey"),
  });
  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Please check the form.",
    };
  }
  const d = parsed.data;

  const allowed = rolesInvitableBy(roleKeys) as string[];
  if (!allowed.includes(d.roleKey))
    return { error: "You can't invite that role." };

  const { token, tokenHash } = newToken();
  await db.staffInvitation.create({
    data: {
      businessId: business.id,
      roleKey: d.roleKey,
      label: d.label,
      tokenHash,
      expiresAt: inviteExpiry(),
      invitedById: user.id,
    },
  });

  revalidatePath(`/b/${business.id}/admin/team`);
  const base = process.env.NEXT_PUBLIC_APP_URL ?? "https://app.zestry-pos.com";
  return { link: `${base}/join/${token}`, label: d.label };
}

export async function revokeInvitationAction(
  formData: FormData,
): Promise<void> {
  const businessId = String(formData.get("businessId") ?? "");
  const invitationId = String(formData.get("invitationId") ?? "");
  const { business, roleKeys } = await requirePermission(
    businessId,
    "team.manage",
  );

  const allowed = rolesInvitableBy(roleKeys) as string[];
  // Scoped to this business, still pending, and a role this person may manage.
  await db.staffInvitation.updateMany({
    where: {
      id: invitationId,
      businessId: business.id,
      status: "PENDING",
      roleKey: { in: allowed },
    },
    data: { status: "REVOKED" },
  });
  revalidatePath(`/b/${business.id}/admin/team`);
}
