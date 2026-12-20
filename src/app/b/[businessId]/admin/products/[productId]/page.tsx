import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/server/db";
import { requirePermission } from "@/server/auth/guards";
import { ProductForm } from "@/components/products/product-form";
import { hideProductAction } from "@/modules/products/actions";

export const instant = false;

export default async function EditProductPage({
  params,
}: {
  params: Promise<{ businessId: string; productId: string }>;
}) {
  const { businessId, productId } = await params;
  const { business } = await requirePermission(businessId, "product.manage");

  const [product, cats] = await Promise.all([
    db.product.findFirst({
      where: { id: productId, businessId: business.id, isActive: true },
      include: { productCategory: { select: { name: true } } },
    }),
    db.productCategory.findMany({
      where: { businessId: business.id, isActive: true },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      select: { name: true },
    }),
  ]);
  if (!product) notFound();

  const restaurant = business.vertical === "RESTAURANT";

  return (
    <main className="mx-auto max-w-md space-y-4 p-6">
      <h1 className="text-xl font-semibold">
        {restaurant ? "Edit menu item" : "Edit product"}
      </h1>
      <ProductForm
        businessId={business.id}
        vertical={business.vertical}
        categories={cats.map((c) => c.name)}
        initial={{
          id: product.id,
          name: product.name,
          price: product.price.toFixed(2),
          categoryName: product.productCategory?.name ?? "",
          sku: product.sku ?? "",
          cost: product.cost?.toFixed(2) ?? "",
          trackStock: product.trackStock,
        }}
      />

      <form action={hideProductAction}>
        <input type="hidden" name="businessId" value={business.id} />
        <input type="hidden" name="productId" value={product.id} />
        <button className="w-full rounded-lg border border-red-300 px-3 py-2 text-sm text-red-700">
          Hide from {restaurant ? "menu" : "products"}
        </button>
      </form>

      <Link
        href={`/b/${business.id}/admin/products`}
        className="text-sm underline"
      >
        Cancel
      </Link>
    </main>
  );
}
