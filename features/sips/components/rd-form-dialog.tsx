"use client"

import { useEffect, useRef } from "react"
import { Controller, useForm, useWatch } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { toast } from "sonner"

import { BankSelect } from "@/components/bank-select"
import { FormDatePicker } from "@/components/form-date-picker"
import { FormDialog, FormSectionDivider } from "@/components/form-dialog"
import { FormSelect } from "@/components/form-select"
import { Input } from "@/components/ui/input"
import { toastFirstError } from "@/features/auth/components/auth-form-parts"
import { TENURE_UNIT_OPTIONS } from "@/features/fds/schemas"
import { calculateMaturityDate } from "@/features/fds/utils"
import { cn } from "@/lib/utils"
import { rdSchema, type RdFormInput } from "../schemas"
import { createRd, updateRd } from "../service"
import type { RdRecord } from "../types"
import { toRdFormValues } from "../utils"
import { SIP_INPUT_CLASS, SipField } from "./sip-form-ui"

interface RdFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  uid: string
  rd: RdRecord | null
  onSaved: () => void
}

/** Borderless modal dialog reused for adding and editing Recurring Deposits. */
export function RdFormDialog({
  open,
  onOpenChange,
  uid,
  rd,
  onSaved,
}: RdFormDialogProps) {
  const isEditing = Boolean(rd)
  const isEndManualRef = useRef(false)

  const {
    register,
    handleSubmit,
    control,
    reset,
    setValue,
    formState: { isSubmitting },
  } = useForm<RdFormInput>({
    resolver: zodResolver(rdSchema),
    defaultValues: toRdFormValues(rd),
  })

  const bankId = useWatch({ control, name: "bankId" }) ?? null
  const bankName = useWatch({ control, name: "bankName" }) ?? ""
  const isActive = useWatch({ control, name: "isActive" }) ?? true
  const startDate = useWatch({ control, name: "startDate" })
  const period = useWatch({ control, name: "period" })
  const periodUnit = useWatch({ control, name: "periodUnit" })

  useEffect(() => {
    if (!open) return
    isEndManualRef.current = Boolean(rd)
    reset(toRdFormValues(rd))
  }, [open, rd, reset])

  useEffect(() => {
    if (!open || isEndManualRef.current) return
    if (!startDate || !periodUnit || !Number.isInteger(period) || period < 1) {
      return
    }
    const nextEnd = calculateMaturityDate(startDate, period, periodUnit)
    if (nextEnd) {
      setValue("endDate", nextEnd, { shouldDirty: false })
    }
  }, [open, startDate, period, periodUnit, setValue])

  const onSubmit = async (values: RdFormInput) => {
    try {
      if (rd) {
        await updateRd(uid, rd.id, values)
        toast.success("RD updated")
      } else {
        await createRd(uid, values)
        toast.success("RD added")
      }
      onSaved()
      onOpenChange(false)
    } catch {
      toast.error(
        rd
          ? "Could not update RD. Please try again"
          : "Could not add RD. Please try again"
      )
    }
  }

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={isEditing ? "Edit RD" : "Add RD"}
      description={
        isEditing
          ? "Update recurring deposit details and dates"
          : "Track a recurring deposit and its maturity date"
      }
      formId="rd-form"
      onSubmit={handleSubmit(onSubmit, toastFirstError)}
      submitLabel={isEditing ? "Save changes" : "Add RD"}
      isSubmitting={isSubmitting}
    >
      <section className="flex flex-col gap-3">
        <h3 className="header-text text-sm text-foreground">Deposit details</h3>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <SipField id="rd-amount" label="Amount (INR)" required>
            <Input
              id="rd-amount"
              type="number"
              inputMode="decimal"
              min="1"
              step="any"
              placeholder="5000"
              className={cn(SIP_INPUT_CLASS, "tabular-nums")}
              {...register("depositAmount", { valueAsNumber: true })}
            />
          </SipField>
          <SipField id="rd-rate" label="Interest rate (%)" required>
            <Input
              id="rd-rate"
              type="number"
              inputMode="decimal"
              min="0.01"
              max="50"
              step="0.01"
              placeholder="6.5"
              className={cn(SIP_INPUT_CLASS, "tabular-nums")}
              {...register("interestRate", { valueAsNumber: true })}
            />
          </SipField>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <SipField id="rd-bank" label="Bank (optional)">
            <BankSelect
              id="rd-bank"
              uid={uid}
              bankId={bankId}
              fallbackName={bankName}
              onChange={({ bankId: nextId, bankName: nextName }) => {
                setValue("bankId", nextId, { shouldDirty: true })
                setValue("bankName", nextName, { shouldDirty: true })
              }}
              placeholder="Select bank"
            />
          </SipField>
          <SipField label="Status">
            <button
              type="button"
              role="switch"
              aria-checked={isActive}
              onClick={() =>
                setValue("isActive", !isActive, { shouldDirty: true })
              }
              className="flex h-11 w-full items-center justify-between rounded-2xl bg-muted/60 px-3.5 text-sm font-medium text-foreground transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <span>{isActive ? "Active" : "Not active"}</span>
              <span
                className={cn(
                  "flex h-6 w-10 items-center rounded-full p-0.5 transition-colors duration-150",
                  isActive
                    ? "justify-end bg-primary"
                    : "justify-start bg-neutral-400/40"
                )}
              >
                <span className="size-5 rounded-full bg-card shadow-xs" />
              </span>
            </button>
          </SipField>
        </div>
      </section>

      <FormSectionDivider />

      <section className="flex flex-col gap-3">
        <h3 className="header-text text-sm text-foreground">Period &amp; dates</h3>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="grid grid-cols-[1fr_7.5rem] gap-2">
            <SipField id="rd-period" label="Period" required>
              <Input
                id="rd-period"
                type="number"
                inputMode="numeric"
                min="1"
                step="1"
                placeholder="1"
                className={cn(SIP_INPUT_CLASS, "tabular-nums")}
                {...register("period", { valueAsNumber: true })}
              />
            </SipField>
            <SipField id="rd-period-unit" label="Unit" required>
              <Controller
                control={control}
                name="periodUnit"
                render={({ field }) => (
                  <FormSelect
                    id="rd-period-unit"
                    value={field.value ?? ""}
                    onValueChange={field.onChange}
                    options={TENURE_UNIT_OPTIONS}
                  />
                )}
              />
            </SipField>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <SipField id="rd-start-date" label="Start date" required>
            <Controller
              control={control}
              name="startDate"
              render={({ field }) => (
                <FormDatePicker
                  id="rd-start-date"
                  value={field.value ?? ""}
                  onValueChange={field.onChange}
                />
              )}
            />
          </SipField>
          <SipField id="rd-end-date" label="End date" required>
            <Controller
              control={control}
              name="endDate"
              render={({ field }) => (
                <FormDatePicker
                  id="rd-end-date"
                  value={field.value ?? ""}
                  onValueChange={(next) => {
                    isEndManualRef.current = true
                    field.onChange(next)
                  }}
                />
              )}
            />
          </SipField>
        </div>
      </section>
    </FormDialog>
  )
}
