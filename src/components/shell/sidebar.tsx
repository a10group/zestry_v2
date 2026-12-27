"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { SignOutButton } from "@/components/auth/sign-out-button";

const ICONS = {
  checkout: "M3 4h2l2.5 12h11L21 7H6M9 20h.01M18 20h.01",
  home: "M3 11l9-8 9 8M5 10v10h14V10",
  items: "M4 6h16M4 12h16M4 18h10",
  categories: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
};

export type NavGroup = {
  label: string;
  items: { href: string; label: string; icon: keyof typeof ICONS }[];
};

export function Sidebar({
  businessName,
  groups,
}: {
  businessName: string;
  groups: NavGroup[];
}) {
  const pathname = usePathname();

  // The longest matching link wins, so Categories doesn't also light up Menu items.
  const active = groups
    .flatMap((g) => g.items)
    .filter((i) => pathname === i.href || pathname.startsWith(`${i.href}/`))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;

  return (
    <nav
      aria-label="Main"
      className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col gap-4 overflow-y-auto border-r border-neutral-200 bg-white px-3 py-4 text-sm text-neutral-900 lg:flex"
    >
      <div className="px-2.5">
        <p className="text-xl font-bold">Zestry</p>
        <p className="text-neutral-600">{businessName}</p>
      </div>

      {groups.map((g) => (
        <div key={g.label}>
          <p className="px-2.5 pb-1 text-xs font-semibold text-neutral-500">
            {g.label}
          </p>
          <ul className="space-y-0.5">
            {g.items.map((i) => (
              <li key={i.href}>
                <Link
                  href={i.href}
                  aria-current={i.href === active ? "page" : undefined}
                  className={`flex min-h-10 items-center gap-2.5 rounded-lg px-2.5 ${
                    i.href === active
                      ? "bg-neutral-900 text-white"
                      : "hover:bg-neutral-100"
                  }`}
                >
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    className="size-5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d={ICONS[i.icon]} />
                  </svg>
                  {i.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}

      <div className="mt-auto flex flex-col items-start gap-2 px-2.5">
        <Link href="/hub?all=1" className="underline">
          Switch business
        </Link>
        <SignOutButton />
      </div>
    </nav>
  );
}
