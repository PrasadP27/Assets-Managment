"use client"

import { useEffect } from "react"
import { useForm, useWatch } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { Loader2Icon } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { toastFirstError } from "@/features/auth/components/auth-form-parts"
import {
  SIP_INPUT_CLASS,
  SegmentedToggle,
  SipField,
} from "@/features/sips/components/sip-form-ui"
import { formatInr } from "@/lib/format"
import { cn } from "@/lib/utils"
import {
  ENTRY_STATUS_OPTIONS,
  incomeEntrySchema,
  type IncomeEntryFormInput,
} from "../schemas"
import { logIncomeEntry, updateIncomeEntry } from "../service"
import type {
  IncomeEntry,
  IncomeEntryStatus,
  OtherIncomeAsset,
} from "../types"
import { calculateShareAmount, toEntryFormValues } from "../utils"
import { SwitchRow } from "./income-form-sections"

interface LogIncomeDialogProps {
  asset: OtherIncomeAsset | null
  entry?: IncomeEntry | null
  uid: string
  onOpenChange: (open: boolean) => void
  onSaved: (assetId: string) => void
}

/** Dialog reused for adding and editing received, pending, or empty income logs. */
export function LogIncomeDialog({
  asset,
  entry = null,
  uid,
  onOpenChange,
  onSaved,
}: LogIncomeDialogProps) {
  const isEditing = Boolean(entry)
  const {
    register,
    handleSubmit,
    control,
    reset,
    setValue,
    formState: { isSubmitting },
  } = useForm<IncomeEntryFormInput>({
    resolver: zodResolver(incomeEntrySchema),
    defaultValues: toEntryFormValues(asset, entry),
  })

  const grossAmount = useWatch({ control, name: "grossAmount" }) ?? 0
  const status = useWatch({ control, name: "status" }) ?? "received"
  const updateRecurringRate =
    useWatch({ control, name: "updateRecurringRate" }) ?? false
  const isEmpty = status === "empty"
  const mySharePreview =
    asset && !isEmpty
      ? calculateShareAmount(grossAmount, asset.mySharePercent)
      : 0

  useEffect(() => {
    if (!asset) return
    reset(toEntryFormValues(asset, entry))
  }, [asset, entry, reset])

  const handleStatusChange = (next: IncomeEntryStatus) => {
    setValue("status", next, { shouldDirty: true })
    if (next === "empty") {
      setValue("grossAmount", 0)
      setValue("updateRecurringRate", false)
    } else if (asset && grossAmount === 0) {
      setValue(
        "grossAmount",
        asset.incomeMode === "recurring"
          ? (asset.recurringIncome ?? undefined)
          : asset.incomeMode === "lump_sum"
            ? (asset.lumpSumAmount ?? undefined)
            : undefined
      )
    }
  }

  const canUpdateRate =
    !isEmpty &&
    asset?.incomeMode === "recurring" &&
    Number.isFinite(grossAmount) &&
    grossAmount > 0 &&
    grossAmount !== asset.recurringIncome

  const onSubmit = async (values: IncomeEntryFormInput) => {
    if (!asset) return
    try {
      if (entry) {
        await updateIncomeEntry(uid, asset, entry, values)
        toast.success("Log updated")
      } else {
        await logIncomeEntry(uid, asset, values)
        toast.success(
          values.status === "empty"
            ? "Empty period logged"
            : values.status === "received"
              ? "Income logged"
              : "Pending payout recorded"
        )
      }
      onSaved(asset.id)
      onOpenChange(false)
    } catch {
      toast.error(
        entry
          ? "Could not update log. Please try again"
          : "Could not save log. Please try again"
      )
    }
  }

  return (
    <Dialog open={Boolean(asset)} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85dvh] overflow-y-auto p-6 sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Edit log" : "Add log"}</DialogTitle>
          <DialogDescription>
            {asset ? asset.name : "Record a payout or empty period"}
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={handleSubmit(onSubmit, toastFirstError)}
          className="flex flex-col gap-4"
          noValidate
        >
          <SipField label="Period status" required>
            <SegmentedToggle
              options={ENTRY_STATUS_OPTIONS}
              value={status}
              onChange={handleStatusChange}
            />
          </SipField>

          <SipField id="entry-date" label="Date" required>
            <Input
              id="entry-date"
              type="date"
              className={cn(SIP_INPUT_CLASS, "tabular-nums")}
              {...register("date")}
            />
          </SipField>

          {!isEmpty ? (
            <>
              <SipField id="entry-gross" label="Rent / amount (INR)" required>
                <Input
                  id="entry-gross"
                  type="number"
                  inputMode="decimal"
                  min="1"
                  step="any"
                  placeholder="25000"
                  className={cn(SIP_INPUT_CLASS, "tabular-nums")}
                  {...register("grossAmount", { valueAsNumber: true })}
                />
              </SipField>

              {asset && asset.ownershipType === "joint" && mySharePreview > 0 ? (
                <div className="flex items-center justify-between gap-3 rounded-2xl bg-primary-soft px-4 py-2.5 text-xs text-emerald-900 dark:text-primary">
                  <span>Your share ({asset.mySharePercent}%)</span>
                  <span className="font-display text-sm font-medium tabular-nums">
                    {formatInr(mySharePreview, true)}
                  </span>
                </div>
              ) : null}

              {canUpdateRate ? (
                <SwitchRow
                  label={`Update default rent to ${formatInr(grossAmount)}`}
                  checked={updateRecurringRate}
                  onToggle={() =>
                    setValue("updateRecurringRate", !updateRecurringRate)
                  }
                />
              ) : null}
            </>
          ) : (
            <p className="rounded-2xl bg-muted/50 px-4 py-3 text-xs text-muted-foreground">
              Marked as empty — no rent amount needed and received totals stay unchanged
            </p>
          )}

          <SipField id="entry-notes" label="Notes">
            <textarea
              id="entry-notes"
              rows={2}
              placeholder={isEmpty ? "Reason or maintenance notes" : "Payment reference, tenant notes"}
              className="w-full min-w-0 resize-none rounded-2xl border-0 bg-muted/60 px-3.5 py-2.5 text-sm text-foreground outline-none transition-[color,box-shadow,background-color] duration-150 placeholder:text-muted-foreground/70 focus-visible:ring-2 focus-visible:ring-ring/40"
              {...register("notes")}
            />
          </SipField>

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              disabled={isSubmitting}
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
              className="bg-foreground text-background hover:bg-foreground/90"
            >
              {isSubmitting ? (
                <Loader2Icon className="size-4 animate-spin" />
              ) : null}
              {isEditing ? "Save changes" : "Save log"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
