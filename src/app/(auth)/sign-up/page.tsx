import { Suspense } from "react";
import { Metadata } from "next";
import { SignUpForm } from "@/components/auth/sign-up-form";
import { safeNext } from "@/lib/safe-next";

export const metadata: Metadata = {
  title: "Create Account | Zestry",
  description:
    "Create your Zestry account to set up point-of-sale, inventory, and credit tracking.",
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
    <Suspense fallback={<SignUpFallback />}>
      <SignUpContent searchParams={searchParams} />
    </Suspense>
  );
}

async function SignUpContent({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;
  return <SignUpForm next={safeNext(next)} />;
}

function SignUpFallback() {
  return <div className="p-6 text-sm text-neutral-500">Loading sign-up…</div>;
}
