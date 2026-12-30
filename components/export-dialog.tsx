"use client";

import { SegmentedControl } from "@/components/segmented-control";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  exportRowsToExcel,
  filterRowsByDateRange,
  getFinancialYearOptions,
  getFinancialYearStart,
  type ExcelColumn,
} from "@/lib/export-excel";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import {
  CalendarIcon,
  ChevronDownIcon,
  DownloadIcon,
  Loader2Icon,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useMemo, useState } from "react";
import type { DateRange } from "react-day-picker";
import { toast } from "sonner";

type ExportMode = "fy" | "range";

export interface ExportScopeOption {
  value: string;
  label: string;
}

export interface ExportDialogProps<T> {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  dateFieldLabel: string;
  rows: T[];
  columns: ExcelColumn<T>[];
  sheetName: string;
  fileNamePrefix: string;
  getDate: (row: T) => string;
  itemLabel: [singular: string, plural: string];
  scopeLabel?: string;
  scopeOptions?: ExportScopeOption[];
  scopeValue?: string;
  onScopeChange?: (value: string) => void;
}

const MODE_OPTIONS: { value: ExportMode; label: string }[] = [
  { value: "fy", label: "Financial year" },
  { value: "range", label: "Date range" },
];
const EASE_OUT = [0.2, 0, 0, 1] as const;

/** Formats a selected `DateRange` for display inside the picker trigger button. */
function formatRangeLabel(range: DateRange | undefined): string {
  if (!range?.from) return "Pick a date range";
  if (!range.to) return format(range.from, "dd MMM yyyy");
  return `${format(range.from, "dd MMM yyyy")} - ${format(range.to, "dd MMM yyyy")}`;
}

