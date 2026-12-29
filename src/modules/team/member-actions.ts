"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/server/db";
import { requirePermission } from "@/server/auth/guards";
import { rolesInvitableBy } from "./invitations";

type Tx = Parameters<Parameters<typeof db.$transaction>[0]>[0];

// Returns the membership only if this actor is allowed to manage it.
async function manageable(
  tx: Tx,
  businessId: string,
  membershipId: string,
  actorUserId: string,
  actorRoleKeys: string[],
) {
  const allowed = rolesInvitableBy(actorRoleKeys) as string[];
  const m = await tx.membership.findFirst({
    where: { id: membershipId, businessId, status: "ACTIVE" },
    select: {
      id: true,
      userId: true,
      roleAssignments: { select: { roleKey: true, siteId: true } },
    },
  });
  if (!m || m.userId === actorUserId) return null;
  const keys = m.roleAssignments
    .filter((r) => r.siteId === null)
    .map((r) => r.roleKey);
  if (keys.some((k) => !allowed.includes(k))) return null; // owners, or above the actor's level
  return m;
}

export async function changeRoleAction(formData: FormData): Promise<void> {
  const businessId = String(formData.get("businessId") ?? "");
  const membershipId = String(formData.get("membershipId") ?? "");
  const roleKey = String(formData.get("roleKey") ?? "");
  const { business, user, roleKeys } = await requirePermission(
    businessId,
    "team.manage",
  );

  if (!(rolesInvitableBy(roleKeys) as string[]).includes(roleKey)) return;

  await db.$transaction(async (tx) => {
    const m = await manageable(
      tx,
      business.id,
      membershipId,
      user.id,
      roleKeys,
    );
    if (!m) return;
    await tx.roleAssignment.deleteMany({
      where: { membershipId: m.id, businessId: business.id, siteId: null },
    });
    await tx.roleAssignment.create({
      data: {
        membershipId: m.id,
        businessId: business.id,
        siteId: null,
        roleKey,
      },
    });
  });
  revalidatePath(`/b/${business.id}/admin/team`);
}

export async function disableMemberAction(formData: FormData): Promise<void> {
  const businessId = String(formData.get("businessId") ?? "");
  const membershipId = String(formData.get("membershipId") ?? "");
  const { business, user, roleKeys } = await requirePermission(
    businessId,
    "team.manage",
  );

  await db.$transaction(async (tx) => {
    const m = await manageable(
      tx,
      business.id,
      membershipId,
      user.id,
      roleKeys,
    );
    if (!m) return;
    await tx.membership.update({
      where: { id: m.id },
      data: { status: "DISABLED", disabledAt: new Date() },
    });
  });
  revalidatePath(`/b/${business.id}/admin/team`);
}
