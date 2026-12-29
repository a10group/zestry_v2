import Link from "next/link";
import { MenuButton } from "@/components/shell/nav-shell";
import React from "react";

export function PageHeader({
  crumbs,
  title,
  action,
  children,
}: {
  crumbs: { label: string; href?: string }[];
  title: string;
  action?: { label: string; href: string };
  children?: React.ReactNode;
}) {
  return (
    <header className="sticky top-0 z-10 flex h-14 items-center justify-between gap-3 border-b border-neutral-200 bg-white px-4 text-neutral-900 lg:px-6">
      <div className="flex min-w-0 items-center gap-1">
        <MenuButton />
        <nav
          aria-label="Breadcrumb"
          className="flex min-w-0 items-center gap-2 text-sm"
        >
          {crumbs.map((c) => (
            <span
              key={c.label}
              className="hidden gap-2 text-neutral-500 sm:flex"
            >
              {c.href ? (
                <Link href={c.href} className="hover:underline">
                  {c.label}
                </Link>
              ) : (
                c.label
              )}
              <span aria-hidden="true">/</span>
            </span>
          ))}
          <h1 aria-current="page" className="truncate text-base font-semibold">
            {title}
          </h1>
        </nav>
      </div>

      <div className="flex shrink-0 items-center gap-3">
        {children}
        {action && (
          <Link
            href={action.href}
            className="rounded-lg bg-neutral-900 px-4 py-2 text-sm text-white"
          >
            {action.label}
          </Link>
        )}
      </div>
    </header>
  );
}
