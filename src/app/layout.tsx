import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { EngageLabStoreProvider } from "@/lib/engagelab-store";
import { EngageLabShell } from "@/components/engagelab-shell";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "EngageLab Campaign Console",
  description: "Interactive frontend prototype of EngageLab Campaign Console",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} h-full antialiased`}>
      <body className="min-h-full bg-[#f4f5f8] text-[#111827] font-sans">
        <EngageLabStoreProvider>
          <EngageLabShell>{children}</EngageLabShell>
        </EngageLabStoreProvider>
      </body>
    </html>
  );
}
