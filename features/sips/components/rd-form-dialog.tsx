"use client"

import { useEffect, useRef } from "react"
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
import { cn } from "@/lib/utils"
import {
  RD_FREQUENCY_OPTIONS,
  rdSchema,
  type RdFormInput,
} from "../schemas"
import { createRd, updateRd } from "../service"
import type { RdRecord } from "../types"
import { calculateRdMaturityDate, toRdFormValues } from "../utils"
import { SIP_INPUT_CLASS, SIP_SELECT_CLASS, SipField } from "./sip-form-ui"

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

  const maturityField = register("maturityDate")

  const handleMaturityChange: React.ChangeEventHandler<HTMLInputElement> = (
    event
  ) => {
    isMaturityManualRef.current = true
    void maturityField.onChange(event)
  }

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
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85dvh] overflow-y-auto p-6 sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Edit RD" : "Add RD"}</DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Update recurring deposit details and instalment progress"
              : "Track a recurring deposit and monitor paid instalments"}
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={handleSubmit(onSubmit, toastFirstError)}
          className="flex flex-col gap-4"
          noValidate
        >
          <SipField id="rd-bank" label="Bank name" required>
            <Input
              id="rd-bank"
              placeholder="HDFC Bank"
              className={SIP_INPUT_CLASS}
              {...register("bankName")}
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
            <select
              id="rd-frequency"
              className={SIP_SELECT_CLASS}
              {...register("frequency")}
            >
              {RD_FREQUENCY_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </SipField>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <SipField id="rd-start-date" label="Start date" required>
              <Input
                id="rd-start-date"
                type="date"
                className={cn(SIP_INPUT_CLASS, "tabular-nums")}
                {...register("startDate")}
              />
            </SipField>
            <SipField id="rd-maturity-date" label="Maturity date" required>
              <Input
                id="rd-maturity-date"
                type="date"
                className={cn(SIP_INPUT_CLASS, "tabular-nums")}
                {...maturityField}
                onChange={handleMaturityChange}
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
              {isEditing ? "Save changes" : "Add RD"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
