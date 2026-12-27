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
import { toastFirstError } from "@/features/auth/components/auth-form-parts"
import { getTodayIsoDate } from "@/features/fds/utils"
import { mutualFundSchema, type MutualFundFormInput } from "../schemas"
import { createMutualFund, updateMutualFund } from "../service"
import type { MfInvestmentType, MfPlanType, MutualFund } from "../types"
import { calculateUnits, toMfFormValues } from "../utils"
import {
  MfCommonFields,
  MfInitialTxFields,
  MfLumpSumFields,
  MfSipFields,
} from "./mf-form-fields"

interface MfFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  uid: string
  mf: MutualFund | null
  onSaved: () => void
}

/** Borderless modal dialog reused for adding and editing Mutual Funds (SIP / Lump Sum). */
export function MfFormDialog({
  open,
  onOpenChange,
  uid,
  mf,
  onSaved,
}: MfFormDialogProps) {
  const isEditing = Boolean(mf)
  const isLsUnitsManualRef = useRef(false)
  const isTxUnitsManualRef = useRef(false)

  const {
    register,
    handleSubmit,
    control,
    reset,
    setValue,
    formState: { isSubmitting },
  } = useForm<MutualFundFormInput>({
    resolver: zodResolver(mutualFundSchema),
    defaultValues: toMfFormValues(mf),
  })

  const planType = useWatch({ control, name: "planType" }) ?? "direct"
  const investmentType = useWatch({ control, name: "investmentType" }) ?? "sip"
  const logInitialTx = useWatch({ control, name: "logInitialTx" }) ?? false
  const lsAmount = useWatch({ control, name: "investmentAmount" })
  const lsNav = useWatch({ control, name: "purchaseNav" })
  const txAmount = useWatch({ control, name: "txAmount" })
  const txNav = useWatch({ control, name: "txNav" })

  useEffect(() => {
    if (!open) return
    isLsUnitsManualRef.current = Boolean(mf)
    isTxUnitsManualRef.current = false
    reset(toMfFormValues(mf))
  }, [open, mf, reset])

  useEffect(() => {
    if (!open || investmentType !== "lump_sum" || isLsUnitsManualRef.current) {
      return
    }
    const units = calculateUnits(lsAmount, lsNav)
    if (units !== null) {
      setValue("unitsPurchased", units, { shouldDirty: false })
    }
  }, [open, investmentType, lsAmount, lsNav, setValue])

  useEffect(() => {
    if (!open || !logInitialTx || isTxUnitsManualRef.current) return
    const units = calculateUnits(txAmount, txNav)
    if (units !== null) {
      setValue("txUnits", units, { shouldDirty: false })
    }
  }, [open, logInitialTx, txAmount, txNav, setValue])

  const handlePlanTypeChange = (value: MfPlanType) => {
    setValue("planType", value, { shouldDirty: true })
  }

  const handleInvestmentTypeChange = (value: MfInvestmentType) => {
    const today = getTodayIsoDate()
    setValue("investmentType", value, { shouldDirty: true })
    if (value === "sip") {
      setValue("investmentAmount", null)
      setValue("investmentDate", null)
      setValue("purchaseNav", null)
      setValue("unitsPurchased", null)
      setValue("frequency", "monthly")
      setValue("startDate", today)
      setValue("installmentDay", 5)
      setValue("status", "active")
    } else {
      isLsUnitsManualRef.current = false
      setValue("sipAmount", null)
      setValue("frequency", null)
      setValue("startDate", null)
      setValue("endDate", null)
      setValue("installmentDay", null)
      setValue("status", null)
      setValue("investmentDate", today)
    }
  }

  const handleInitialTxToggle = (enabled: boolean) => {
    setValue("logInitialTx", enabled)
    if (enabled) {
      isTxUnitsManualRef.current = false
      setValue("txType", "purchase")
      setValue("txDate", getTodayIsoDate())
    } else {
      setValue("txAmount", undefined)
      setValue("txNav", undefined)
      setValue("txUnits", undefined)
      setValue("txReference", "")
      setValue("txNotes", "")
    }
  }

  const onSubmit = async (values: MutualFundFormInput) => {
    try {
      if (mf) {
        await updateMutualFund(uid, mf, values)
        toast.success("Mutual fund updated")
      } else {
        await createMutualFund(uid, values)
        toast.success("Mutual fund added")
      }
      onSaved()
      onOpenChange(false)
    } catch {
      toast.error(
        mf
          ? "Could not update mutual fund. Please try again"
          : "Could not add mutual fund. Please try again"
      )
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85dvh] overflow-y-auto p-6 sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? "Edit mutual fund" : "Add mutual fund"}
          </DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Update fund details and schedule"
              : "Track a SIP or lump sum mutual fund with optional transaction logging"}
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={handleSubmit(onSubmit, toastFirstError)}
          className="flex flex-col gap-5"
          noValidate
        >
          <MfCommonFields
            register={register}
            planType={planType}
            investmentType={investmentType}
            onPlanTypeChange={handlePlanTypeChange}
            onInvestmentTypeChange={handleInvestmentTypeChange}
          />

          {investmentType === "sip" ? (
            <MfSipFields register={register} />
          ) : (
            <MfLumpSumFields
              register={register}
              onUnitsManualChange={() => {
                isLsUnitsManualRef.current = true
              }}
            />
          )}

          {!isEditing ? (
            <MfInitialTxFields
              register={register}
              enabled={logInitialTx}
              onToggle={handleInitialTxToggle}
              onUnitsManualChange={() => {
                isTxUnitsManualRef.current = true
              }}
            />
          ) : null}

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
              {isEditing ? "Save changes" : "Add fund"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
