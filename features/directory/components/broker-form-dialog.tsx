"use client"

import { useEffect } from "react"
import { PlusIcon, Trash2Icon } from "lucide-react"
import { useFieldArray, useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { toast } from "sonner"

import { FormDialog } from "@/components/form-dialog"
import { Input } from "@/components/ui/input"
import { toastFirstError } from "@/features/auth/components/auth-form-parts"
import { SIP_INPUT_CLASS, SipField } from "@/features/sips/components/sip-form-ui"
import { cn } from "@/lib/utils"
import { brokerSchema, type BrokerFormInput } from "../schemas"
import { createBroker, updateBroker } from "../service"
import type { Broker } from "../types"
import { createDematId, toBrokerFormValues } from "../utils"

interface BrokerFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  uid: string
  broker?: Broker | null
  autoAppendDemat?: boolean
  onSaved?: (broker: Broker) => void
}

/** Borderless dialog for adding or editing a broker with one or more demat accounts. */
export function BrokerFormDialog({
  open,
  onOpenChange,
  uid,
  broker = null,
  autoAppendDemat = false,
  onSaved,
}: BrokerFormDialogProps) {
  const isEditing = Boolean(broker)
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { isSubmitting },
  } = useForm<BrokerFormInput>({
    resolver: zodResolver(brokerSchema),
    defaultValues: toBrokerFormValues(broker),
  })

  const { fields, append, remove } = useFieldArray({
    control,
    name: "dematAccounts",
  })

  useEffect(() => {
    if (!open) return
    const defaults = toBrokerFormValues(broker)
    const baseDemats = (defaults.dematAccounts ?? []).filter(
      (item): item is NonNullable<typeof item> => Boolean(item)
    )
    if (broker && autoAppendDemat && broker.dematAccounts.length > 0) {
      reset({
        ...defaults,
        dematAccounts: [
          ...baseDemats,
          { id: createDematId(), accountNumber: "", label: "" },
        ],
      })
      return
    }
    reset(defaults)
  }, [open, broker, autoAppendDemat, reset])

  const onSubmit = async (values: BrokerFormInput) => {
    try {
      if (broker) {
        const updated = await updateBroker(uid, broker.id, values)
        toast.success("Broker updated")
        onSaved?.(updated)
      } else {
        const created = await createBroker(uid, values)
        toast.success("Broker added")
        onSaved?.(created)
      }
      onOpenChange(false)
    } catch {
      toast.error(
        broker
          ? "Could not update broker. Please try again"
          : "Could not add broker. Please try again"
      )
    }
  }

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={isEditing ? "Edit broker" : "Add broker"}
      description={
        isEditing
          ? "Update broker details and linked demat accounts"
          : "Save a broker once with one or more demat accounts"
      }
      formId="broker-form"
      onSubmit={handleSubmit(onSubmit, toastFirstError)}
      submitLabel={isEditing ? "Save changes" : "Add broker"}
      isSubmitting={isSubmitting}
      className="sm:max-w-lg"
    >
      <SipField id="broker-name" label="Broker name" required>
        <Input
          id="broker-name"
          placeholder="Zerodha, Groww, Angel One"
          className={SIP_INPUT_CLASS}
          {...register("brokerName")}
        />
      </SipField>

      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-muted-foreground">
            Demat accounts
          </span>
          <button
            type="button"
            disabled={fields.length >= 20}
            onClick={() =>
              append({ id: createDematId(), accountNumber: "", label: "" })
            }
            className="inline-flex items-center gap-1 rounded-xl bg-muted/60 px-2.5 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-muted disabled:opacity-40"
          >
            <PlusIcon className="size-3.5" strokeWidth={2} />
            Add demat
          </button>
        </div>

        <div className="flex flex-col gap-2.5">
          {fields.map((field, index) => (
            <div
              key={field.id}
              className="grid grid-cols-1 gap-2 rounded-2xl bg-muted/40 p-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
            >
              <SipField id={`demat-label-${index}`} label="Label (optional)">
                <Input
                  id={`demat-label-${index}`}
                  placeholder="Primary, HUF, Joint"
                  className={cn(SIP_INPUT_CLASS, "bg-card")}
                  {...register(`dematAccounts.${index}.label`)}
                />
              </SipField>
              <SipField id={`demat-no-${index}`} label="Demat / BO ID">
                <Input
                  id={`demat-no-${index}`}
                  placeholder="12081600..."
                  className={cn(SIP_INPUT_CLASS, "bg-card tabular-nums")}
                  {...register(`dematAccounts.${index}.accountNumber`)}
                />
              </SipField>
              <input
                type="hidden"
                {...register(`dematAccounts.${index}.id`)}
              />
              <button
                type="button"
                aria-label={`Remove demat account ${index + 1}`}
                onClick={() => remove(index)}
                className="inline-flex size-11 shrink-0 items-center justify-center rounded-2xl text-muted-foreground transition-colors hover:bg-tertiary-soft hover:text-tertiary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <Trash2Icon className="size-4" strokeWidth={1.75} />
              </button>
            </div>
          ))}
          {fields.length === 0 ? (
            <p className="rounded-2xl bg-muted/40 px-3.5 py-3 text-xs text-muted-foreground">
              No demat accounts added yet
            </p>
          ) : null}
        </div>
      </div>
    </FormDialog>
  )
}
