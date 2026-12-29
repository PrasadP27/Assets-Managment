"use client"

import { useEffect } from "react"
import { Controller, useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { toast } from "sonner"

import { FormDialog } from "@/components/form-dialog"
import { FormSelect } from "@/components/form-select"
import { Input } from "@/components/ui/input"
import { toastFirstError } from "@/features/auth/components/auth-form-parts"
import { SIP_INPUT_CLASS, SipField } from "@/features/sips/components/sip-form-ui"
import { cn } from "@/lib/utils"
import {
  MEMBER_RELATION_OPTIONS,
  memberSchema,
  type MemberFormInput,
} from "../schemas"
import { createMember, updateMember } from "../service"
import type { Member } from "../types"
import { toMemberFormValues } from "../utils"

interface MemberFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  uid: string
  member?: Member | null
  onSaved?: (member: Member) => void
}

/** Borderless dialog for adding or editing a reusable family or joint member. */
export function MemberFormDialog({
  open,
  onOpenChange,
  uid,
  member = null,
  onSaved,
}: MemberFormDialogProps) {
  const isEditing = Boolean(member)
  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { isSubmitting },
  } = useForm<MemberFormInput>({
    resolver: zodResolver(memberSchema),
    defaultValues: toMemberFormValues(member),
  })

  useEffect(() => {
    if (!open) return
    reset(toMemberFormValues(member))
  }, [open, member, reset])

  const onSubmit = async (values: MemberFormInput) => {
    try {
      if (member) {
        await updateMember(uid, member.id, values)
        toast.success("Member updated")
        onSaved?.({
          ...member,
          name: values.name.trim(),
          relation: values.relation,
          pan: values.pan.trim().toUpperCase(),
          phone: values.phone.trim(),
          notes: values.notes.trim(),
        })
      } else {
        const created = await createMember(uid, values)
        toast.success("Member added")
        onSaved?.(created)
      }
      onOpenChange(false)
    } catch {
      toast.error(
        member
          ? "Could not update member. Please try again"
          : "Could not add member. Please try again"
      )
    }
  }

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={isEditing ? "Edit member" : "Add member"}
      description={
        isEditing
          ? "Update saved member details"
          : "Save a member once and link them across FDs and Other Incomes"
      }
      formId="member-form"
      onSubmit={handleSubmit(onSubmit, toastFirstError)}
      submitLabel={isEditing ? "Save changes" : "Add member"}
      isSubmitting={isSubmitting}
      className="sm:max-w-lg"
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <SipField id="member-name" label="Name" required>
          <Input
            id="member-name"
            placeholder="Full name"
            className={SIP_INPUT_CLASS}
            {...register("name")}
          />
        </SipField>

        <SipField id="member-relation" label="Relation" required>
          <Controller
            control={control}
            name="relation"
            render={({ field }) => (
              <FormSelect
                id="member-relation"
                value={field.value ?? "other"}
                onValueChange={field.onChange}
                options={MEMBER_RELATION_OPTIONS}
              />
            )}
          />
        </SipField>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <SipField id="member-pan" label="PAN (optional)">
          <Input
            id="member-pan"
            placeholder="ABCDE1234F"
            className={cn(SIP_INPUT_CLASS, "uppercase tabular-nums")}
            {...register("pan")}
          />
        </SipField>
        <SipField id="member-phone" label="Phone (optional)">
          <Input
            id="member-phone"
            type="tel"
            placeholder="9876543210"
            className={cn(SIP_INPUT_CLASS, "tabular-nums")}
            {...register("phone")}
          />
        </SipField>
      </div>

      <SipField id="member-notes" label="Notes (optional)">
        <textarea
          id="member-notes"
          rows={2}
          placeholder="Additional details"
          className="w-full min-w-0 resize-none rounded-2xl border-0 bg-muted/60 px-3.5 py-2.5 text-sm text-foreground outline-none transition-[color,box-shadow,background-color] duration-150 placeholder:text-muted-foreground/70 focus-visible:ring-2 focus-visible:ring-ring/40"
          {...register("notes")}
        />
      </SipField>
    </FormDialog>
  )
}
