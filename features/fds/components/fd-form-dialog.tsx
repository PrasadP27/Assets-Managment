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
import { fdSchema, type FdFormInput } from "../schemas"
import { createFd, updateFd } from "../service"
import type { FdType, FixedDeposit } from "../types"
import { calculateMaturityDate, toFdFormValues } from "../utils"
import {
  FdBasicFields,
  FdInvestmentFields,
  FdMaturityFields,
} from "./fd-form-fields"

interface FdFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  uid: string
  fd: FixedDeposit | null
  onSaved: () => void
}

/** Borderless modal dialog reused for adding and editing Fixed Deposits. */
export function FdFormDialog({
  open,
  onOpenChange,
  uid,
  fd,
  onSaved,
}: FdFormDialogProps) {
  const isEditing = Boolean(fd)
  const isMaturityManualRef = useRef(false)

  const {
    register,
    handleSubmit,
    control,
    reset,
    setValue,
    formState: { isSubmitting },
  } = useForm<FdFormInput>({
    resolver: zodResolver(fdSchema),
    defaultValues: toFdFormValues(fd),
  })

  const fdType = useWatch({ control, name: "fdType" }) ?? "cumulative"
  const autoRenewal = useWatch({ control, name: "autoRenewal" }) ?? false
  const investmentDate = useWatch({ control, name: "investmentDate" })
  const tenure = useWatch({ control, name: "tenure" })
  const tenureUnit = useWatch({ control, name: "tenureUnit" })

  useEffect(() => {
    if (!open) return
    isMaturityManualRef.current = Boolean(fd)
    reset(toFdFormValues(fd))
  }, [open, fd, reset])

  useEffect(() => {
    if (!open || isMaturityManualRef.current) return
    if (!investmentDate || !tenureUnit || !Number.isInteger(tenure) || tenure < 1) {
      return
    }
    const nextMaturity = calculateMaturityDate(investmentDate, tenure, tenureUnit)
    if (nextMaturity) {
      setValue("maturityDate", nextMaturity, { shouldDirty: false })
    }
  }, [open, investmentDate, tenure, tenureUnit, setValue])

  const handleFdTypeChange = (nextType: FdType) => {
    setValue("fdType", nextType, { shouldDirty: true })
    if (nextType === "cumulative") {
      setValue("compoundingFrequency", "quarterly")
      setValue("interestPayoutFrequency", null)
    } else {
      setValue("compoundingFrequency", null)
      setValue("interestPayoutFrequency", "quarterly")
    }
  }

  const handleAutoRenewalChange = (enabled: boolean) => {
    setValue("autoRenewal", enabled, { shouldDirty: true })
    setValue(
      "renewalInstruction",
      enabled ? "renew_principal" : "do_not_renew",
      { shouldDirty: true }
    )
  }

  const onSubmit = async (values: FdFormInput) => {
    try {
      if (fd) {
        await updateFd(uid, fd.id, values)
        toast.success("FD updated")
      } else {
        await createFd(uid, values)
        toast.success("FD added")
      }
      onSaved()
      onOpenChange(false)
    } catch {
      toast.error(
        fd
          ? "Could not update FD. Please try again"
          : "Could not add FD. Please try again"
      )
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85dvh] overflow-y-auto p-6 sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Edit FD" : "Add FD"}</DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Update details for this fixed deposit"
              : "Record your fixed deposit to track maturity and returns"}
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={handleSubmit(onSubmit, toastFirstError)}
          className="flex flex-col gap-5"
          noValidate
        >
          <FdBasicFields
            register={register}
            fdType={fdType}
            onFdTypeChange={handleFdTypeChange}
          />
          <FdInvestmentFields register={register} fdType={fdType} />
          <FdMaturityFields
            register={register}
            autoRenewal={autoRenewal}
            onAutoRenewalChange={handleAutoRenewalChange}
            onMaturityManualChange={() => {
              isMaturityManualRef.current = true
            }}
          />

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
              {isEditing ? "Save changes" : "Add FD"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
