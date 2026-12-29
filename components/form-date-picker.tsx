"use client";

import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { CalendarIcon } from "lucide-react";
import { useState } from "react";

interface FormDatePickerProps {
  id?: string;
  value: string;
  onValueChange: (isoDate: string) => void;
  placeholder?: string;
  className?: string;
}

const START_MONTH = new Date(1990, 0);
const END_MONTH = new Date(2060, 11);

/** Parses an ISO `YYYY-MM-DD` string into a local `Date` without UTC shifting. */
function parseLocalIsoDate(isoDate: string): Date | undefined {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!match) return undefined;
  const date = new Date(
    Number(match[1]),
    Number(match[2]) - 1,
    Number(match[3]),
  );
  return Number.isNaN(date.getTime()) ? undefined : date;
}

/** Borderless shadcn popover calendar input bound to ISO `YYYY-MM-DD` strings. */
export function FormDatePicker({
  id,
  value,
  onValueChange,
  placeholder = "Pick a date",
  className,
}: FormDatePickerProps) {
  const [open, setOpen] = useState(false);
  const selected = parseLocalIsoDate(value);

  const handleSelect = (next: Date | undefined) => {
    onValueChange(next ? format(next, "yyyy-MM-dd") : "");
    if (next) setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          id={id}
          type="button"
          className={cn(
            "bg-muted/60 hover:bg-muted focus-visible:outline-primary flex h-11 w-full min-w-0 items-center gap-2.5 rounded-2xl px-3.5 text-left text-sm font-medium transition-colors duration-200 ease-[cubic-bezier(0.2,0,0,1)] focus-visible:outline-2 focus-visible:outline-offset-2",
            selected ? "text-foreground" : "text-muted-foreground",
            className,
          )}
        >
          <CalendarIcon
            className="text-muted-foreground size-4 shrink-0"
            strokeWidth={1.75}
          />
          <span className="translate-y-[0.04em] truncate leading-none tabular-nums">
            {selected ? format(selected, "dd MMM yyyy") : placeholder}
          </span>
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        data-lenis-prevent
        className="bg-popover w-auto rounded-3xl border-0 p-0 shadow-[var(--shadow-popover)] ring-0"
      >
        <Calendar
          mode="single"
          selected={selected}
          defaultMonth={selected}
          onSelect={handleSelect}
          captionLayout="dropdown"
          startMonth={START_MONTH}
          endMonth={END_MONTH}
          className="bg-transparent"
        />
      </PopoverContent>
    </Popover>
  );
}
