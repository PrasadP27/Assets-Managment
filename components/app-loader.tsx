import { AppLogo } from "@/components/app-logo";
import { cn } from "@/lib/utils";

interface AppLoaderProps {
  label?: string;
  className?: string;
}

/** Full-screen Asset Flow auth-check loader with delayed fade-in, breathing mark, and hairline progress bar. */
export function AppLoader({ label = "Loading", className }: AppLoaderProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "bg-background flex min-h-dvh w-full items-center justify-center p-6",
        className,
      )}
    >
      <div className="app-loader-content flex flex-col items-center gap-5">
        <AppLogo className="app-loader-mark size-16 sm:size-20" />
        <div className="flex flex-col items-center gap-3">
          <span className="font-display text-foreground text-base font-medium tracking-[-0.01em]">
            Asset Flow
          </span>
          <span
            aria-hidden="true"
            className="bg-foreground/10 relative block h-0.5 w-28 overflow-hidden rounded-full"
          >
            <span className="app-loader-bar bg-foreground/60 block h-full w-1/3 rounded-full" />
          </span>
        </div>
      </div>
      <span className="sr-only">{label}</span>
    </div>
  );
}
