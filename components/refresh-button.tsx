"use client";

import { cn } from "@/lib/utils";
import { RefreshCwIcon } from "lucide-react";
import { useState } from "react";

interface RefreshButtonProps {
  onClick: () => void;
  isRefreshing?: boolean;
  ariaLabel?: string;
  className?: string;
}

/** Icon-only refresh button that rotates smoothly on every click and while refetching. */
export function RefreshButton({
  onClick,
  isRefreshing = false,
  ariaLabel = "Refresh",
  className,
}: RefreshButtonProps) {
  const [spinCount, setSpinCount] = useState(0);

  const handleClick = () => {
    setSpinCount((count) => count + 1);
    onClick();
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={isRefreshing}
      aria-label={ariaLabel}
      className={cn(
        "bg-card text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-primary flex size-11 shrink-0 items-center justify-center rounded-2xl transition-[color,background-color,transform,opacity] duration-200 ease-[cubic-bezier(0.2,0,0,1)] focus-visible:outline-2 focus-visible:outline-offset-2 active:scale-95 disabled:opacity-50",
        className,
      )}
    >
      <span
        className="inline-flex transition-transform duration-500 ease-[cubic-bezier(0.2,0,0,1)]"
        style={{ transform: `rotate(${spinCount * 360}deg)` }}
      >
        <RefreshCwIcon
          className={cn("size-4", isRefreshing && "animate-spin")}
          strokeWidth={1.75}
        />
      </span>
    </button>
  );
}
