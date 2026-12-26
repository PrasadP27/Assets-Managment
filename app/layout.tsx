import type { Metadata } from "next"
import localFont from "next/font/local"
import "./globals.css"
import { Providers } from "@/components/providers"
import { cn } from "@/lib/utils"

const sfPro = localFont({
  src: "../public/fonts/SF-Pro-Display.otf",
  variable: "--font-sf-pro",
  display: "swap",
})

const telegraf = localFont({
  src: "../public/fonts/Telegraf.otf",
  variable: "--font-telegraf",
  display: "swap",
})

export const metadata: Metadata = {
  title: "Asset Flow",
  description:
    "Single-panel personal asset management for shares, FDs, SIPs, and mutual funds.",
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn("h-full antialiased", sfPro.variable, telegraf.variable)}
    >
      <body className="min-h-full flex flex-col font-sans">
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}
