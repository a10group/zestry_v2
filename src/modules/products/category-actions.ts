"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/server/db";
import { requirePermission } from "@/server/auth/guards";

const nameSchema = z
  .string()
  .trim()
  .min(2, "Enter a name of at least 2 letters.")
  .max(40, "That name is too long.");

function back(businessId: string, error?: string): never {
  const base = `/b/${businessId}/admin/products/categories`;
  redirect(error ? `${base}?error=${encodeURIComponent(error)}` : base);
}

export async function renameCategoryAction(formData: FormData): Promise<void> {
  const businessId = String(formData.get("businessId") ?? "");
  const categoryId = String(formData.get("categoryId") ?? "");
  const { business } = await requirePermission(businessId, "product.manage");
  const parsed = nameSchema.safeParse(formData.get("name"));
  if (!parsed.success) back(business.id, parsed.error.issues[0]?.message);
  const category = await db.productCategory.findFirst({
    where: { id: categoryId, businessId: business.id, isActive: true },
    select: { id: true },
  });
  if (!category) back(business.id, "That category no longer exists.");
  const clash = await db.productCategory.findFirst({
    where: {
      businessId: business.id,
      id: { not: category.id },
      name: { equals: parsed.data, mode: "insensitive" },
    },
    select: { id: true },
  });
  if (clash) back(business.id, "A category with that name already exists.");
  await db.productCategory.update({
    where: { id: category.id },
    data: { name: parsed.data },
  });
  back(business.id);
}

export async function moveCategoryAction(formData: FormData): Promise<void> {
  const businessId = String(formData.get("businessId") ?? "");
  const categoryId = String(formData.get("categoryId") ?? "");
  const direction = formData.get("direction") === "up" ? "up" : "down";
  const { business } = await requirePermission(businessId, "product.manage");
  const list = await db.productCategory.findMany({
    where: { businessId: business.id, isActive: true },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    select: { id: true },
  });
  const i = list.findIndex((c) => c.id === categoryId);
  const j = direction === "up" ? i - 1 : i + 1;
  if (i < 0 || j < 0 || j >= list.length) back(business.id);
  // Renumber the whole list, because every category starts with sortOrder 0.
  const ids = list.map((c) => c.id);
  [ids[i], ids[j]] = [ids[j], ids[i]];
  await db.$transaction(
    ids.map((id, index) =>
      db.productCategory.update({
        where: { id },
        data: {
          sortOrder: index,
        },
      }),
    ),
  );
  back(business.id);
}

export async function hideCategoryAction(formData: FormData): Promise<void> {
  const businessId = String(formData.get("businessId") ?? "");
  const categoryId = String(formData.get("categoryId") ?? "");
  const { business } = await requirePermission(businessId, "product.manage");
  const category = await db.productCategory.findFirst({
    where: { id: categoryId, businessId: business.id, isActive: true },
    select: { id: true },
  });
  if (!category) back(business.id, "That category no longer exists.");
  const inUse = await db.product.count({
    where: { businessId: business.id, categoryId: category.id, isActive: true },
  });
  if (inUse > 0) {
    back(
      business.id,
      `Move or hide its ${inUse} item ${inUse === 1 ? "" : "s"} first.`,
    );
  }
  await db.productCategory.update({
    where: { id: category.id },
    data: { isActive: false },
  });
  back(business.id);
}
