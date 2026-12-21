"use server";

import { redirect } from "next/navigation";
import { db } from "@/server/db";
import { getAuthContext } from "@/server/auth/context";
import { hashToken } from "./invitations";

export async function acceptInvitationAction(
  formData: FormData,
): Promise<void> {
  const token = String(formData.get("token") ?? "");
  const { user } = await getAuthContext();
  const tokenHash = hashToken(token);

  const businessId = await db.$transaction(async (tx) => {
    const inv = await tx.staffInvitation.findUnique({
      where: { tokenHash },
      include: { business: { select: { status: true } } },
    });
    if (!inv || inv.business.status !== "ACTIVE") return null;

    const claimed = await tx.staffInvitation.updateMany({
      where: { id: inv.id, status: "PENDING", expiresAt: { gt: new Date() } },
      data: {
        status: "ACCEPTED",
        acceptedById: user.id,
        acceptedAt: new Date(),
      },
    });
    if (claimed.count === 0) return null;

    const existing = await tx.membership.findFirst({
      where: { userId: user.id, businessId: inv.businessId },
      select: { id: true, status: true },
    });

    let membershipId: string;
    if (!existing) {
      const displayName =
        [user.firstName, user.lastName].filter(Boolean).join(" ") || inv.label;
      const m = await tx.membership.create({
        data: {
          userId: user.id,
          businessId: inv.businessId,
          status: "ACTIVE",
          displayName,
        },
        select: { id: true },
      });
      membershipId = m.id;
    } else {
      membershipId = existing.id;
      if (existing.status === "DISABLED") {
        await tx.roleAssignment.deleteMany({ where: { membershipId } });
        await tx.membership.update({
          where: { id: membershipId },
          data: { status: "ACTIVE", disabledAt: null },
        });
      }
    }

    const has = await tx.roleAssignment.findFirst({
      where: {
        membershipId,
        businessId: inv.businessId,
        siteId: null,
        roleKey: inv.roleKey,
      },
      select: { id: true },
    });
    if (!has) {
      await tx.roleAssignment.create({
        data: {
          membershipId,
          businessId: inv.businessId,
          siteId: null,
          roleKey: inv.roleKey,
        },
      });
    }
    return inv.businessId;
  });

  if (!businessId) redirect(`/join/${token}`); // page will show "no longer valid" redirect(/b/${businessId}`);
}
