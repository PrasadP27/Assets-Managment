import { Providers } from "@/components/providers";
import { cn } from "@/lib/utils";
import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";

// FONTS
const sfPro = localFont({
  src: "../public/fonts/SF-Pro-Display.otf",
  variable: "--font-sf-pro",
  display: "swap",
});

const telegraf = localFont({
  src: "../public/fonts/Telegraf.otf",
  variable: "--font-telegraf",
  display: "swap",
});

// SEO
export const metadata: Metadata = {
  title: "Asset Flow",
  description:
    "Single-panel personal asset management for shares, FDs, SIPs, and mutual funds.",
};

/** Root layout loading SF Pro Display and Telegraf fonts and app-wide providers. */
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn("h-full antialiased", sfPro.variable, telegraf.variable)}
    >
      <body className="flex min-h-full flex-col font-sans">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
