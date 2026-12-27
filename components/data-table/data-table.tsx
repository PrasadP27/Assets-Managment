"use client"

import type { ReactNode } from "react"
import { cn } from "@/lib/utils"
import type { ColumnAlign, DataTableColumn } from "./types"

const ALIGN_CLASSES: Record<ColumnAlign, string> = {
  left: "text-left",
  center: "text-center",
  right: "text-right",
}

interface DataTableProps<T> {
  rows: T[]
  columns: DataTableColumn<T>[]
  getRowId: (row: T) => string
  renderMobileCard: (row: T) => ReactNode
  isLoading?: boolean
  loadingRows?: number
  emptyMessage?: string
  errorMessage?: string | null
}

/** Borderless responsive table rendering a desktop grid and stacked mobile cards. */
export function DataTable<T>({
  rows,
  columns,
  getRowId,
  renderMobileCard,
  isLoading = false,
  loadingRows = 5,
  emptyMessage = "No records found",
  errorMessage = null,
}: DataTableProps<T>) {
  if (errorMessage) {
    return (
      <div className="rounded-3xl bg-card p-10 text-center">
        <p className="text-sm font-medium text-foreground">{errorMessage}</p>
      </div>
    )
  }

  return (
    <div className="overflow-hidden rounded-3xl bg-card">
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full border-collapse">
          <thead className="bg-muted/60">
            <tr>
              {columns.map((column) => (
                <th
                  key={column.id}
                  scope="col"
                  className={cn(
                    "px-5 py-3.5 text-xs font-medium whitespace-nowrap text-muted-foreground",
                    ALIGN_CLASSES[column.align ?? "left"],
                    column.className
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
                    <div className="h-6 w-full rounded-xl bg-muted/60" />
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
              rows.map((row) => (
                <tr
                  key={getRowId(row)}
                  className="transition-colors duration-150 hover:bg-muted/40"
                >
                  {columns.map((column) => (
                    <td
                      key={column.id}
                      className={cn(
                        "px-5 py-4 text-sm align-middle text-foreground",
                        ALIGN_CLASSES[column.align ?? "left"],
                        column.className
                      )}
                    >
                      {column.cell(row)}
                    </td>
                  ))}
                </tr>
              ))}
          </tbody>
        </table>
      </div>

      <div className="flex flex-col gap-3 p-3 md:hidden">
        {isLoading &&
          Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className="h-28 rounded-2xl bg-muted/60" />
          ))}
        {!isLoading && rows.length === 0 && (
          <p className="subtext py-8 text-center">{emptyMessage}</p>
        )}
        {!isLoading &&
          rows.map((row) => (
            <div
              key={getRowId(row)}
              className="rounded-2xl bg-background/60 p-4"
            >
              {renderMobileCard(row)}
            </div>
          ))}
      </div>
    </div>
  )
}
