import Link from "next/link";
import { db } from "@/server/db";
import { requirePermission } from "@/server/auth/guards";
import {
  renameCategoryAction,
  moveCategoryAction,
  hideCategoryAction,
} from "@/modules/products/category-actions";

export const instant = false;

export default async function CategoriesPage({
  params,
  searchParams,
}: {
  params: Promise<{ businessId: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { businessId } = await params;
  const { error } = await searchParams;
  const { business } = await requirePermission(businessId, "product.manage");
  const cats = await db.productCategory.findMany({
    where: { businessId: business.id, isActive: true },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    select: {
      id: true,
      name: true,
      _count: {
        select: {
          products: {
            where: {
              isActive: true,
            },
          },
        },
      },
    },
  });
  return (
    <main className="mx-auto max-w-md spacey-4 p-6">
      <h1 className="text-xl fontsemibold">Categories</h1>
      {error && (
        <p className="rounded-lg border border-red-300 p-3 text-sm text-red-700">
          {error}
        </p>
      )}
      {cats.length === 0 && (
        <p className="text-sm text-neutral-600">
          No categories yet. They are created when you add an item.
        </p>
      )}
      <ul className="space-y-3">
        {cats.map((c, index) => (
          <li key={c.id} className="space-y-2 rounded-lg border p-3">
            <form action={renameCategoryAction} className="flex gap-2">
              <input type="hidden" name="businessId" value={business.id} />
              <input type="hidden" name="categoryId" value={c.id} />
              <input
                name="name"
                defaultValue={c.name}
                className="min-w-0 flex-1 rounded-lg border px-3 py-2"
                required
              />
              <button className="rounded-lg bg-black px-3 py-2 text-sm text-white">
                Save
              </button>
            </form>
            <div className="flex items-center justifybetween text-sm">
              <span className="text-neutral-600">
                {c._count.products} item{c._count.products === 1 ? "" : "s"}
              </span>
              <div className="flex gap-2">
                <form action={moveCategoryAction}>
                  <input type="hidden" name="businessId" value={business.id} />
                  <input type="hidden" name="categoryId" value={c.id} />
                  <input type="hidden" name="direction" value="up" />
                  <button
                    disabled={index === 0}
                    className="rounded-lg border px-3 py-1.5 disabled:opacity-40"
                  >
                    ↑
                  </button>
                </form>
                <form action={moveCategoryAction}>
                  <input type="hidden" name="businessId" value={business.id} />
                  <input type="hidden" name="categoryId" value={c.id} />
                  <input type="hidden" name="direction" value="down" />
                  <button
                    disabled={index === cats.length - 1}
                    className="rounded-lg border px-3 py-1.5 disabled:opacity-40"
                  >
                    ↓
                  </button>
                </form>
                <form action={hideCategoryAction}>
                  <input type="hidden" name="businessId" value={business.id} />
                  <input type="hidden" name="categoryId" value={c.id} />
                  <button className="rounded-lg border borderred-300 px-3 py-1.5 text-red-700">
                    Hide
                  </button>
                </form>
              </div>
            </div>
          </li>
        ))}
      </ul>
      <Link
        href={`/b/${business.id}/admin/products`}
        className="text-sm underline"
      >
        Back
      </Link>
    </main>
  );
}
