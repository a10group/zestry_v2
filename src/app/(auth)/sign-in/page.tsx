import { Suspense } from "react";
import { Metadata } from "next";
import { SignInForm } from "@/components/auth/sign-in-form";
import { safeNext } from "@/lib/safe-next";

export const metadata: Metadata = {
  title: "Sign In | Zestry",
  description:
    "Sign in to your Zestry workspace to manage sales, inventory, and customer credit.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function Page({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  return (
    <Suspense fallback={<SignInFallback />}>
      <SignInContent searchParams={searchParams} />
    </Suspense>
  );
}

async function SignInContent({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;
  return <SignInForm next={safeNext(next)} />;
}

function SignInFallback() {
  return <div className="p-6 text-sm text-neutral-500">Loading sign-in…</div>;
}
