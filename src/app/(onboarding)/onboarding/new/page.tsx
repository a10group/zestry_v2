import type { Metadata } from "next";
import { getAuthContext } from "@/server/auth/context";
import { BusinessInfoForm } from "@/components/onboarding/business-info-form";
import { Suspense } from "react";

export const metadata: Metadata = {
  title: "Register Business | Zestry",
  description:
    "Set up your business profile, currency, and time zone in Zestry.",
  robots: {
    index: false,
    follow: false,
  },
};

async function OnboardingContent() {
  await getAuthContext();

  return <BusinessInfoForm />;
}

function OnboardingSkeleton() {
  return (
    <div className="w-full max-w-md animate-pulse rounded-2xl border border-[#1E312B] bg-[#111916] p-7 space-y-4">
      <div className="h-2 w-24 rounded-full bg-[#1A2823]" />
      <div className="h-6 w-56 rounded-lg bg-[#1A2823]" />
      <div className="h-11 w-full rounded-lg bg-[#0D1412]" />
      <div className="h-11 w-full rounded-lg bg-[#0D1412]" />
      <div className="h-11 w-full rounded-lg bg-[#0D1412]" />
      <div className="grid grid-cols-2 gap-3">
        <div className="h-11 rounded-lg bg-[#0D1412]" />
        <div className="h-11 rounded-lg bg-[#0D1412]" />
      </div>
      <div className="h-12 w-full rounded-lg bg-[#1A2823]" />
    </div>
  );
}

export default function OnboardingBusinessPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#0B0F0E] px-4 py-8 font-sans text-white">
      <Suspense fallback={<OnboardingSkeleton />}>
        <OnboardingContent />
      </Suspense>
    </main>
  );
}
