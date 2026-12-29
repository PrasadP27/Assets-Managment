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
import { cn } from "@/lib/utils"
import {
  RD_FREQUENCY_OPTIONS,
  rdSchema,
  type RdFormInput,
} from "../schemas"
import { createRd, updateRd } from "../service"
import type { RdRecord } from "../types"
import { calculateRdMaturityDate, toRdFormValues } from "../utils"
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
  const isMaturityManualRef = useRef(false)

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
  const startDate = useWatch({ control, name: "startDate" })
  const frequency = useWatch({ control, name: "frequency" })
  const totalInstalments = useWatch({ control, name: "totalInstalments" })

  useEffect(() => {
    if (!open) return
    isMaturityManualRef.current = Boolean(rd)
    reset(toRdFormValues(rd))
  }, [open, rd, reset])

  useEffect(() => {
    if (!open || isMaturityManualRef.current) return
    if (!startDate || !frequency || !Number.isInteger(totalInstalments) || totalInstalments < 1) {
      return
    }
    const nextMaturity = calculateRdMaturityDate(
      startDate,
      totalInstalments,
      frequency
    )
    if (nextMaturity) {
      setValue("maturityDate", nextMaturity, { shouldDirty: false })
    }
  }, [open, startDate, frequency, totalInstalments, setValue])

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
          ? "Update recurring deposit details and instalment progress"
          : "Track a recurring deposit and monitor paid instalments"
      }
      formId="rd-form"
      onSubmit={handleSubmit(onSubmit, toastFirstError)}
      submitLabel={isEditing ? "Save changes" : "Add RD"}
      isSubmitting={isSubmitting}
    >
      <section className="flex flex-col gap-3">
        <SipField id="rd-bank" label="Bank name" required>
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

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <SipField id="rd-amount" label="Deposit amount (INR)" required>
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

        <SipField id="rd-frequency" label="Deposit frequency" required>
          <Controller
            control={control}
            name="frequency"
            render={({ field }) => (
              <FormSelect
                id="rd-frequency"
                value={field.value ?? ""}
                onValueChange={field.onChange}
                options={RD_FREQUENCY_OPTIONS}
              />
            )}
          />
        </SipField>
      </section>

      <FormSectionDivider />

      <section className="flex flex-col gap-3">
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
          <SipField id="rd-maturity-date" label="Maturity date" required>
            <Controller
              control={control}
              name="maturityDate"
              render={({ field }) => (
                <FormDatePicker
                  id="rd-maturity-date"
                  value={field.value ?? ""}
                  onValueChange={(next) => {
                    isMaturityManualRef.current = true
                    field.onChange(next)
                  }}
                />
              )}
            />
          </SipField>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <SipField id="rd-total" label="Total instalments" required>
            <Input
              id="rd-total"
              type="number"
              inputMode="numeric"
              min="1"
              max="600"
              step="1"
              placeholder="36"
              className={cn(SIP_INPUT_CLASS, "tabular-nums")}
              {...register("totalInstalments", { valueAsNumber: true })}
            />
          </SipField>
          <SipField id="rd-paid" label="Paid instalments" required>
            <Input
              id="rd-paid"
              type="number"
              inputMode="numeric"
              min="0"
              max="600"
              step="1"
              placeholder="12"
              className={cn(SIP_INPUT_CLASS, "tabular-nums")}
              {...register("paidInstalments", { valueAsNumber: true })}
            />
          </SipField>
        </div>
      </section>
    </FormDialog>
  )
}
