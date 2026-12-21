import { Area, canAccess, homeAreaFor } from "@/modules/authorization/access";
import { requireBusinessContext } from "@/server/auth/context";
import { notFound, redirect } from "next/navigation";
import { can, Permission } from "@/modules/authorization/permissions";

// Use this on every page and server action that does something specific.
// requireArea is only for choosing a workspace
export async function requireArea(businessId: string, area: Area) {
  const ctx = await requireBusinessContext(businessId);
  if (ctx.business.status === "ONBOARDING")
    redirect(`/onboarding/${businessId}`);

  if (!canAccess(ctx.roleKeys, area)) {
    const home = homeAreaFor(ctx.roleKeys);
    if (!home) notFound();
    redirect(`/b/${businessId}/${home}`);
  }
  return ctx;
}

export async function requirePermission(
  businessId: string,
  permission: Permission,
) {
  const ctx = await requireBusinessContext(businessId);
  if (ctx.business.status === "ONBOARDING")
    redirect(`/onboarding/${businessId}`);

  if (!can(ctx.roleKeys, permission)) {
    const home = homeAreaFor(ctx.roleKeys);
    if (!home) notFound();
    redirect(`/b/${businessId}/${home}`);
  }
  return ctx;
}
