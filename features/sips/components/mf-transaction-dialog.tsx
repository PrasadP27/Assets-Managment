"use client"

import { useEffect, useRef } from "react"
import { Controller, useForm, useWatch } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { toast } from "sonner"

import { FormDatePicker } from "@/components/form-date-picker"
import { FormDialog } from "@/components/form-dialog"
import { FormSelect } from "@/components/form-select"
import { Input } from "@/components/ui/input"
import { toastFirstError } from "@/features/auth/components/auth-form-parts"
import { cn } from "@/lib/utils"
import {
  MF_TX_TYPE_OPTIONS,
  mfTransactionSchema,
  type MfTransactionFormInput,
} from "../schemas"
import { addMfTransaction } from "../service"
import type { MutualFund } from "../types"
import { calculateUnits, toTxFormValues } from "../utils"
import { SIP_INPUT_CLASS, SipField } from "./sip-form-ui"

interface MfTransactionDialogProps {
  mf: MutualFund | null
  uid: string
  onOpenChange: (open: boolean) => void
  onSaved: (mfId: string) => void
}

/** Dialog for logging a purchase, additional purchase, or redemption transaction. */
export function MfTransactionDialog({
  mf,
  uid,
  onOpenChange,
  onSaved,
}: MfTransactionDialogProps) {
  const isUnitsManualRef = useRef(false)

  const {
    register,
    handleSubmit,
    control,
    reset,
    setValue,
    formState: { isSubmitting },
  } = useForm<MfTransactionFormInput>({
    resolver: zodResolver(mfTransactionSchema),
    defaultValues: toTxFormValues(),
  })

  const amount = useWatch({ control, name: "amount" })
  const nav = useWatch({ control, name: "nav" })

  useEffect(() => {
    if (!mf) return
    isUnitsManualRef.current = false
    reset(toTxFormValues())
  }, [mf, reset])

  useEffect(() => {
    if (!mf || isUnitsManualRef.current) return
    const nextUnits = calculateUnits(amount, nav)
    if (nextUnits !== null) {
      setValue("units", nextUnits, { shouldDirty: false })
    }
  }, [mf, amount, nav, setValue])

  const unitsField = register("units", { valueAsNumber: true })

  const handleUnitsChange: React.ChangeEventHandler<HTMLInputElement> = (event) => {
    isUnitsManualRef.current = true
    void unitsField.onChange(event)
  }

  const onSubmit = async (values: MfTransactionFormInput) => {
    if (!mf) return
    try {
      await addMfTransaction(uid, mf, values)
      toast.success("Transaction logged")
      onSaved(mf.id)
      onOpenChange(false)
    } catch {
      toast.error("Could not log transaction. Please try again")
    }
  }

  return (
    <FormDialog
      open={Boolean(mf)}
      onOpenChange={onOpenChange}
      title="Log transaction"
      description={mf ? mf.fundName : "Record a mutual fund transaction"}
      formId="mf-tx-form"
      onSubmit={handleSubmit(onSubmit, toastFirstError)}
      submitLabel="Save transaction"
      isSubmitting={isSubmitting}
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <SipField id="tx-type" label="Transaction type" required>
          <Controller
            control={control}
            name="type"
            render={({ field }) => (
              <FormSelect
                id="tx-type"
                value={field.value ?? ""}
                onValueChange={field.onChange}
                options={MF_TX_TYPE_OPTIONS}
              />
            )}
          />
        </SipField>
        <SipField id="tx-date" label="Transaction date" required>
          <Controller
            control={control}
            name="date"
            render={({ field }) => (
              <FormDatePicker
                id="tx-date"
                value={field.value ?? ""}
                onValueChange={field.onChange}
              />
            )}
          />
        </SipField>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <SipField id="tx-amount" label="Amount (INR)" required>
          <Input
            id="tx-amount"
            type="number"
            inputMode="decimal"
            min="1"
            step="any"
            placeholder="5000"
            className={cn(SIP_INPUT_CLASS, "tabular-nums")}
            {...register("amount", { valueAsNumber: true })}
          />
        </SipField>
        <SipField id="tx-nav" label="NAV (INR)" required>
          <Input
            id="tx-nav"
            type="number"
            inputMode="decimal"
            min="0.0001"
            step="any"
            placeholder="82.45"
            className={cn(SIP_INPUT_CLASS, "tabular-nums")}
            {...register("nav", { valueAsNumber: true })}
          />
        </SipField>
        <SipField id="tx-units" label="Units" required>
          <Input
            id="tx-units"
            type="number"
            inputMode="decimal"
            min="0.0001"
            step="any"
            placeholder="Auto"
            className={cn(SIP_INPUT_CLASS, "tabular-nums")}
            {...unitsField}
            onChange={handleUnitsChange}
          />
        </SipField>
      </div>

      <SipField id="tx-reference" label="Transaction reference">
        <Input
          id="tx-reference"
          placeholder="Order or folio ref"
          className={cn(SIP_INPUT_CLASS, "tabular-nums")}
          {...register("reference")}
        />
      </SipField>

      <SipField id="tx-notes" label="Notes">
        <textarea
          id="tx-notes"
          rows={2}
          placeholder="Additional information"
          className="w-full min-w-0 resize-none rounded-2xl border-0 bg-muted/60 px-3.5 py-2.5 text-sm text-foreground outline-none transition-[color,box-shadow,background-color] duration-150 placeholder:text-muted-foreground/70 focus-visible:ring-2 focus-visible:ring-ring/40"
          {...register("notes")}
        />
      </SipField>
    </FormDialog>
  )
}
