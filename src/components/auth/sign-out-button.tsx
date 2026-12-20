"use client";
import { useClerk } from "@clerk/nextjs";

export function SignOutButton() {
  const { signOut } = useClerk();
  return (
    <button
      onClick={() => signOut({ redirectUrl: "/sign-in" })}
      className="rounded-lg border border-[#243831] px-3 py-1.5 text-xs text-neutral-300 hover:border-neutral-600 hover:text-white"
    >
      Sign Out
    </button>
  );
}
