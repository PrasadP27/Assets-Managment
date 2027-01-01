import { AppLogo } from "@/components/app-logo";
import * as React from "react";
import { AuthStage } from "./auth-stage";
import { DotGrid } from "./dot-grid";
import { AuthOverviewPanel } from "./portfolio-preview";

/** Renders the Asset Flow icon badge and wordmark. */
function BrandMark() {
  return (
    <div className="inline-flex items-center gap-2.5">
      <AppLogo className="size-9" />
      <span className="header-text text-base">Asset Flow</span>
    </div>
  );
}

/** Renders the borderless 40/60 split layout for public auth pages. */
export function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <main className="bg-background grid min-h-dvh w-full grid-cols-1 overflow-x-clip lg:h-dvh lg:grid-cols-[2fr_3fr] lg:overflow-hidden">
      <section className="flex min-h-0 flex-col justify-center overflow-y-auto px-6 py-8 sm:px-10 lg:px-12 xl:px-16">
        <div className="mb-8 flex justify-center lg:hidden">
          <BrandMark />
        </div>
        <div className="mx-auto w-full max-w-sm">
          <AuthStage>{children}</AuthStage>
        </div>
      </section>

      <aside
        aria-label="Product overview"
        className="hidden min-h-0 p-3 lg:flex"
      >
        <div className="bg-card text-card-foreground relative flex min-h-0 w-full flex-col gap-6 overflow-hidden rounded-[28px] p-8 xl:p-10">
          <DotGrid
            className="opacity-45 dark:opacity-55"
            shape="circle"
            dotSize={4}
            gap={18}
            proximity={140}
            strength={0.55}
            bounce={0.2}
            tension={0.25}
            returnDuration={0.6}
            shockRadius={320}
            shockStrength={2.5}
            swell={0.4}
            stretch={0.2}
            glow={0.25}
            fade={0}
            intro={true}
          />
          <div className="relative z-10 flex min-h-0 flex-1 flex-col gap-6">
            <BrandMark />
            <AuthOverviewPanel />
          </div>
        </div>
      </aside>
    </main>
  );
}
