import type { Metadata } from "next";
import { requireBusinessContext } from "@/server/auth/context";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2 } from "lucide-react";
import { LocationTaxForm } from "@/components/onboarding/location-tax-form";
import { finishOnboardingAction } from "@/modules/businesses/actions";
import { connection } from "next/server";
import { db } from "@/server/db";
import { ProductForm } from "@/components/products/product-form";

export const metadata: Metadata = {
  title: "Business Setup | Zestry",
  description:
    "Configure your location, tax settings, and initial catalog in Zestry.",
  robots: { index: false, follow: false },
};

async function OnboardingPageContent({
  params,
}: {
  params: Promise<{ businessId: string }>;
}) {
  await connection();
  const { businessId } = await params;
  const { business, roleKeys } = await requireBusinessContext(businessId);

  if (!roleKeys.includes("OWNER")) redirect("/hub");
  if (business.status === "ACTIVE") redirect(`/b/${business.id}`);

  if (business.onboardingStep === "PRODUCT_SETUP") {
    const restaurant = business.vertical === "RESTAURANT";
    const [items, cats, biz] = await Promise.all([
      db.product.findMany({
        where: { businessId: business.id, isActive: true },
        orderBy: { createdAt: "asc" },
        take: 50,
        select: { id: true, name: true, price: true },
      }),
      db.productCategory.findMany({
        where: { businessId: business.id, isActive: true },
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
        select: { name: true },
      }),
      db.business.findUnique({
        where: { id: business.id },
        select: { currency: true },
      }),
    ]);

    return (
      <main className="flex min-h-screen items-center justify-center bg-[#0B0F0E] px-4 py-8 font-sans text-white">
        <div className="w-full max-w-lg rounded-2xl border border-[#1E312B] bg-[#111916] p-7 shadow-2xl shadow-black/40">
          {/* Header & Wordmark */}
          <div className="mb-6 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-lime-400 text-sm font-bold text-[#0B0F0E]">
                Z
              </div>
              <span className="text-lg font-semibold tracking-tight text-white">
                Zestry
              </span>
            </div>
            <span className="text-xs font-medium text-neutral-400">
              Step 3 of 3
            </span>
          </div>

          {/* Segmented Progress Bar */}
          <div className="mb-6 grid grid-cols-3 gap-1.5" aria-hidden="true">
            <div className="h-1 rounded-full bg-lime-400" />
            <div className="h-1 rounded-full bg-lime-400" />
            <div className="h-1 rounded-full bg-lime-400" />
          </div>

          <div className="mb-5">
            <h1 className="text-xl font-semibold text-white">
              {restaurant
                ? "Add your first menu item"
                : "Add your first product"}
            </h1>
            <p className="mt-1 text-sm text-neutral-400">
              You can add more later, and import many at once when that is
              ready.
            </p>
          </div>

          {items.length > 0 && (
            <div className="mb-5 rounded-xl border border-[#243831] bg-[#0D1412] p-3.5">
              <div className="mb-2 flex items-center gap-1.5 text-xs font-medium text-lime-400">
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Added ({items.length})</span>
              </div>
              <ul className="space-y-1.5 text-sm">
                {items.map((i) => (
                  <li
                    key={i.id}
                    className="flex items-center justify-between gap-3 text-neutral-200"
                  >
                    <span className="truncate">{i.name}</span>
                    <span className="shrink-0 tabular-nums text-neutral-400">
                      {biz?.currency} {i.price.toFixed(2)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <ProductForm
            businessId={businessId}
            vertical={business.vertical}
            categories={cats.map((c) => c.name)}
            mode="onboarding"
          />

          <form action={finishOnboardingAction} className="mt-4">
            <input type="hidden" name="businessId" value={business.id} />
            <button
              className={
                items.length > 0
                  ? "w-full rounded-lg bg-lime-400 px-4 py-3 text-sm font-semibold text-[#0B0F0E] transition-colors hover:bg-lime-300"
                  : "w-full rounded-lg border border-[#243831] bg-[#0D1412] px-4 py-3 text-sm font-medium text-neutral-300 transition-colors hover:border-[#325045] hover:text-white"
              }
            >
              {items.length > 0 ? "Finish setup" : "Skip for now"}
            </button>
          </form>

          <p className="mt-4 text-center text-xs">
            <Link
              href="/hub?all=1"
              className="inline-flex items-center gap-1 font-medium text-neutral-400 transition-colors hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to hub
            </Link>
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#0B0F0E] px-4 py-8 font-sans text-white">
      <LocationTaxForm businessId={business.id} />
    </main>
  );
}

function OnboardingStepSkeleton() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#0B0F0E] px-4 py-8">
      <div className="w-full max-w-lg animate-pulse space-y-4 rounded-2xl border border-[#1E312B] bg-[#111916] p-7">
        <div className="h-1.5 w-full rounded-full bg-[#1A2823]" />
        <div className="h-6 w-52 rounded-lg bg-[#1A2823]" />
        <div className="h-28 w-full rounded-xl bg-[#0D1412]" />
        <div className="h-12 w-full rounded-lg bg-[#1A2823]" />
      </div>
    </main>
  );
}

export default function OnboardingPage({
  params,
}: {
  params: Promise<{ businessId: string }>;
}) {
  return (
    <Suspense fallback={<OnboardingStepSkeleton />}>
      <OnboardingPageContent params={params} />
    </Suspense>
  );
}
