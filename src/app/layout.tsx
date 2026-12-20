import type { Metadata } from "next";
import { Geist, Geist_Mono, Inter } from "next/font/google";
import "./globals.css";
import React from "react";
import { ClerkProvider } from "@clerk/nextjs";
import { LayoutProps } from "next/dist/lib/metadata/metadata-resolution-primitives";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
  fallback: ["ui-sans-serif", "system-ui", "Segoe UI", "Roboto", "sans-serif"],
});
export const metadata: Metadata = {
  title: {
    default: "Zestry",
    template: "%s | Zestry",
  },
  description:
    "Point-of-sale, inventory, and customer credit for modern businesses.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${inter.variable} min-h-screen antialiased`}>
      <body className="min-h-full flex flex-col bg-[#0B0F0E]">
        <ClerkProvider>{children}</ClerkProvider>
      </body>
    </html>
  );
}
