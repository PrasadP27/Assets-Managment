"use client"

import {
  LandmarkIcon,
  LayersIcon,
  PencilIcon,
  RepeatIcon,
  Trash2Icon,
} from "lucide-react"
import { StatusPill } from "@/components/data-table/status-pill"
import { FormSectionDivider } from "@/components/form-dialog"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import type { BankAccount } from "@/features/directory/types"
import { resolveBankName } from "@/features/directory/utils"
import { formatFdPeriod } from "@/features/fds/utils"
import {
  formatDecimal,
  formatInr,
  formatIsoDate,
  formatOrdinalDay,
} from "@/lib/format"
import { maskAmount, usePrivacyStore } from "@/lib/privacy-store"
import { cn } from "@/lib/utils"
import { MF_SIP_FREQUENCY_LABELS } from "../schemas"
import type { MutualFund, RdRecord, RdStatus, SipItem } from "../types"
import { getRdStatus, getSipCategory, getSipTitle } from "../utils"

const RD_STATUS_LABELS: Record<RdStatus, string> = {
  active: "Active",
  maturing: "Maturing",
  matured: "Matured",
}

interface SipDetailsDialogProps {
  item: SipItem | null
  banks: BankAccount[]
  onOpenChange: (open: boolean) => void
  onEditRd: (rd: RdRecord) => void
  onDeleteRd: (rd: RdRecord) => void
  onEditMf: (mf: MutualFund) => void
  onDeleteMf: (mf: MutualFund) => void
}

/** Renders a single label/value pair inside the SIP/RD details dialog. */
function DetailItem({
  label,
  value,
  numeric = false,
}: {
  label: string
  value: string
  numeric?: boolean
}) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      <span
        className={cn(
          "text-sm font-medium text-foreground",
          numeric && "tabular-nums"
        )}
      >
        {value}
      </span>
    </div>
  )
}

