import { Layers } from "lucide-react";
import * as React from "react";
import { PortfolioPreview } from "./portfolio-preview";

/** Renders the Asset Flow icon badge and wordmark. */
function BrandMark() {
  return (
    <div className="inline-flex items-center gap-2.5">
      <span className="bg-primary text-primary-foreground flex size-9 items-center justify-center rounded-2xl">
        <Layers className="size-4" strokeWidth={1.75} aria-hidden="true" />
      </span>
      <span className="header-text text-base">Asset Flow</span>
    </div>
  );
}

/** Renders the borderless 40/60 split layout for public auth pages. */
export function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <main className="bg-background grid min-h-dvh w-full grid-cols-1 overflow-x-clip lg:h-dvh lg:grid-cols-[2fr_3fr] lg:overflow-hidden">
      <section className="flex flex-col justify-center px-6 py-6 sm:px-10 lg:px-12 xl:px-16">
        <div className="mb-6 flex justify-center lg:hidden">
          <BrandMark />
        </div>
        <div className="mx-auto w-full max-w-sm">{children}</div>
      </section>

      <aside
        aria-label="Product overview"
        className="hidden p-3 lg:flex lg:min-h-0"
      >
        <div className="bg-card text-card-foreground flex w-full flex-col justify-between gap-6 rounded-[32px] p-8 xl:gap-8 xl:p-10">
          <BrandMark />

          <div className="space-y-4">
            <h2 className="header-text max-w-lg text-3xl leading-[1.15] xl:text-4xl">
              Track every holding in one ledger
            </h2>
            <p className="subtext max-w-md">
              Monitor shares, fixed deposits, SIPs, and mutual funds with a
              single view of allocation and returns.
            </p>
          </div>

          <PortfolioPreview />
        </div>
      </aside>
    </main>
  );
}
