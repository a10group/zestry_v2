import { SignUpForm } from "@/components/auth/sign-up-form";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Create Account | Zestry",
  description:
    "Create your Zestry account to set up point-of-sale, inventory, and credit tracking.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function Page() {
  return <SignUpForm />;
}
