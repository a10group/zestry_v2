"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { SignOutButton } from "@/components/auth/sign-out-button";

const ICONS = {
  checkout: "M3 4h2l2.5 12h11L21 7H6M9 20h.01M18 20h.01",
  home: "M3 11l9-8 9 8M5 10v10h14V10",
  items: "M4 6h16M4 12h16M4 18h10",
  categories: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
  menu: "M4 6h16M4 12h16M4 18h16",
  more: "M5 12h.01M12 12h.01M19 12h.01",
};

type Item = {
  href: string;
  label: string;
  icon: "checkout" | "home" | "items" | "categories";
};
export type NavGroup = { label: string; items: Item[] };

const TAB_ORDER: Item["icon"][] = ["home", "checkout", "items"];

function Icon({ name }: { name: keyof typeof ICONS }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="size-5 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth={name === "more" ? 3 : 1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={ICONS[name]} />
    </svg>
  );
}

const OpenMenu = React.createContext<() => void>(() => {});

// The mobile menu button. PageHeader places it, so there is only one top bar.
export function MenuButton() {
  const open = React.useContext(OpenMenu);
  return (
    <button
      type="button"
      onClick={open}
      aria-label="Open menu"
      className="-ml-2 grid size-11 place-items-center md:hidden"
    >
      <Icon name="menu" />
    </button>
  );
}

// Close a dialog when a link inside it or the dimmed backdrop is tapped.
function closeOnTap(e: React.MouseEvent<HTMLDialogElement>) {
  if (e.target === e.currentTarget || (e.target as HTMLElement).closest("a"))
    e.currentTarget.close();
}

