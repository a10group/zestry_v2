import { Suspense } from "react";
import Link from "next/link";
import { db } from "@/server/db";
import { getSignedInSubject } from "@/server/auth/identity";
import { hashToken } from "@/modules/team/invitations";
import { acceptInvitationAction } from "@/modules/team/accept";
import { getAuthContext } from "@/server/auth/context";
import { redirect } from "next/navigation";

const LABELS: Record<string, string> = {
  MANAGER: "Manager",
  CASHIER: "Cashier",
};

export default function JoinPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  return (
    <Suspense fallback={<JoinPageSkeleton />}>
      <JoinPageContent params={params} />
    </Suspense>
  );
}

async function JoinPageContent({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const inv = await db.staffInvitation.findUnique({
    where: { tokenHash: hashToken(token) },
    select: {
      status: true,
      expiresAt: true,
      roleKey: true,
      label: true,
      businessId: true,
      acceptedById: true,
      business: { select: { name: true, status: true } },
    },
  });

  if (
    inv?.status === "ACCEPTED" &&
    inv.acceptedById &&
    (await getSignedInSubject())
  ) {
    const { user } = await getAuthContext();
    if (user.id === inv.acceptedById) redirect(`/b/${inv.businessId}`);
  }

  const valid =
    inv &&
    inv.status === "PENDING" &&
    inv.expiresAt > new Date() &&
    inv.business.status === "ACTIVE";

  if (!valid) {
    return (
      <main className="mx-auto max-w-md space-y-3 p-6">
        <h1 className="text-xl font-semibold">
          This invite is no longer valid
        </h1>
        <p className="text-sm text-neutral-600">
          It may have expired, been used, or been cancelled. Ask the business to
          send a new one.
        </p>
        <Link href="/hub" className="text-sm underline">
          Go to your businesses
        </Link>
      </main>
    );
  }

  const signedIn = (await getSignedInSubject()) !== null;
  const next = encodeURIComponent(`/join/${token}`);
  const role = LABELS[inv.roleKey] ?? inv.roleKey;

  return (
    <main className="mx-auto max-w-md space-y-4 p-6">
      <h1 className="text-xl font-semibold">Join {inv.business.name}</h1>
      <p className="text-sm text-neutral-600">
        You have been invited, {inv.label}, to join as {role}.
      </p>

      {signedIn ? (
        <form action={acceptInvitationAction}>
          <input type="hidden" name="token" value={token} />
          <button className="w-full rounded-lg bg-black px-3 py-2 text-white">
            Accept and join
          </button>
        </form>
      ) : (
        <div className="space-y-2">
          <Link
            href={`/sign-up?next=${next}`}
            className="block rounded-lg bg-black px-3 py-2 text-center text-white"
          >
            Create an account
          </Link>
          <Link
            href={`/sign-in?next=${next}`}
            className="block rounded-lg border px-3 py-2 text-center"
          >
            I already have an account
          </Link>
        </div>
      )}
    </main>
  );
}

function JoinPageSkeleton() {
  return (
    <main className="mx-auto max-w-md space-y-4 p-6 animate-pulse">
      <div className="h-7 w-48 rounded bg-neutral-200" />
      <div className="h-4 w-full rounded bg-neutral-200" />
      <div className="h-10 w-full rounded-lg bg-neutral-200" />
    </main>
  );
}
