import { SignInForm } from "@/components/auth/sign-in-form";
import { safeNext } from "@/lib/safe-next";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Sign In | Zestry",
  description:
    "Sign in to your Zestry workspace to manage sales, inventory, and customer credit.",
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
  return <SignInForm next={safeNext(next)} />;
}
