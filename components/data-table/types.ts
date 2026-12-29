import type { ReactNode } from "react";

export type ColumnAlign = "left" | "center" | "right";

export interface DataTableColumn<T> {
  id: string;
  header: string;
  align?: ColumnAlign;
  className?: string;
  cell: (row: T) => ReactNode;
}

export interface SortOption {
  value: string;
  label: string;
}

export interface FilterOption {
  value: string;
  label: string;
  active: boolean;
  onToggle: () => void;
}

export interface FilterChip {
  id: string;
  label: string;
  onRemove: () => void;
}

export type StatusTone = "success" | "warning" | "danger" | "neutral";