export function NavShell({
  businessName,
  groups,
  children,
}: {
  businessName: string;
  groups: NavGroup[];
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const drawer = React.useRef<HTMLDialogElement>(null);
  const sheet = React.useRef<HTMLDialogElement>(null);
  const touchY = React.useRef(0);
  const openDrawer = React.useCallback(() => drawer.current?.showModal(), []);

  const items = groups.flatMap((g) => g.items);
  // The longest matching link wins, so Categories doesn't also light up Menu items.
  const active = items
    .filter((i) => pathname === i.href || pathname.startsWith(`${i.href}/`))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;

  const tabs = TAB_ORDER.flatMap((icon) =>
    items.filter((i) => i.icon === icon),
  );
  const rest = items.filter((i) => !tabs.includes(i));

  const row = (i: Item) => (
    <li key={i.href}>
      <Link
        href={i.href}
        aria-current={i.href === active ? "page" : undefined}
        className={`flex min-h-11 items-center gap-2.5 rounded-lg px-2.5 ${
          i.href === active
            ? "bg-neutral-900 text-white"
            : "hover:bg-neutral-100"
        }`}
      >
        <Icon name={i.icon} />
        {i.label}
      </Link>
    </li>
  );

  const account = (
    <div className="flex flex-col items-start gap-3 px-2.5">
      <Link href="/hub?all=1" className="underline">
        Switch business
      </Link>
      <SignOutButton />
    </div>
  );

  const fullNav = (
    <div className="flex h-full flex-col gap-4 overflow-y-auto px-3 py-4">
      <div className="px-2.5">
        <p className="text-xl font-bold">Zestry</p>
        <p className="text-neutral-600">{businessName}</p>
      </div>
      {groups.map((g) => (
        <div key={g.label}>
          <p className="px-2.5 pb-1 text-xs font-semibold text-neutral-500">
            {g.label}
          </p>
          <ul className="space-y-0.5">{g.items.map(row)}</ul>
        </div>
      ))}
      <div className="mt-auto">{account}</div>
    </div>
  );

  const tab =
    "flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-xs";
  const tabState = (on: boolean) =>
    on ? "font-bold text-neutral-900" : "text-neutral-500";

  return (
    <OpenMenu.Provider value={openDrawer}>
      <div className="flex min-h-dvh">
        {/* Desktop: full sidebar */}
        <nav
          aria-label="Main"
          className="sticky top-0 hidden h-dvh w-60 shrink-0 border-r border-neutral-200 bg-white text-sm text-neutral-900 lg:block"
        >
          {fullNav}
        </nav>

        {/* Tablet: icon rail */}
        <nav
          aria-label="Main"
          className="sticky top-0 hidden h-dvh w-16 shrink-0 flex-col items-center gap-1 overflow-y-auto border-r border-neutral-200 bg-white py-2 text-neutral-900 md:flex lg:hidden"
        >
          <button
            type="button"
            onClick={openDrawer}
            aria-label="Open full menu"
            className="mb-2 grid size-11 shrink-0 place-items-center rounded-lg border border-neutral-300"
          >
            <Icon name="menu" />
          </button>
          {items.map((i) => (
            <Link
              key={i.href}
              href={i.href}
              aria-label={i.label}
              title={i.label}
              aria-current={i.href === active ? "page" : undefined}
              className={`grid size-11 shrink-0 place-items-center rounded-lg ${i.href === active ? "bg-neutral-900 text-white" : ""}`}
            >
              <Icon name={i.icon} />
            </Link>
          ))}
        </nav>

        <div className="min-w-0 flex-1 pb-[calc(3.5rem+env(safe-area-inset-bottom))] md:pb-0">
          {children}
        </div>

        {/* Mobile: bottom tabs */}
        <nav
          aria-label="Tabs"
          className="fixed inset-x-0 bottom-0 z-20 flex border-t border-neutral-200 bg-white pb-[env(safe-area-inset-bottom)] md:hidden"
        >
          {tabs.map((i) => (
            <Link
              key={i.href}
              href={i.href}
              aria-current={i.href === active ? "page" : undefined}
              className={`${tab} ${tabState(i.href === active)}`}
            >
              <Icon name={i.icon} />
              {i.label === "Menu items" ? "Menu" : i.label}
            </Link>
          ))}
          <button
            type="button"
            onClick={() => sheet.current?.showModal()}
            className={`${tab} ${tabState(rest.some((i) => i.href === active))}`}
          >
            <Icon name="more" />
            More
          </button>
        </nav>

        {/* Drawer (tablet and mobile) */}
        <dialog
          ref={drawer}
          onClick={closeOnTap}
          aria-label="Menu"
          className="fixed inset-y-0 left-0 m-0 h-dvh max-h-none w-72 -translate-x-full bg-white p-0 text-sm text-neutral-900 transition-[translate,overlay,display] transition-discrete duration-150 backdrop:bg-black/40 open:translate-x-0 open:duration-200 motion-reduce:transition-none starting:open:-translate-x-full"
        >
          {fullNav}
        </dialog>

        {/* "More" bottom sheet (mobile). Swipe down to close. */}
        <dialog
          ref={sheet}
          onClick={closeOnTap}
          aria-label="More"
          onTouchStart={(e) => (touchY.current = e.touches[0].clientY)}
          onTouchEnd={(e) => {
            if (e.changedTouches[0].clientY - touchY.current > 60)
              sheet.current?.close();
          }}
          className="fixed inset-x-0 bottom-0 top-auto m-0 w-full max-w-none translate-y-full rounded-t-2xl bg-white p-0 text-sm text-neutral-900 transition-[translate,overlay,display] transition-discrete duration-150 backdrop:bg-black/40 open:translate-y-0 open:duration-200 motion-reduce:transition-none starting:open:translate-y-full"
        >
          <div className="space-y-3 px-3 pt-2 pb-6">
            <div
              aria-hidden="true"
              className="mx-auto h-1 w-9 rounded-full bg-neutral-300"
            />
            {rest.length > 0 && (
              <ul className="space-y-0.5">{rest.map(row)}</ul>
            )}
            {account}
          </div>
        </dialog>
      </div>
    </OpenMenu.Provider>
  );
}
