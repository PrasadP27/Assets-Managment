"use client";

import { useState, type ReactNode } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthListener } from "@/features/auth/components/auth-provider";
import { getQueryClient } from "@/lib/query/client";
import { ReactLenis } from "lenis/react";
import { MotionConfig } from "motion/react";
import { ThemeProvider as NextThemesProvider, useTheme } from "next-themes";
import { Toaster } from "sonner";

/** Renders the borderless Sonner toaster synced to the active color theme. */
function ThemedToaster() {
  const { resolvedTheme } = useTheme();

  return (
    <Toaster
      position="bottom-right"
      theme={resolvedTheme === "dark" ? "dark" : "light"}
      toastOptions={{
        classNames: {
          toast:
            "rounded-2xl! border-0! bg-card! px-4! py-3.5! font-sans! text-foreground! shadow-[var(--shadow-popover)]!",
          title: "text-sm! font-medium! leading-snug!",
          description: "text-xs! opacity-90!",
          success: "bg-primary! text-primary-foreground!",
          error: "bg-destructive! text-destructive-foreground!",
        },
      }}
    />
  );
}

/** Wraps the app with theme, query cache, Motion, Lenis, auth listener, tooltips, and toasts. */
export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(getQueryClient);

  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
    >
      <QueryClientProvider client={queryClient}>
        <MotionConfig reducedMotion="user">
          <ReactLenis
            root
            options={{ autoRaf: true, anchors: true, naiveDimensions: true }}
          >
            <AuthListener />
            <TooltipProvider>
              {children}
              <ThemedToaster />
            </TooltipProvider>
          </ReactLenis>
        </MotionConfig>
      </QueryClientProvider>
    </NextThemesProvider>
  );
}
