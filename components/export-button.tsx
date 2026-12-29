"use client";

import { cn } from "@/lib/utils";
import { DownloadIcon, Loader2Icon } from "lucide-react";

interface ExportButtonProps {
  onClick: () => void;
  isExporting?: boolean;
  label?: string;
  className?: string;
}

/** Reusable borderless export button with smooth press and loading states. */
export function ExportButton({
  onClick,
  isExporting = false,
  label = "Export",
  className,
}: ExportButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={isExporting}
      className={cn(
        "bg-card text-foreground hover:bg-muted focus-visible:outline-primary flex h-11 shrink-0 items-center gap-2 rounded-2xl px-4 text-sm font-medium transition-[color,background-color,transform,opacity] duration-200 ease-[cubic-bezier(0.2,0,0,1)] focus-visible:outline-2 focus-visible:outline-offset-2 active:scale-[0.97] disabled:opacity-50",
        className,
      )}
    >
      {isExporting ? (
        <Loader2Icon
          className="size-4 shrink-0 animate-spin"
          strokeWidth={1.75}
        />
      ) : (
        <DownloadIcon className="size-4 shrink-0" strokeWidth={1.75} />
      )}
      <span className="translate-y-[0.06em] leading-none">
        {isExporting ? "Exporting..." : label}
      </span>
    </button>
  );
}
