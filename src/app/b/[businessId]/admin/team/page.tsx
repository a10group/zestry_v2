import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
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

const cardClass =
  "rounded-2xl border border-[#1E312B] bg-[#111916] p-5 space-y-3";
const rowClass = "rounded-xl border border-[#243831] bg-[#0D1412] p-3.5";
const dangerBtnClass =
  "shrink-0 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-xs font-medium text-red-300 transition-colors hover:bg-red-500/20 hover:text-red-200";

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

      <main className="w-full max-w-2xl space-y-5 p-4 lg:p-6">
        <Suspense fallback={<TeamSkeleton />}>
          <TeamContent params={params} />
        </Suspense>
      </main>
    </>
  );
}

function TeamSkeleton() {
  return (
    <div className="animate-pulse space-y-4">
      <div className="h-36 rounded-2xl border border-[#1E312B] bg-[#111916]" />
      <div className="h-28 rounded-2xl border border-[#1E312B] bg-[#111916]" />
      <div className="h-44 rounded-2xl border border-[#1E312B] bg-[#111916]" />
    </div>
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
      <section className={cardClass}>
        <h2 className="text-sm font-semibold text-white">Invite someone</h2>
        <InviteForm businessId={business.id} roles={roles} />
      </section>

      <section className={cardClass}>
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-white">Waiting to join</h2>
          {pending.length > 0 && (
            <span className="rounded-md border border-[#243831] bg-[#0D1412] px-2 py-0.5 text-xs tabular-nums text-neutral-400">
              {pending.length}
            </span>
          )}
        </div>

        {pending.length === 0 ? (
          <p className="rounded-xl border border-dashed border-[#243831] bg-[#0D1412] p-4 text-center text-sm text-neutral-400">
            No pending invites.
          </p>
        ) : (
          <ul className="space-y-2">
            {pending.map((i) => (
              <li
                key={i.id}
                className={`${rowClass} flex items-center justify-between gap-3`}
              >
                <div className="min-w-0">
                  <p className="truncate font-medium text-white">{i.label}</p>
                  <p className="mt-0.5 text-xs text-neutral-400">
                    {LABELS[i.roleKey] ?? i.roleKey} · expires{" "}
                    {i.expiresAt.toLocaleDateString("en-GB")}
                  </p>
                </div>
                <form action={revokeInvitationAction}>
                  <input type="hidden" name="businessId" value={business.id} />
                  <input type="hidden" name="invitationId" value={i.id} />
                  <button className={dangerBtnClass}>Revoke</button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className={cardClass}>
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-white">Members</h2>
          <span className="rounded-md border border-[#243831] bg-[#0D1412] px-2 py-0.5 text-xs tabular-nums text-neutral-400">
            {members.length}
          </span>
        </div>

        <ul className="space-y-2">
          {members.map((m) => {
            const keys = m.roleAssignments
              .filter((r) => r.siteId === null)
              .map((r) => r.roleKey);
            const isMe = m.userId === user.id;
            const canManage =
              !isMe && !keys.some((k) => !allowedKeys.includes(k));
            return (
              <li key={m.id} className={`${rowClass} space-y-3`}>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate font-medium text-white">
                        {m.displayName}
                      </p>
                      {isMe && (
                        <span className="rounded-md bg-lime-400/15 px-1.5 py-0.5 text-[11px] font-medium text-lime-300">
                          You
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-neutral-400">
                      {primaryRoleLabel(keys)}
                    </p>
                  </div>
                </div>

                {canManage && (
                  <div className="flex items-center gap-2 border-t border-[#1E312B] pt-3">
                    <form
                      action={changeRoleAction}
                      className="flex min-w-0 flex-1 gap-2"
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
                        className="min-w-0 flex-1 rounded-lg border border-[#243831] bg-[#111916] px-3 py-1.5 text-xs text-white transition-colors focus:border-lime-400 focus:outline-none focus:ring-2 focus:ring-lime-400/20 [color-scheme:dark]"
                      >
                        {roles.map((r) => (
                          <option key={r.key} value={r.key}>
                            {r.label}
                          </option>
                        ))}
                      </select>
                      <button className="shrink-0 rounded-lg border border-[#2C453C] bg-[#15221D] px-3 py-1.5 text-xs font-medium text-white transition-colors hover:border-lime-400/50 hover:text-lime-300">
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
                      <button className={dangerBtnClass}>Disable</button>
                    </form>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      <div className="pt-1 lg:hidden">
        <Link
          href={`/b/${business.id}/admin`}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-400 transition-colors hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Admin
        </Link>
      </div>
    </>
  );
}
