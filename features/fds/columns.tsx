import { StatusPill } from "@/components/data-table/status-pill";
import { RollingNumber } from "@/components/rolling-number";
import type {
  DataTableColumn,
  StatusTone,
} from "@/components/data-table/types";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { BankAccount, Member } from "@/features/directory/types";
import {
  resolveBankName,
  resolveMemberNames,
} from "@/features/directory/utils";
import { MoreHorizontalIcon, PencilIcon, Trash2Icon } from "lucide-react";
import {
  COMPOUNDING_OPTIONS,
  FD_HOLDER_LABELS,
  PAYOUT_OPTIONS,
} from "./schemas";
import type { FdStatus, FixedDeposit } from "./types";
import { formatFdPeriod } from "./utils";

const CURRENCY_FORMATTER = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

const DATE_FORMATTER = new Intl.DateTimeFormat("en-IN", {
  day: "2-digit",
  month: "short",
  year: "numeric",
});

export const FD_STATUS_META: Record<
  FdStatus,
  { label: string; tone: StatusTone }
> = {
  active: { label: "Active", tone: "success" },
  maturing: { label: "Maturing", tone: "warning" },
  matured: { label: "Matured", tone: "danger" },
};

export interface FdRowActions {
  onEdit: (fd: FixedDeposit) => void;
  onDelete: (fd: FixedDeposit) => void;
  showAmount?: boolean;
  banks?: BankAccount[];
  members?: Member[];
}

/** Formats FD holder label with any linked live-resolved member names. */
function getHolderSummary(fd: FixedDeposit, members: Member[]): string {
  const names = resolveMemberNames(members, fd.memberIds, fd.memberNames);
  const base = FD_HOLDER_LABELS[fd.holder];
  return names.length > 0 ? `${base} · ${names.join(", ")}` : base;
}

/** Resolves the display label for an FD's interest/payout frequency. */
function getInterestLabel(fd: FixedDeposit): string {
  const options =
    fd.fdType === "cumulative" ? COMPOUNDING_OPTIONS : PAYOUT_OPTIONS;
  const value =
    fd.fdType === "cumulative"
      ? fd.compoundingFrequency
      : fd.interestPayoutFrequency;
  return options.find((opt) => opt.value === value)?.label ?? "—";
}

/** Formats an amount in INR with no decimal places. */
export function formatInr(amount: number): string {
  return CURRENCY_FORMATTER.format(amount);
}

/** Formats an ISO date string into `DD MMM YYYY`. */
export function formatFdDate(isoDate: string): string {
  return DATE_FORMATTER.format(new Date(`${isoDate}T00:00:00`));
}

/** Renders the row actions dropdown menu with Edit and Delete controls. */
function FdActionsMenu({
  fd,
  onEdit,
  onDelete,
}: { fd: FixedDeposit } & FdRowActions) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          onClick={(event) => event.stopPropagation()}
          aria-label={`Actions for ${fd.name}`}
          className="text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-primary inline-flex size-8 items-center justify-center rounded-xl transition-colors focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          <MoreHorizontalIcon className="size-4" strokeWidth={1.75} />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        onClick={(event) => event.stopPropagation()}
        className="w-36 min-w-36 ring-0"
      >
        <DropdownMenuItem onSelect={() => onEdit(fd)}>
          <PencilIcon strokeWidth={1.75} />
          Edit
        </DropdownMenuItem>
        <DropdownMenuItem variant="destructive" onSelect={() => onDelete(fd)}>
          <Trash2Icon strokeWidth={1.75} />
          Delete
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** Builds desktop Fixed Deposits table column definitions wired to row actions. */
export function createFdColumns({
  onEdit,
  onDelete,
  showAmount = true,
  banks = [],
  members = [],
}: FdRowActions): DataTableColumn<FixedDeposit>[] {
  return [
    {
      id: "fdNumber",
      header: "FD number",
      cell: (fd) => (
        <span className="text-foreground font-medium tabular-nums">
          {fd.fdNumber || "—"}
        </span>
      ),
    },
    {
      id: "name",
      header: "FD name",
      cell: (fd) => (
        <div className="flex flex-col">
          <span className="text-foreground font-medium">{fd.name}</span>
          <span className="text-muted-foreground text-xs">
            {getHolderSummary(fd, members)}
          </span>
        </div>
      ),
    },
    {
      id: "principal",
      header: "Principal",
      align: "right",
      cell: (fd) => (
        <span
          aria-label={showAmount ? undefined : "Amount hidden"}
          className="text-foreground font-medium tabular-nums"
        >
          <RollingNumber
            value={formatInr(fd.principal)}
            masked={!showAmount}
          />
        </span>
      ),
    },
    {
      id: "rate",
      header: "Rate",
      align: "right",
      cell: (fd) => (
        <span className="text-foreground tabular-nums">
          {fd.interestRate.toFixed(2)}%
        </span>
      ),
    },
    {
      id: "maturityDate",
      header: "Maturity date",
      cell: (fd) => (
        <span className="text-foreground whitespace-nowrap tabular-nums">
          {formatFdDate(fd.maturityDate)}
        </span>
      ),
    },
    {
      id: "interest",
      header: "Interest",
      cell: (fd) => (
        <span className="text-foreground whitespace-nowrap">
          {getInterestLabel(fd)}
        </span>
      ),
    },
    {
      id: "bank",
      header: "Interest in bank",
      cell: (fd) => (
        <span className="text-foreground whitespace-nowrap">
          {resolveBankName(banks, fd.bankId, fd.bank) || "—"}
        </span>
      ),
    },
    {
      id: "autoRenewal",
      header: "Auto renew",
      cell: (fd) => (
        <StatusPill tone={fd.autoRenewal ? "success" : "neutral"}>
          {fd.autoRenewal ? "On" : "Off"}
        </StatusPill>
      ),
    },
    {
      id: "actions",
      header: "",
      align: "right",
      className: "w-12",
      cell: (fd) => (
        <FdActionsMenu fd={fd} onEdit={onEdit} onDelete={onDelete} />
      ),
    },
  ];
}

/** Stacked mobile card layout rendered below the `md` breakpoint. */
export function FdMobileCard({
  fd,
  onEdit,
  onDelete,
  showAmount = true,
  banks = [],
  members = [],
}: { fd: FixedDeposit } & FdRowActions) {
  const bankLabel = resolveBankName(banks, fd.bankId, fd.bank);
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-foreground truncate font-medium">{fd.name}</p>
          <p className="text-muted-foreground text-xs tabular-nums">
            {bankLabel ? `${bankLabel} · ` : ""}
            {fd.fdNumber ? `${fd.fdNumber} · ` : ""}
            {getHolderSummary(fd, members)}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <StatusPill tone={fd.autoRenewal ? "success" : "neutral"}>
            {fd.autoRenewal ? "Auto renew" : formatFdPeriod(fd)}
          </StatusPill>
          <FdActionsMenu fd={fd} onEdit={onEdit} onDelete={onDelete} />
        </div>
      </div>
      <div className="flex items-end justify-between gap-3">
        <p
          aria-label={showAmount ? undefined : "Amount hidden"}
          className="font-display text-foreground text-lg font-medium tabular-nums"
        >
          <RollingNumber
            value={formatInr(fd.principal)}
            masked={!showAmount}
          />
        </p>
        <p className="text-muted-foreground text-right text-xs tabular-nums">
          {fd.interestRate.toFixed(2)}% · {getInterestLabel(fd)} ·{" "}
          {formatFdDate(fd.maturityDate)}
        </p>
      </div>
    </div>
  );
}
