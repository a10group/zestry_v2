"use server";

import { redirect } from "next/navigation";
import { db } from "@/server/db";
import { requirePermission } from "@/server/auth/guards";
import type { FormState } from "@/modules/businesses/actions";
import { productSchema } from "./schemas";
import { requireBusinessContext } from "@/server/auth/context";
import { revalidatePath } from "next/cache";

type Tx = Parameters<Parameters<typeof db.$transaction>[0]>[0];

function val(f: FormData, key: string) {
  const v = String(f.get(key) ?? "").trim();
  return v === "" ? undefined : v;
}

// "Mains" and "mains" are the same category. A hidden one can be brought back.
async function resolveCategoryId(tx: Tx, businessId: string, name: string) {
  const existing = await tx.productCategory.findFirst({
    where: { businessId, name: { equals: name, mode: "insensitive" } },
    select: { id: true, isActive: true },
  });
  if (existing) {
    if (!existing.isActive) {
      await tx.productCategory.update({
        where: { id: existing.id },
        data: { isActive: true },
      });
    }
    return existing.id;
  }
  const created = await tx.productCategory.create({
    data: { businessId, name },
    select: { id: true },
  });
  return created.id;
}

function parseProduct(f: FormData, restaurant: boolean) {
  return productSchema.safeParse({
    name: val(f, "name"),
    price: val(f, "price"),
    categoryName: val(f, "categoryName"),
    sku: restaurant ? undefined : val(f, "sku"),
    cost: restaurant ? undefined : val(f, "cost"),
    trackStock: restaurant ? false : f.get("trackStock") === "on",
  });
}

async function requireOnboardingOwner(businessId: string) {
  const ctx = await requireBusinessContext(businessId);
  if (!ctx.roleKeys.includes("OWNER") || ctx.business.status !== "ONBOARDING")
    return null;
  return ctx;
}

export async function createProductAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const businessId = String(formData.get("businessId") ?? "");

  const onboarding = formData.get("mode") === "onboarding";
  const ctx = onboarding
    ? await requireOnboardingOwner(businessId)
    : await requirePermission(businessId, "product.manage");

  if (!ctx) return { error: "You can't add items to this business right now." };

  const { business } = ctx;
  const restaurant = business.vertical === "RESTAURANT";

  const parsed = parseProduct(formData, restaurant);
  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Please check the form.",
    };
  }
  const d = parsed.data;

  await db.$transaction(async (tx) => {
    const categoryId = d.categoryName
      ? await resolveCategoryId(tx, business.id, d.categoryName)
      : null;
    await tx.product.create({
      data: {
        businessId: business.id,
        name: d.name,
        price: d.price,
        cost: d.cost ?? null,
        sku: d.sku ?? null,
        categoryId,
        trackStock: d.trackStock,
      },
    });
  });

  redirect(
    onboarding
      ? `/onboarding/${business.id}`
      : `/b/${business.id}/admin/products`,
  );
}

export async function updateProductAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const businessId = String(formData.get("businessId") ?? "");
  const productId = String(formData.get("productId") ?? "");
  const { business } = await requirePermission(businessId, "product.manage");
  const restaurant = business.vertical === "RESTAURANT";

  const parsed = parseProduct(formData, restaurant);
  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Please check the form.",
    };
  }
  const d = parsed.data;

  const ok = await db.$transaction(async (tx) => {
    // The product must belong to THIS business, so a guessed id from another one finds nothing.
    const product = await tx.product.findFirst({
      where: { id: productId, businessId: business.id, isActive: true },
      select: { id: true },
    });
    if (!product) return false;

    const categoryId = d.categoryName
      ? await resolveCategoryId(tx, business.id, d.categoryName)
      : null;

    await tx.product.update({
      where: { id: product.id },
      data: {
        name: d.name,
        price: d.price,
        categoryId,
        // Restaurants never touch these fields.
        ...(restaurant
          ? {}
          : {
              sku: d.sku ?? null,
              cost: d.cost ?? null,
              trackStock: d.trackStock,
            }),
      },
    });
    return true;
  });

  if (!ok) return { error: "That item no longer exists." };
  redirect(`/b/${business.id}/admin/products`);
}

// Hides instead of deleting: sales and stock rows point at products.
export async function hideProductAction(formData: FormData): Promise<void> {
  const businessId = String(formData.get("businessId") ?? "");
  const productId = String(formData.get("productId") ?? "");
  const { business } = await requirePermission(businessId, "product.manage");

  await db.product.updateMany({
    where: { id: productId, businessId: business.id },
    data: { isActive: false },
  });
  redirect(`/b/${business.id}/admin/products`);
}

// Daily "sold out" switch. Separate from hiding: the item stays on the menu.
export async function setAvailabilityAction(formData: FormData): Promise<void> {
  const businessId = String(formData.get("businessId") ?? "");
  const productId = String(formData.get("productId") ?? "");
  const available = formData.get("available") === "true";
  const { business } = await requirePermission(businessId, "product.manage");

  await db.product.updateMany({
    where: { id: productId, businessId: business.id, isActive: true },
    data: { isAvailable: available },
  });

  revalidatePath(`b/${business.id}/admin/products`);
}
