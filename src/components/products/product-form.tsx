"use client";

import { useActionState } from "react";
import {
  createProductAction,
  updateProductAction,
} from "@/modules/products/actions";

const field = "w-full rounded-lg border px-3 py-2";

export type ProductInitial = {
  id: string;
  name: string;
  price: string;
  categoryName: string;
  sku: string;
  cost: string;
  trackStock: boolean;
};

export function ProductForm({
  businessId,
  vertical,
  categories,
  initial,
  mode,
}: {
  businessId: string;
  vertical: "RESTAURANT" | "RETAIL";
  categories: string[];
  initial?: ProductInitial;
  mode?: "onboarding";
}) {
  const [state, action, pending] = useActionState(
    initial ? updateProductAction : createProductAction,
    null,
  );
  const restaurant = vertical === "RESTAURANT";

  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="businessId" value={businessId} />
      {mode === "onboarding" && (
        <input type="hidden" name="mode" value="onboarding" />
      )}
      {initial && <input type="hidden" name="productId" value={initial.id} />}
      <input
        name="name"
        defaultValue={initial?.name}
        placeholder={restaurant ? "Item name" : "Product name"}
        className={field}
        required
      />
      <input
        name="price"
        defaultValue={initial?.price}
        inputMode="decimal"
        placeholder="Price"
        className={field}
        required
      />
      <input
        name="categoryName"
        defaultValue={initial?.categoryName}
        list="cats"
        placeholder="Category (optional)"
        className={field}
      />
      <datalist id="cats">
        {categories.map((c) => (
          <option key={c} value={c} />
        ))}
      </datalist>

      {!restaurant && (
        <>
          <input
            name="sku"
            defaultValue={initial?.sku}
            placeholder="SKU (optional)"
            className={field}
          />
          <input
            name="cost"
            defaultValue={initial?.cost}
            inputMode="decimal"
            placeholder="Cost (optional)"
            className={field}
          />
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              name="trackStock"
              defaultChecked={initial ? initial.trackStock : true}
            />{" "}
            Track stock
          </label>
        </>
      )}

      {state?.error && <p className="text-sm text-red-600">{state.error}</p>}
      <button
        disabled={pending}
        className="w-full rounded-lg bg-black px-3 py-2 text-white disabled:opacity-50"
      >
        {pending ? "Saving..." : "Save"}
      </button>
    </form>
  );
}