/** Read-only dialog showing RD, SIP, or Lump sum details with sticky Edit and Delete actions. */
export function SipDetailsDialog({
  item,
  banks,
  onOpenChange,
  onEditRd,
  onDeleteRd,
  onEditMf,
  onDeleteMf,
}: SipDetailsDialogProps) {
  const showAmounts = usePrivacyStore((state) => state.showAmounts)
  const category = item ? getSipCategory(item) : null
  const title = item ? getSipTitle(item, banks) : "Details"
  const bankLabel = item
    ? resolveBankName(banks, item.data.bankId, item.data.bankName ?? "")
    : ""

  const pillLabel =
    category === "rd" ? "RD" : category === "sip" ? "SIP" : "Lump sum"

  return (
    <Dialog open={Boolean(item)} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[88dvh] flex-col gap-0 overflow-hidden p-0 sm:max-w-2xl">
        <DialogHeader className="shrink-0 px-6 pt-6 pb-4">
          <div className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className={cn(
                "flex size-9 shrink-0 items-center justify-center rounded-xl",
                category === "rd"
                  ? "bg-comp-2-soft text-amber-900 dark:text-comp-2"
                  : category === "sip"
                    ? "bg-primary-soft text-emerald-900 dark:text-primary"
                    : "bg-brand-secondary-soft text-violet-900 dark:text-brand-secondary"
              )}
            >
              {category === "rd" ? (
                <LandmarkIcon className="size-4" strokeWidth={1.75} />
              ) : category === "sip" ? (
                <RepeatIcon className="size-4" strokeWidth={1.75} />
              ) : (
                <LayersIcon className="size-4" strokeWidth={1.75} />
              )}
            </span>
            <DialogTitle className="truncate">{title}</DialogTitle>
            {category ? (
              <StatusPill
                tone={
                  category === "rd"
                    ? "warning"
                    : category === "sip"
                      ? "success"
                      : "neutral"
                }
                className={
                  category === "lump_sum"
                    ? "bg-brand-secondary-soft text-violet-900 dark:text-brand-secondary"
                    : undefined
                }
              >
                {pillLabel}
              </StatusPill>
            ) : null}
          </div>
          <DialogDescription className="tabular-nums">
            {item?.kind === "rd"
              ? "Recurring deposit details"
              : item?.data.folioNumber
                ? `Folio ${item.data.folioNumber}`
                : "Mutual fund details"}
          </DialogDescription>
        </DialogHeader>

        <div className="h-px w-full shrink-0 bg-border/60" />

        {item ? (
          <div
            data-lenis-prevent
            className="no-scrollbar min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 py-5"
          >
            <div className="flex flex-col gap-6">
              {item.kind === "rd" ? (
                <>
                  <section className="flex flex-col gap-3">
                    <h3 className="header-text text-sm text-foreground">
                      Deposit details
                    </h3>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <DetailItem
                        label="Amount"
                        value={maskAmount(
                          formatInr(item.data.depositAmount),
                          showAmounts
                        )}
                        numeric
                      />
                      <DetailItem
                        label="Interest rate"
                        value={`${item.data.interestRate.toFixed(2)}%`}
                        numeric
                      />
                      <DetailItem label="Bank" value={bankLabel || "—"} />
                      <DetailItem
                        label="Status"
                        value={RD_STATUS_LABELS[getRdStatus(item.data)]}
                      />
                    </div>
                  </section>

                  <FormSectionDivider />

                  <section className="flex flex-col gap-3">
                    <h3 className="header-text text-sm text-foreground">
                      Period &amp; dates
                    </h3>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <DetailItem
                        label="Period"
                        value={
                          item.data.period && item.data.periodUnit
                            ? formatFdPeriod({
                                tenure: item.data.period,
                                tenureUnit: item.data.periodUnit,
                              })
                            : "—"
                        }
                        numeric
                      />
                      <DetailItem
                        label="Start date"
                        value={formatIsoDate(item.data.startDate)}
                        numeric
                      />
                      <DetailItem
                        label="End date"
                        value={
                          item.data.endDate ?? item.data.maturityDate
                            ? formatIsoDate(
                                (item.data.endDate ??
                                  item.data.maturityDate) as string
                              )
                            : "—"
                        }
                        numeric
                      />
                    </div>
                  </section>
                </>
              ) : (
                <>
                  <section className="flex flex-col gap-3">
                    <h3 className="header-text text-sm text-foreground">
                      Fund details
                    </h3>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <DetailItem label="Fund name" value={item.data.fundName} />
                      <DetailItem
                        label="Folio number"
                        value={item.data.folioNumber || "—"}
                        numeric
                      />
                      <DetailItem
                        label="Scheme type"
                        value={
                          item.data.planType === "direct" ? "Direct" : "Regular"
                        }
                      />
                      <DetailItem
                        label="Investment type"
                        value={
                          item.data.investmentType === "sip"
                            ? "SIP"
                            : "Lump sum"
                        }
                      />
                    </div>
                  </section>

                  <FormSectionDivider />

                  <section className="flex flex-col gap-3">
                    <h3 className="header-text text-sm text-foreground">
                      {item.data.investmentType === "sip"
                        ? "SIP details"
                        : "Lump sum details"}
                    </h3>
                    {item.data.investmentType === "sip" ? (
                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <DetailItem
                          label="Amount"
                          value={maskAmount(
                            formatInr(item.data.sipAmount ?? 0),
                            showAmounts
                          )}
                          numeric
                        />
                        <DetailItem
                          label="Frequency"
                          value={
                            item.data.frequency
                              ? MF_SIP_FREQUENCY_LABELS[item.data.frequency]
                              : "—"
                          }
                        />
                        <DetailItem
                          label="Start date"
                          value={
                            item.data.startDate
                              ? formatIsoDate(item.data.startDate)
                              : "—"
                          }
                          numeric
                        />
                        <DetailItem
                          label="End date"
                          value={
                            item.data.endDate
                              ? formatIsoDate(item.data.endDate)
                              : "—"
                          }
                          numeric
                        />
                        {item.data.installmentDay ? (
                          <DetailItem
                            label="Installment day"
                            value={formatOrdinalDay(item.data.installmentDay)}
                            numeric
                          />
                        ) : null}
                        <DetailItem
                          label="Total invested"
                          value={maskAmount(
                            formatInr(item.data.totalInvested),
                            showAmounts
                          )}
                          numeric
                        />
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <DetailItem
                          label="Amount"
                          value={maskAmount(
                            formatInr(
                              item.data.investmentAmount ??
                                item.data.totalInvested
                            ),
                            showAmounts
                          )}
                          numeric
                        />
                        <DetailItem
                          label="Investment date"
                          value={
                            item.data.investmentDate
                              ? formatIsoDate(item.data.investmentDate)
                              : "—"
                          }
                          numeric
                        />
                        <DetailItem
                          label="Purchase NAV"
                          value={
                            item.data.purchaseNav
                              ? maskAmount(
                                  formatInr(item.data.purchaseNav, true),
                                  showAmounts
                                )
                              : "—"
                          }
                          numeric
                        />
                        <DetailItem
                          label="Units"
                          value={
                            item.data.totalUnits > 0
                              ? formatDecimal(item.data.totalUnits, 3)
                              : "—"
                          }
                          numeric
                        />
                      </div>
                    )}
                  </section>

                  <FormSectionDivider />

                  <section className="flex flex-col gap-3">
                    <h3 className="header-text text-sm text-foreground">
                      Bank details
                    </h3>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <DetailItem label="Bank" value={bankLabel || "—"} />
                    </div>
                  </section>
                </>
              )}
            </div>
          </div>
        ) : null}

        <div className="h-px w-full shrink-0 bg-border/60" />

        <DialogFooter className="shrink-0 bg-card px-6 py-4 sm:justify-between">
          <Button
            type="button"
            variant="ghost"
            disabled={!item}
            onClick={() => {
              if (!item) return
              onOpenChange(false)
              if (item.kind === "rd") onDeleteRd(item.data)
              else onDeleteMf(item.data)
            }}
            className="h-10 gap-2 rounded-xl bg-tertiary-soft px-4 text-tertiary transition-[background-color,transform] duration-200 hover:bg-tertiary/20 hover:text-tertiary active:scale-[0.97]"
          >
            <Trash2Icon className="size-4 shrink-0" strokeWidth={1.75} />
            <span className="translate-y-[0.04em] leading-none">Delete</span>
          </Button>
          <Button
            type="button"
            disabled={!item}
            onClick={() => {
              if (!item) return
              onOpenChange(false)
              if (item.kind === "rd") onEditRd(item.data)
              else onEditMf(item.data)
            }}
            className="h-10 gap-2 rounded-xl bg-foreground px-5 text-background transition-[background-color,transform] duration-200 hover:bg-foreground/90 active:scale-[0.97]"
          >
            <PencilIcon className="size-4 shrink-0" strokeWidth={1.75} />
            <span className="translate-y-[0.04em] leading-none">Edit</span>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
