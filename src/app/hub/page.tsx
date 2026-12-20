import type { Metadata } from "next";
import { getAuthContext } from "@/server/auth/context";
import { Suspense } from "react";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { redirect } from "next/navigation";
import { primaryRoleLabel } from "@/modules/authorization/roles";
import Link from "next/link";
import { connection } from "next/server";
import { daysUntilArchive } from "@/modules/businesses/onboarding-policy";
import { Plus, ArrowUpRight, Wrench, AlertTriangle } from "lucide-react";

export const metadata: Metadata = {
  title: "Select Workspace | Zestry",
  description: "Choose a Zestry business workspace or register a new one.",
  robots: { index: false, follow: false },
};

async function HubContent({
  searchParams,
}: {
  searchParams: Promise<{ all?: string }>;
}) {
  await connection();
  const { user, memberships } = await getAuthContext();
  const { all } = await searchParams;

  if (
    memberships.length === 1 &&
    memberships[0].business.status === "ACTIVE" &&
    !all
  ) {
    redirect(`/b/${memberships[0].business.id}`);
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-lg flex-col justify-center px-4 py-10 font-sans text-white">
      <div className="rounded-2xl border border-[#1E312B] bg-[#111916] p-6 shadow-2xl shadow-black/40 sm:p-7">
        {/* Top bar */}
        <div className="mb-6 flex items-center justify-between gap-3 border-b border-[#1E312B] pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-lime-400 text-sm font-bold text-[#0B0F0E]">
              Z
            </div>
            <div>
              <p className="text-sm font-semibold leading-tight text-white">
                Zestry
              </p>
              <p className="text-xs text-neutral-400">
                Hello, {user.firstName}
              </p>
            </div>
          </div>
          <SignOutButton />
        </div>

        <div className="mb-5">
          <h1 className="text-xl font-semibold tracking-tight text-white">
            Where would you like to work today?
          </h1>
          <p className="mt-1 text-xs text-neutral-400">
            Select a workspace to open POS, inventory, or credit ledgers.
          </p>
        </div>

        {memberships.length === 0 && (
          <div className="mb-4 rounded-xl border border-[#1E312B] bg-[#0D1412] p-4 text-center text-sm text-neutral-400">
            You don&apos;t have a business workspace yet.
          </div>
        )}

        <ul className="space-y-2.5">
          {memberships.map((m) => {
            const setup = m.business.status === "ONBOARDING";
            const left = setup ? daysUntilArchive(m.business.updatedAt) : null;
            const urgent = left !== null && left <= 3;

            return (
              <li
                key={m.id}
                className={`flex items-center justify-between gap-3 rounded-xl border p-4 transition-colors ${
                  urgent
                    ? "border-amber-500/40 bg-[#141712]"
                    : "border-[#243831] bg-[#0D1412] hover:border-[#325045]"
                }`}
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate font-medium text-white">
                      {m.business.name}
                    </p>
                    <span className="rounded-md border border-[#243831] bg-[#15221D] px-2 py-0.5 text-[11px] font-medium text-neutral-300">
                      {primaryRoleLabel(
                        m.roleAssignments.map((r) => r.roleKey),
                      )}
                    </span>
                  </div>

                  {setup && (
                    <p
                      className={`mt-1.5 flex items-center gap-1.5 text-xs ${
                        urgent ? "text-amber-300" : "text-neutral-400"
                      }`}
                    >
                      {urgent ? (
                        <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                      ) : (
                        <Wrench className="h-3.5 w-3.5 shrink-0 text-neutral-500" />
                      )}
                      <span>
                        Setup not finished
                        {left !== null &&
                          ` · Removed in ${left} day${left === 1 ? "" : "s"}`}
                      </span>
                    </p>
                  )}
                </div>

                <Link
                  href={
                    setup
                      ? `/onboarding/${m.business.id}`
                      : `/b/${m.business.id}`
                  }
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                    setup
                      ? "border border-lime-400/50 bg-lime-400/10 text-lime-300 hover:bg-lime-400/20"
                      : "bg-lime-400 text-[#0B0F0E] hover:bg-lime-300"
                  }`}
                >
                  {setup ? "Continue setup" : "Open"}
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </li>
            );
          })}
        </ul>

        <Link
          href="/onboarding/new"
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-[#2C453C] bg-transparent px-4 py-3 text-sm font-medium text-neutral-300 transition-colors hover:border-lime-400/60 hover:text-lime-300"
        >
          <Plus className="h-4 w-4" />
          Register a new business
        </Link>
      </div>
    </main>
  );
}

function HubSkeleton() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-lg flex-col justify-center px-4 py-10">
      <div className="animate-pulse rounded-2xl border border-[#1E312B] bg-[#111916] p-7 space-y-4">
        <div className="h-8 w-40 rounded-lg bg-[#1A2823]" />
        <div className="h-6 w-64 rounded-lg bg-[#1A2823]" />
        <div className="h-20 w-full rounded-xl bg-[#0D1412]" />
        <div className="h-12 w-full rounded-xl bg-[#0D1412]" />
      </div>
    </main>
  );
}

export default function HubPage({
  searchParams,
}: {
  searchParams: Promise<{ all?: string }>;
}) {
  return (
    <Suspense fallback={<HubSkeleton />}>
      <HubContent searchParams={searchParams} />
    </Suspense>
  );
}
