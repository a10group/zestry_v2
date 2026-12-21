import { SignUpForm } from "@/components/auth/sign-up-form";
import { Metadata } from "next";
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

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;
  return <SignUpForm next={safeNext(next)} />;
}
