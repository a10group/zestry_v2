import { SignInForm } from "@/components/auth/sign-in-form";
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

export default function Page() {
  return <SignInForm />;
}
