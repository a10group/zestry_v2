import Link from "next/link";
import { Suspense } from "react";
import { db } from "@/server/db";
import { requirePermission } from "@/server/auth/guards";
import { setAvailabilityAction } from "@/modules/products/actions";

export const instant = false;

export default async function ProductsPage({
  params,
}: {
  params: Promise<{ businessId: string }>;
}) {
  const { businessId } = await params;
  const { business } = await requirePermission(businessId, "product.manage");
  const restaurant = business.vertical === "RESTAURANT";

  return (
    <main className="mx-auto max-w-md space-y-4 p-6">
      <div className="flex items-center justifybetween">
        <h1 className="text-xl fontsemibold">
          {restaurant ? "Menu" : "Products"}
        </h1>
        <div className="flex items-center gap-3">
          <Link
            href={`/b/${business.id}/admin/products/categories`}
            className="text-sm underline"
          >
            Categories
          </Link>
          <Link
            href={`/b/${business.id}/admin/products/new`}
            className="rounded-lg bg-black px-3 py-1.5 text-sm text-white"
          >
            Add
          </Link>
        </div>
      </div>

      <Suspense fallback={<ProductsLoadingSkeleton />}>
        <ProductList businessId={business.id} restaurant={restaurant} />
      </Suspense>

      <Link href={`/b/${business.id}/admin`} className="text-sm underline">
        Back
      </Link>
    </main>
  );
}

async function ProductList({
  businessId,
  restaurant,
}: {
  businessId: string;
  restaurant: boolean;
}) {
  const [products, biz] = await Promise.all([
    db.product.findMany({
      where: { businessId, isActive: true },
      orderBy: { createdAt: "desc" },
      take: 100,
      select: {
        id: true,
        name: true,
        price: true,
        isAvailable: true,
        productCategory: { select: { name: true } },
      },
    }),
    db.business.findUnique({
      where: { id: businessId },
      select: { currency: true },
    }),
  ]);

  if (products.length === 0) {
    return <p className="text-sm text-neutral-600">Nothing here yet.</p>;
  }

  return (
    <ul className="space-y-2">
      {products.map((p) => (
        <li key={p.id}>
          <Link
            href={`/b/${businessId}/admin/products/${p.id}`}
            className="flex items-center justify-between rounded-lg border p-3"
          >
            <div>
              <p
                className={`font-medium ${p.isAvailable ? "" : "text-neutral-400 line-through"}`}
              >
                {p.name}
              </p>
              <p className="text-sm text-neutral-600">
                {p.productCategory?.name ?? "No category"}
                {!p.isAvailable && " . Sold out"}
              </p>
            </div>
            <p className="text-sm">
              {biz?.currency} {p.price.toFixed(2)}
            </p>
          </Link>

          {restaurant && (
            <form action={setAvailabilityAction}>
              <input type="hidden" name="businessId" value={businessId} />
              <input type="hidden" name="productId" value={p.id} />
              <input
                type="hidden"
                name="available"
                value={String(!p.isAvailable)}
              />
              <button className="rounded-lg border px-3 py-3 text-sm">
                {p.isAvailable ? "Sold out" : "Back"}
              </button>
            </form>
          )}
        </li>
      ))}
    </ul>
  );
}

function ProductsLoadingSkeleton() {
  return (
    <div className="space-y-2 animate-pulse">
      <div className="h-14 rounded-lg bg-neutral-100 border p-3" />
      <div className="h-14 rounded-lg bg-neutral-100 border p-3" />
      <div className="h-14 rounded-lg bg-neutral-100 border p-3" />
    </div>
  );
}