/** Reusable Excel export dialog with FY dropdown, shadcn range date picker, and built-in export handling. */
export function ExportDialog<T>({
  open,
  onOpenChange,
  title,
  dateFieldLabel,
  rows,
  columns,
  sheetName,
  fileNamePrefix,
  getDate,
  itemLabel,
  scopeLabel = "Include",
  scopeOptions,
  scopeValue,
  onScopeChange,
}: ExportDialogProps<T>) {
  const fyOptions = useMemo(
    () => getFinancialYearOptions(rows.map(getDate)),
    [rows, getDate],
  );
  const defaultFy = getFinancialYearStart();
  const [mode, setMode] = useState<ExportMode>("fy");
  const [selectedFy, setSelectedFy] = useState(String(defaultFy));
  const [dateRange, setDateRange] = useState<DateRange | undefined>({
    from: new Date(defaultFy, 3, 1),
    to: new Date(defaultFy + 1, 2, 31),
  });
  const [isExporting, setIsExporting] = useState(false);

  const activeFy =
    fyOptions.find((opt) => String(opt.startYear) === selectedFy) ??
    fyOptions[0];
  const rangeFrom =
    mode === "fy"
      ? activeFy.from
      : dateRange?.from
        ? format(dateRange.from, "yyyy-MM-dd")
        : "";
  const rangeTo =
    mode === "fy"
      ? activeFy.to
      : dateRange?.to
        ? format(dateRange.to, "yyyy-MM-dd")
        : rangeFrom;
  const matchedRows = useMemo(
    () => filterRowsByDateRange(rows, getDate, rangeFrom, rangeTo),
    [rows, getDate, rangeFrom, rangeTo],
  );
  const countText = `${matchedRows.length} ${matchedRows.length === 1 ? itemLabel[0] : itemLabel[1]}`;
  const suffix =
    mode === "fy"
      ? activeFy.label.replace(" ", "-")
      : `${rangeFrom || "all"}-to-${rangeTo || "all"}`;

  const handleExport = async () => {
    if (matchedRows.length === 0) return;
    setIsExporting(true);
    try {
      await exportRowsToExcel({
        rows: matchedRows,
        columns,
        sheetName,
        fileName: `${fileNamePrefix}-${suffix}.xlsx`,
      });
      toast.success(`Exported ${countText}`);
      onOpenChange(false);
    } catch {
      toast.error(`Could not export ${itemLabel[1]}. Please try again`);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="p-6 sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            Filter export by {dateFieldLabel}.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4">
          {scopeOptions && scopeOptions.length > 0 && onScopeChange ? (
            <div className="flex flex-col gap-1.5">
              <span className="text-muted-foreground text-xs font-medium">
                {scopeLabel}
              </span>
              <SegmentedControl
                ariaLabel={scopeLabel}
                options={scopeOptions}
                value={scopeValue ?? scopeOptions[0].value}
                onChange={onScopeChange}
                variant="muted"
                size="lg"
              />
            </div>
          ) : null}

          <SegmentedControl
            ariaLabel="Export date mode"
            options={MODE_OPTIONS}
            value={mode}
            onChange={setMode}
            variant="muted"
            size="lg"
          />

          <AnimatePresence mode="wait" initial={false}>
            {mode === "fy" ? (
              <motion.div
                key="fy"
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16, ease: EASE_OUT }}
                className="flex flex-col gap-1.5"
              >
                <span className="text-muted-foreground text-xs font-medium">
                  Financial year
                </span>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button
                      type="button"
                      className="bg-muted/60 text-foreground hover:bg-muted focus-visible:outline-primary flex h-11 w-full items-center justify-between gap-2 rounded-2xl px-3.5 text-sm font-medium transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2"
                    >
                      <span className="truncate tabular-nums">
                        {activeFy.label}
                      </span>
                      <ChevronDownIcon
                        className="size-4 shrink-0 opacity-70"
                        strokeWidth={1.75}
                      />
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent
                    align="start"
                    className="bg-popover w-(--radix-dropdown-menu-trigger-width) rounded-2xl border-0 p-1.5 shadow-[var(--shadow-popover)] ring-0"
                  >
                    <DropdownMenuRadioGroup
                      value={selectedFy}
                      onValueChange={setSelectedFy}
                    >
                      {fyOptions.map((opt) => (
                        <DropdownMenuRadioItem
                          key={opt.startYear}
                          value={String(opt.startYear)}
                          className="rounded-xl py-2 pr-8 pl-3 text-sm tabular-nums"
                        >
                          {opt.label}
                        </DropdownMenuRadioItem>
                      ))}
                    </DropdownMenuRadioGroup>
                  </DropdownMenuContent>
                </DropdownMenu>
              </motion.div>
            ) : (
              <motion.div
                key="range"
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16, ease: EASE_OUT }}
                className="flex flex-col gap-1.5"
              >
                <span className="text-muted-foreground text-xs font-medium">
                  Date range
                </span>
                <Popover>
                  <PopoverTrigger asChild>
                    <button
                      type="button"
                      className="bg-muted/60 text-foreground hover:bg-muted focus-visible:outline-primary flex h-11 w-full items-center gap-2.5 rounded-2xl px-3.5 text-left text-sm font-medium transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2"
                    >
                      <CalendarIcon
                        className="text-muted-foreground size-4 shrink-0"
                        strokeWidth={1.75}
                      />
                      <span
                        className={cn(
                          "truncate tabular-nums",
                          !dateRange?.from && "text-muted-foreground",
                        )}
                      >
                        {formatRangeLabel(dateRange)}
                      </span>
                    </button>
                  </PopoverTrigger>
                  <PopoverContent
                    align="start"
                    data-lenis-prevent
                    className="bg-popover max-h-[70dvh] w-auto max-w-[calc(100vw-2rem)] overflow-auto overscroll-contain rounded-3xl border-0 p-0 shadow-[var(--shadow-popover)] ring-0"
                  >
                    <Calendar
                      mode="range"
                      defaultMonth={dateRange?.from}
                      selected={dateRange}
                      onSelect={setDateRange}
                      numberOfMonths={2}
                      className="bg-transparent"
                    />
                  </PopoverContent>
                </Popover>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="ghost"
            disabled={isExporting}
            onClick={() => onOpenChange(false)}
            className="bg-muted/60 hover:bg-muted h-10 rounded-xl"
          >
            Cancel
          </Button>
          <Button
            type="button"
            disabled={isExporting || matchedRows.length === 0}
            onClick={() => void handleExport()}
            className="bg-primary text-primary-foreground hover:bg-primary/90 h-10 gap-2 rounded-xl transition-[background-color,transform,opacity] duration-200 ease-[cubic-bezier(0.2,0,0,1)] active:scale-[0.97]"
          >
            {isExporting ? (
              <Loader2Icon className="size-4 animate-spin" />
            ) : (
              <DownloadIcon className="size-4" strokeWidth={1.75} />
            )}
            <span>{isExporting ? "Exporting..." : "Export Excel"}</span>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
