import React, { Suspense } from "react";
import { requireBusinessContext } from "@/server/auth/context";
import { can } from "@/modules/authorization/permissions";
import { NavShell, type NavGroup } from "@/components/shell/nav-shell";

// Shows navigation only. Every page still does its own permission check.
export default function BusinessLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ businessId: string }>;
}) {
  return (
    <Suspense fallback={<NavShellSkeleton>{children}</NavShellSkeleton>}>
      <NavShellLoader params={params}>{children}</NavShellLoader>
    </Suspense>
  );
}

async function NavShellLoader({
  params,
  children,
}: {
  params: Promise<{ businessId: string }>;
  children: React.ReactNode;
}) {
  const { businessId } = await params;
  const { business, roleKeys } = await requireBusinessContext(businessId);
  const base = `/b/${business.id}`;
  const restaurant = business.vertical === "RESTAURANT";

  const groups: NavGroup[] = [];

  if (can(roleKeys, "pos.use")) {
    groups.push({
      label: "Sell",
      items: [{ href: `${base}/pos`, label: "Checkout", icon: "checkout" }],
    });
  }

  if (can(roleKeys, "product.manage")) {
    groups.push({
      label: restaurant ? "Menu" : "Catalogue",
      items: [
        {
          href: `${base}/admin/products`,
          label: restaurant ? "Menu items" : "Products",
          icon: "items",
        },
        {
          href: `${base}/admin/products/categories`,
          label: "Categories",
          icon: "categories",
        },
      ],
    });
  }

  if (can(roleKeys, "admin.access")) {
    groups.push({
      label: "Business",
      // Home is exactly /admin; deeper admin pages match their own longer links.
      items: [{ href: `${base}/admin`, label: "Home", icon: "home" }],
    });
  }

  return (
    <NavShell businessName={business.name} groups={groups}>
      {children}
    </NavShell>
  );
}

function NavShellSkeleton({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh">
      <aside
        aria-hidden="true"
        className="sticky top-0 hidden h-dvh w-60 shrink-0 border-r border-neutral-200 bg-white lg:block"
      />
      <aside
        aria-hidden="true"
        className="sticky top-0 hidden h-dvh w-16 shrink-0 border-r border-neutral-200 bg-white md:block lg:hidden"
      />
      <div className="min-w-0 flex-1 pb-[calc(3.5rem+env(safe-area-inset-bottom))] md:pb-0">
        {children}
      </div>
    </div>
  );
}
