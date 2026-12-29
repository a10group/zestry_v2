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
    <header className="sticky top-0 z-10 flex h-14 items-center justify-between gap-3 border-b border-[#1E312B] bg-[#111916]/95 px-4 text-white backdrop-blur-sm lg:px-6">
      <div className="flex min-w-0 items-center gap-1.5">
        <MenuButton />
        <nav
          aria-label="Breadcrumb"
          className="flex min-w-0 items-center gap-2 text-sm"
        >
          {crumbs.map((c) => (
            <span
              key={c.label}
              className="hidden items-center gap-2 text-neutral-400 sm:flex"
            >
              {c.href ? (
                <Link
                  href={c.href}
                  className="transition-colors hover:text-lime-400"
                >
                  {c.label}
                </Link>
              ) : (
                c.label
              )}
              <span aria-hidden="true" className="text-[#325045]">
                /
              </span>
            </span>
          ))}
          <h1
            aria-current="page"
            className="truncate text-base font-semibold tracking-tight text-white"
          >
            {title}
          </h1>
        </nav>
      </div>

      <div className="flex shrink-0 items-center gap-3">
        {children}
        {action && (
          <Link
            href={action.href}
            className="rounded-lg bg-lime-400 px-4 py-2 text-sm font-semibold text-[#0B0F0E] transition-colors hover:bg-lime-300"
          >
            {action.label}
          </Link>
        )}
      </div>
    </header>
  );
}
