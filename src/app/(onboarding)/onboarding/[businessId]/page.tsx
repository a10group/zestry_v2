import { requireBusinessContext } from "@/server/auth/context";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { LocationTaxForm } from "@/components/onboarding/location-tax-form";
import { finishOnboardingAction } from "@/modules/businesses/actions";
import { connection } from "next/server";
import { db } from "@/server/db";
import { ProductForm } from "@/components/products/product-form";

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
      <main className="mx-auto max-w-md space-y-4 p-6">
        <p className="text-sm text-neutral-600">Step 3 of 3</p>
        <h1 className="text-xl font-semibold">
          {restaurant ? "Add your first menu item" : "Add your first product"}
        </h1>
        <p className="text-sm text-neutral-600">
          You can add more later, and import many at once when that is ready.
        </p>

        {items.length > 0 && (
          <ul className="space-y-1 rounded-lg border p-3 text-sm">
            {items.map((i) => (
              <li key={i.id} className="flex justify-between">
                <span>{i.name}</span>
                <span>
                  {biz?.currency} {i.price.toFixed(2)}
                </span>
              </li>
            ))}
          </ul>
        )}

        <ProductForm
          businessId={businessId}
          vertical={business.vertical}
          categories={cats.map((c) => c.name)}
          mode="onboarding"
        />

        <form action={finishOnboardingAction}>
          <input type="hidden" name="businessId" value={business.id} />
          <button className="w-full rounded-lg bg-black px-3 py-2 text-white">
            {items.length > 0 ? "Finish" : "Skip for now"}
          </button>
        </form>
      </main>
    );
  }

  return <LocationTaxForm businessId={business.id} />;
}

export default function OnboardingPage({
  params,
}: {
  params: Promise<{ businessId: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="p-6 text-sm text-neutral-500">
          Loading business onboarding...
        </div>
      }
    >
      <OnboardingPageContent params={params} />
    </Suspense>
  );
}
