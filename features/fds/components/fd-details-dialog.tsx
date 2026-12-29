"use client";

import { StatusPill } from "@/components/data-table/status-pill";
import { FormSectionDivider } from "@/components/form-dialog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { BankAccount, Member } from "@/features/directory/types";
import {
  resolveBankName,
  resolveMemberNames,
} from "@/features/directory/utils";
import { maskAmount, usePrivacyStore } from "@/lib/privacy-store";
import { PencilIcon, Trash2Icon } from "lucide-react";
import { FD_STATUS_META, formatFdDate, formatInr } from "../columns";
import {
  AUTO_RENEWAL_INSTRUCTION_OPTIONS,
  COMPOUNDING_OPTIONS,
  FD_HOLDER_LABELS,
  FD_TYPE_OPTIONS,
  PAYOUT_OPTIONS,
} from "../schemas";
import type { FixedDeposit } from "../types";
import { formatFdPeriod, getFdStatus } from "../utils";

interface FdDetailsDialogProps {
  fd: FixedDeposit | null;
  banks: BankAccount[];
  members: Member[];
  onOpenChange: (open: boolean) => void;
  onEdit: (fd: FixedDeposit) => void;
  onDelete: (fd: FixedDeposit) => void;
}

/** Finds a display label from an option array by value. */
function findLabel(
  options: readonly { value: string; label: string }[],
  value: string | null,
): string {
  return options.find((opt) => opt.value === value)?.label ?? "—";
}

/** Renders a single label/value pair inside the FD details dialog. */
function DetailItem({
  label,
  value,
  numeric = false,
}: {
  label: string;
  value: string;
  numeric?: boolean;
}) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-muted-foreground text-xs font-medium">{label}</span>
      <span
        className={
          numeric
            ? "text-foreground text-sm font-medium tabular-nums"
            : "text-foreground text-sm font-medium"
        }
      >
        {value}
      </span>
    </div>
  );
}

/** Read-only dialog displaying all entered FD details with Edit, Delete, and amount masking. */
export function FdDetailsDialog({
  fd,
  banks,
  members,
  onOpenChange,
  onEdit,
  onDelete,
}: FdDetailsDialogProps) {
  const showAmounts = usePrivacyStore((state) => state.showAmounts);
  const statusMeta = fd ? FD_STATUS_META[getFdStatus(fd.maturityDate)] : null;
  const bankLabel = fd ? resolveBankName(banks, fd.bankId, fd.bank) : "";
  const memberNames = fd
    ? resolveMemberNames(members, fd.memberIds, fd.memberNames)
    : [];
  const periodLabel = fd ? formatFdPeriod(fd) : "—";

  return (
    <Dialog open={Boolean(fd)} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[88dvh] flex-col gap-0 overflow-hidden p-0 sm:max-w-2xl">
        <DialogHeader className="shrink-0 px-6 pt-6 pb-4">
          <div className="flex items-center gap-3">
            <DialogTitle className="truncate">
              {fd?.name ?? "FD details"}
            </DialogTitle>
            {statusMeta ? (
              <StatusPill tone={statusMeta.tone}>{statusMeta.label}</StatusPill>
            ) : null}
          </div>
          <DialogDescription className="tabular-nums">
            {fd?.fdNumber ? `FD ${fd.fdNumber}` : "No FD number recorded"}
          </DialogDescription>
        </DialogHeader>

        <div className="bg-border/60 h-px w-full shrink-0" />

        {fd ? (
          <div
            data-lenis-prevent
            className="no-scrollbar min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 py-5"
          >
            <div className="flex flex-col gap-6">
              <section className="flex flex-col gap-3">
                <h3 className="header-text text-foreground text-sm">
                  Basic FD details
                </h3>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <DetailItem label="FD name" value={fd.name} />
                  <DetailItem
                    label="FD number"
                    value={fd.fdNumber || "—"}
                    numeric
                  />
                  <DetailItem
                    label="FD type"
                    value={findLabel(FD_TYPE_OPTIONS, fd.fdType)}
                  />
                  <DetailItem
                    label="FD holder"
                    value={FD_HOLDER_LABELS[fd.holder]}
                  />
                  {memberNames.length > 0 ? (
                    <DetailItem
                      label={fd.holder === "joint" ? "Joint members" : "Member"}
                      value={memberNames.join(", ")}
                    />
                  ) : null}
                </div>
              </section>

              <FormSectionDivider />

              <section className="flex flex-col gap-3">
                <h3 className="header-text text-foreground text-sm">
                  Investment details
                </h3>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <DetailItem
                    label="Principal amount"
                    value={maskAmount(formatInr(fd.principal), showAmounts)}
                    numeric
                  />
                  <DetailItem
                    label="Interest rate"
                    value={`${fd.interestRate.toFixed(2)}%`}
                    numeric
                  />
                  <DetailItem
                    label="Investment date"
                    value={formatFdDate(fd.investmentDate)}
                    numeric
                  />
                  <DetailItem label="Period" value={periodLabel} numeric />
                  {fd.fdType === "cumulative" ? (
                    <DetailItem
                      label="Interest"
                      value={findLabel(
                        COMPOUNDING_OPTIONS,
                        fd.compoundingFrequency,
                      )}
                    />
                  ) : (
                    <DetailItem
                      label="Interest payout frequency"
                      value={findLabel(
                        PAYOUT_OPTIONS,
                        fd.interestPayoutFrequency,
                      )}
                    />
                  )}
                  <DetailItem
                    label="Interest in bank"
                    value={bankLabel || "—"}
                  />
                </div>
              </section>

              <FormSectionDivider />

              <section className="flex flex-col gap-3">
                <h3 className="header-text text-foreground text-sm">
                  Maturity details
                </h3>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <DetailItem
                    label="Maturity date"
                    value={formatFdDate(fd.maturityDate)}
                    numeric
                  />
                  <DetailItem
                    label="Auto renewal"
                    value={fd.autoRenewal ? "On" : "Off"}
                  />
                  {fd.autoRenewal ? (
                    <DetailItem
                      label="Renewal instructions"
                      value={findLabel(
                        AUTO_RENEWAL_INSTRUCTION_OPTIONS,
                        fd.renewalInstruction,
                      )}
                    />
                  ) : null}
                </div>
              </section>
            </div>
          </div>
        ) : null}

        <div className="bg-border/60 h-px w-full shrink-0" />

        <DialogFooter className="bg-card shrink-0 px-6 py-4 sm:justify-between">
          <Button
            type="button"
            variant="ghost"
            disabled={!fd}
            onClick={() => {
              if (fd) {
                onOpenChange(false);
                onDelete(fd);
              }
            }}
            className="bg-tertiary-soft text-tertiary hover:bg-tertiary/20 hover:text-tertiary h-10 gap-2 rounded-xl px-4 transition-[background-color,transform] duration-200 active:scale-[0.97]"
          >
            <Trash2Icon className="size-4 shrink-0" strokeWidth={1.75} />
            <span className="translate-y-[0.04em] leading-none">Delete</span>
          </Button>
          <Button
            type="button"
            disabled={!fd}
            onClick={() => {
              if (fd) {
                onOpenChange(false);
                onEdit(fd);
              }
            }}
            className="bg-foreground text-background hover:bg-foreground/90 h-10 gap-2 rounded-xl px-5 transition-[background-color,transform] duration-200 active:scale-[0.97]"
          >
            <PencilIcon className="size-4 shrink-0" strokeWidth={1.75} />
            <span className="translate-y-[0.04em] leading-none">Edit</span>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
