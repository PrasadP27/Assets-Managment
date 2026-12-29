"use client"

import { useEffect } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { toast } from "sonner"

import { FormDialog } from "@/components/form-dialog"
import { Input } from "@/components/ui/input"
import { toastFirstError } from "@/features/auth/components/auth-form-parts"
import { SIP_INPUT_CLASS, SipField } from "@/features/sips/components/sip-form-ui"
import { cn } from "@/lib/utils"
import { bankSchema, type BankFormInput } from "../schemas"
import { createBank, updateBank } from "../service"
import type { BankAccount } from "../types"
import { toBankFormValues } from "../utils"

interface BankFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  uid: string
  bank?: BankAccount | null
  onSaved?: (bank: BankAccount) => void
}

/** Minimal borderless dialog for adding or editing a reusable bank account. */
export function BankFormDialog({
  open,
  onOpenChange,
  uid,
  bank = null,
  onSaved,
}: BankFormDialogProps) {
  const isEditing = Boolean(bank)
  const {
    register,
    handleSubmit,
    reset,
    formState: { isSubmitting },
  } = useForm<BankFormInput>({
    resolver: zodResolver(bankSchema),
    defaultValues: toBankFormValues(bank),
  })

  useEffect(() => {
    if (!open) return
    reset(toBankFormValues(bank))
  }, [open, bank, reset])

  const onSubmit = async (values: BankFormInput) => {
    try {
      if (bank) {
        await updateBank(uid, bank.id, values)
        toast.success("Bank updated")
        onSaved?.({
          ...bank,
          bankName: values.bankName.trim(),
          accountNumber: values.accountNumber.trim(),
          label: values.label.trim(),
        })
      } else {
        const created = await createBank(uid, values)
        toast.success("Bank added")
        onSaved?.(created)
      }
      onOpenChange(false)
    } catch {
      toast.error(
        bank
          ? "Could not update bank. Please try again"
          : "Could not add bank. Please try again"
      )
    }
  }

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={isEditing ? "Edit bank" : "Add bank"}
      description={
        isEditing
          ? "Update saved bank details"
          : "Save a bank account once and reuse it across FDs and RDs"
      }
      formId="bank-form"
      onSubmit={handleSubmit(onSubmit, toastFirstError)}
      submitLabel={isEditing ? "Save changes" : "Add bank"}
      isSubmitting={isSubmitting}
      className="sm:max-w-lg"
    >
      <SipField id="bank-name" label="Bank name" required>
        <Input
          id="bank-name"
          placeholder="HDFC Bank"
          className={SIP_INPUT_CLASS}
          {...register("bankName")}
        />
      </SipField>

      <SipField id="bank-account" label="Account number / last 4">
        <Input
          id="bank-account"
          placeholder="1234 or full account no."
          className={cn(SIP_INPUT_CLASS, "tabular-nums")}
          {...register("accountNumber")}
        />
      </SipField>

      <SipField id="bank-label" label="Label (optional)">
        <Input
          id="bank-label"
          placeholder="Salary, Savings, Joint"
          className={SIP_INPUT_CLASS}
          {...register("label")}
        />
      </SipField>
    </FormDialog>
  )
}
