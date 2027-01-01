"use client";

import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { motion } from "motion/react";
import type { ReactNode } from "react";
import type { ColumnAlign, DataTableColumn } from "./types";

const EASE_OUT = [0.2, 0, 0, 1] as const;

const ALIGN_CLASSES: Record<ColumnAlign, string> = {
  left: "text-left",
  center: "text-center",
  right: "text-right",
};

interface DataTableProps<T> {
  rows: T[];
  columns: DataTableColumn<T>[];
  getRowId: (row: T) => string;
  renderMobileCard: (row: T) => ReactNode;
  onRowClick?: (row: T) => void;
  getRowClassName?: (row: T) => string | undefined;
  isLoading?: boolean;
  loadingRows?: number;
  emptyMessage?: string;
  errorMessage?: string | null;
}

/** Borderless responsive table rendering a desktop grid and stacked mobile cards. */
export function DataTable<T>({
  rows,
  columns,
  getRowId,
  renderMobileCard,
  onRowClick,
  getRowClassName,
  isLoading = false,
  loadingRows = 5,
  emptyMessage = "No records found",
  errorMessage = null,
}: DataTableProps<T>) {
  if (errorMessage) {
    return (
      <div className="bg-card rounded-3xl p-10 text-center">
        <p className="text-foreground text-sm font-medium">{errorMessage}</p>
      </div>
    );
  }

  return (
    <div className="bg-card overflow-hidden rounded-3xl">
      <div className="no-scrollbar hidden overflow-x-auto overflow-y-hidden md:block">
        <table className="w-full border-collapse">
          <thead className="bg-muted">
            <tr>
              {columns.map((column) => (
                <th
                  key={column.id}
                  scope="col"
                  className={cn(
                    "text-muted-foreground px-4 py-3.5 text-xs font-medium whitespace-nowrap lg:px-5",
                    ALIGN_CLASSES[column.align ?? "left"],
                    column.className,
                  )}
                >
                  {column.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {isLoading &&
              Array.from({ length: loadingRows }).map((_, index) => (
                <tr key={index}>
                  <td colSpan={columns.length} className="px-5 py-4">
                    <Skeleton className="bg-muted/60 h-6 w-full rounded-xl" />
                  </td>
                </tr>
              ))}
            {!isLoading && rows.length === 0 && (
              <tr>
                <td colSpan={columns.length} className="px-5 py-12 text-center">
                  <p className="subtext">{emptyMessage}</p>
                </td>
              </tr>
            )}
            {!isLoading &&
              rows.map((row, index) => (
                <motion.tr
                  key={getRowId(row)}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.22,
                    delay: Math.min(index * 0.03, 0.15),
                    ease: EASE_OUT,
                  }}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  className={cn(
                    "border-border/60 hover:bg-muted/60 border-b transition-colors duration-200 last:border-b-0",
                    onRowClick && "cursor-pointer",
                    getRowClassName?.(row),
                  )}
                >
                  {columns.map((column) => (
                    <td
                      key={column.id}
                      className={cn(
                        "text-foreground px-4 py-4 align-middle text-sm lg:px-5",
                        ALIGN_CLASSES[column.align ?? "left"],
                        column.className,
                      )}
                    >
                      {column.cell(row)}
                    </td>
                  ))}
                </motion.tr>
              ))}
          </tbody>
        </table>
      </div>

      <div className="flex flex-col gap-3 p-3 md:hidden">
        {isLoading &&
          Array.from({ length: 3 }).map((_, index) => (
            <Skeleton key={index} className="bg-muted/60 h-28 rounded-2xl" />
          ))}
        {!isLoading && rows.length === 0 && (
          <p className="subtext py-8 text-center">{emptyMessage}</p>
        )}
        {!isLoading &&
          rows.map((row, index) => (
            <motion.div
              key={getRowId(row)}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.22,
                delay: Math.min(index * 0.03, 0.15),
                ease: EASE_OUT,
              }}
              onClick={onRowClick ? () => onRowClick(row) : undefined}
              className={cn(
                "bg-muted/60 hover:bg-muted rounded-2xl p-4 transition-colors duration-200",
                onRowClick && "cursor-pointer",
                getRowClassName?.(row),
              )}
            >
              {renderMobileCard(row)}
            </motion.div>
          ))}
      </div>
    </div>
  );
}
