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
    const items: NavGroup["items"] = [
      { href: `${base}/admin`, label: "Home", icon: "home" },
    ];
    if (can(roleKeys, "team.manage")) {
      items.push({ href: `${base}/admin/team`, label: "Team", icon: "team" });
    }
    groups.push({
      label: "Business",
      items,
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
    <div className="flex min-h-dvh bg-[#0B0F0E] font-sans text-white">
      {/* Desktop sidebar skeleton */}
      <aside
        aria-hidden="true"
        className="sticky top-0 hidden h-dvh w-60 shrink-0 border-r border-[#1E312B] bg-[#111916] px-3 py-4 lg:block"
      >
        <div className="animate-pulse space-y-5">
          <div className="flex items-center gap-2.5 border-b border-[#1E312B] px-2.5 pb-4">
            <div className="h-8 w-8 rounded-lg bg-[#1A2823]" />
            <div className="space-y-1.5">
              <div className="h-3.5 w-16 rounded bg-[#1A2823]" />
              <div className="h-2.5 w-24 rounded bg-[#1A2823]" />
            </div>
          </div>
          <div className="space-y-2 px-1">
            <div className="h-2.5 w-12 rounded bg-[#1A2823]" />
            <div className="h-11 w-full rounded-lg bg-[#0D1412]" />
            <div className="h-11 w-full rounded-lg bg-[#0D1412]" />
          </div>
        </div>
      </aside>

      {/* Tablet icon rail skeleton */}
      <aside
        aria-hidden="true"
        className="sticky top-0 hidden h-dvh w-16 shrink-0 flex-col items-center gap-2 border-r border-[#1E312B] bg-[#111916] py-3 md:flex lg:hidden"
      >
        <div className="mb-2 size-11 animate-pulse rounded-lg bg-[#1A2823]" />
        <div className="size-11 animate-pulse rounded-lg bg-[#0D1412]" />
        <div className="size-11 animate-pulse rounded-lg bg-[#0D1412]" />
      </aside>

      <div className="min-w-0 flex-1 pb-[calc(3.5rem+env(safe-area-inset-bottom))] md:pb-0">
        {children}
      </div>

      {/* Mobile bottom tab bar skeleton */}
      <div
        aria-hidden="true"
        className="fixed inset-x-0 bottom-0 z-20 flex h-[calc(3.5rem+env(safe-area-inset-bottom))] border-t border-[#1E312B] bg-[#111916] pb-[env(safe-area-inset-bottom)] md:hidden"
      />
    </div>
  );
}
