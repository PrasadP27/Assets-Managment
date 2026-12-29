"use client";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { ChevronDownIcon } from "lucide-react";

export interface FormSelectOption {
  value: string;
  label: string;
}

interface FormSelectProps {
  id?: string;
  value: string;
  onValueChange: (value: string) => void;
  options: readonly FormSelectOption[];
  placeholder?: string;
  className?: string;
}

/** Borderless dropdown select backed by shadcn `DropdownMenu`. */
export function FormSelect({
  id,
  value,
  onValueChange,
  options,
  placeholder = "Select option",
  className,
}: FormSelectProps) {
  const selected = options.find((opt) => opt.value === value);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          id={id}
          type="button"
          className={cn(
            "bg-muted/60 hover:bg-muted focus-visible:outline-primary flex h-11 w-full min-w-0 items-center justify-between gap-2 rounded-2xl px-3.5 text-left text-sm font-medium transition-colors duration-200 ease-[cubic-bezier(0.2,0,0,1)] focus-visible:outline-2 focus-visible:outline-offset-2",
            selected ? "text-foreground" : "text-muted-foreground",
            className,
          )}
        >
          <span className="translate-y-[0.04em] truncate leading-none">
            {selected?.label ?? placeholder}
          </span>
          <ChevronDownIcon
            className="text-muted-foreground size-4 shrink-0"
            strokeWidth={1.75}
          />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="start"
        className="bg-popover w-(--radix-dropdown-menu-trigger-width) min-w-40 rounded-2xl border-0 p-1.5 shadow-[var(--shadow-popover)] ring-0"
      >
        <DropdownMenuRadioGroup value={value} onValueChange={onValueChange}>
          {options.map((opt) => (
            <DropdownMenuRadioItem
              key={opt.value}
              value={opt.value}
              className="rounded-xl py-2 pr-8 pl-3 text-sm transition-colors duration-150"
            >
              {opt.label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
