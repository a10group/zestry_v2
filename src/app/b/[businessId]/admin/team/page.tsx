import { Suspense } from "react";
import Link from "next/link";
import { db } from "@/server/db";
import { requirePermission } from "@/server/auth/guards";
import { rolesInvitableBy } from "@/modules/team/invitations";
import { revokeInvitationAction } from "@/modules/team/actions";
import { InviteForm } from "@/components/team/invite-form";
import { primaryRoleLabel } from "@/modules/authorization/roles";
import {
  changeRoleAction,
  disableMemberAction,
} from "@/modules/team/member-actions";
import { PageHeader } from "@/components/shell/page-header";

const LABELS: Record<string, string> = {
  MANAGER: "Manager",
  CASHIER: "Cashier",
};

export default function TeamPage({
  params,
}: {
  params: Promise<{ businessId: string }>;
}) {
  return (
    <>
      <Suspense
        fallback={<PageHeader crumbs={[{ label: "Admin" }]} title="Team" />}
      >
        <TeamHeader params={params} />
      </Suspense>

      <main className="mx-auto max-w-md space-y-4 p-6">
        <Suspense
          fallback={<p className="text-sm text-neutral-600">Loading team...</p>}
        >
          <TeamContent params={params} />
        </Suspense>
      </main>
    </>
  );
}

async function TeamHeader({
  params,
}: {
  params: Promise<{ businessId: string }>;
}) {
  const { businessId } = await params;
  const { business } = await requirePermission(businessId, "team.manage");

  return (
    <PageHeader
      crumbs={[
        { label: business.name, href: `/b/${business.id}` },
        { label: "Admin", href: `/b/${business.id}/admin` },
      ]}
      title="Team"
    />
  );
}

async function TeamContent({
  params,
}: {
  params: Promise<{ businessId: string }>;
}) {
  const { businessId } = await params;
  const { business, user, roleKeys } = await requirePermission(
    businessId,
    "team.manage",
  );

  const isRole = (k: string): k is "MANAGER" | "CASHIER" =>
    k === "MANAGER" || k === "CASHIER";

  const roles = rolesInvitableBy(roleKeys)
    .filter(isRole)
    .map((k) => ({
      key: k,
      label: LABELS[k] ?? k,
    }));

  const pending = await db.staffInvitation.findMany({
    where: {
      businessId: business.id,
      status: "PENDING",
      expiresAt: { gt: new Date() },
    },
    orderBy: { createdAt: "desc" },
    take: 50,
    select: { id: true, label: true, roleKey: true, expiresAt: true },
  });

  const members = await db.membership.findMany({
    where: { businessId: business.id, status: "ACTIVE" },
    orderBy: { createdAt: "asc" },
    take: 100,
    select: {
      id: true,
      userId: true,
      displayName: true,
      roleAssignments: { select: { roleKey: true, siteId: true } },
    },
  });
  const allowedKeys: string[] = roles.map((r) => r.key);

  return (
    <>
      <section className="space-y-2">
        <h2 className="font-medium">Invite someone</h2>
        <InviteForm businessId={business.id} roles={roles} />
      </section>

      <section className="space-y-2">
        <h2 className="font-medium">Waiting to join</h2>
        {pending.length === 0 && (
          <p className="text-sm text-neutral-600">No pending invites.</p>
        )}
        <ul className="space-y-2">
          {pending.map((i) => (
            <li
              key={i.id}
              className="flex items-center justify-between rounded-lg border p-3"
            >
              <div>
                <p className="font-medium">{i.label}</p>
                <p className="text-sm text-neutral-600">
                  {LABELS[i.roleKey] ?? i.roleKey} · expires{" "}
                  {i.expiresAt.toLocaleDateString("en-GB")}
                </p>
              </div>
              <form action={revokeInvitationAction}>
                <input type="hidden" name="businessId" value={business.id} />
                <input type="hidden" name="invitationId" value={i.id} />
                <button className="rounded-lg border border-red-300 px-3 py-1.5 text-sm text-red-700">
                  Revoke
                </button>
              </form>
            </li>
          ))}
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="font-medium">Members</h2>
        <ul className="space-y-2">
          {members.map((m) => {
            const keys = m.roleAssignments
              .filter((r) => r.siteId === null)
              .map((r) => r.roleKey);
            const isMe = m.userId === user.id;
            const canManage =
              !isMe && !keys.some((k) => !allowedKeys.includes(k));
            return (
              <li key={m.id} className="space-y-2 rounded-lg border p-3">
                <div>
                  <p className="font-medium">
                    {m.displayName}
                    {isMe && " (you)"}
                  </p>
                  <p className="text-sm text-neutral-600">
                    {primaryRoleLabel(keys)}
                  </p>
                </div>
                {canManage && (
                  <div className="flex gap-2">
                    <form
                      action={changeRoleAction}
                      className="flex flex-1 gap-2"
                    >
                      <input
                        type="hidden"
                        name="businessId"
                        value={business.id}
                      />
                      <input type="hidden" name="membershipId" value={m.id} />
                      <select
                        name="roleKey"
                        defaultValue={keys[0]}
                        className="min-w-0 flex-1 rounded-lg border px-3 py-1.5 text-sm"
                      >
                        {roles.map((r) => (
                          <option key={r.key} value={r.key}>
                            {r.label}
                          </option>
                        ))}
                      </select>
                      <button className="rounded-lg border px-3 py-1.5 text-sm">
                        Save
                      </button>
                    </form>
                    <form action={disableMemberAction}>
                      <input
                        type="hidden"
                        name="businessId"
                        value={business.id}
                      />
                      <input type="hidden" name="membershipId" value={m.id} />
                      <button className="rounded-lg border border-red-300 px-3 py-1.5 text-sm text-red-700">
                        Disable
                      </button>
                    </form>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      <Link
        href={`/b/${business.id}/admin`}
        className="text-sm underline lg:hidden"
      >
        Back
      </Link>
    </>
  );
}
