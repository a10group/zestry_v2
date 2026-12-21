import { Suspense } from "react";
import Link from "next/link";
import { db } from "@/server/db";
import { requirePermission } from "@/server/auth/guards";
import { rolesInvitableBy } from "@/modules/team/invitations";
import { revokeInvitationAction } from "@/modules/team/actions";
import { InviteForm } from "@/components/team/invite-form";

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
    <main className="mx-auto max-w-md space-y-4 p-6">
      <h1 className="text-xl font-semibold">Team</h1>
      <Suspense
        fallback={<p className="text-sm text-neutral-600">Loading team...</p>}
      >
        <TeamContent params={params} />
      </Suspense>
    </main>
  );
}

async function TeamContent({
  params,
}: {
  params: Promise<{ businessId: string }>;
}) {
  const { businessId } = await params;
  const { business, roleKeys } = await requirePermission(
    businessId,
    "team.manage",
  );

  const roles = rolesInvitableBy(roleKeys).map((k) => ({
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

      <Link href={`/b/${business.id}/admin`} className="text-sm underline">
        Back
      </Link>
    </>
  );
}
