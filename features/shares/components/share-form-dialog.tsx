"use client"

import { useEffect, useMemo } from "react"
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
import { shareSchema, type ShareFormInput } from "../schemas"
import { createShare, mergeIntoExistingShare, updateShare } from "../service"
import type { ShareExchange, ShareHolding } from "../types"
import {
  calculateTotalInvestment,
  findMatchingShare,
  getShareTotals,
  toShareFormValues,
} from "../utils"
import {
  ShareAdditionalFields,
  ShareBasicFields,
  SharePurchaseFields,
} from "./share-form-fields"

interface ShareFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  uid: string
  share: ShareHolding | null
  existingShares: ShareHolding[]
  onSaved: () => void
}

/** Borderless dialog for adding, merging into existing, or editing share holdings. */
export function ShareFormDialog({
  open,
  onOpenChange,
  uid,
  share,
  existingShares,
  onSaved,
}: ShareFormDialogProps) {
  const isEditing = Boolean(share)

  const {
    register,
    handleSubmit,
    control,
    reset,
    setValue,
    formState: { isSubmitting },
  } = useForm<ShareFormInput>({
    resolver: zodResolver(shareSchema),
    defaultValues: toShareFormValues(share),
  })

  const scriptName = useWatch({ control, name: "scriptName" }) ?? ""
  const exchange = useWatch({ control, name: "exchange" }) ?? "NSE"
  const qty = useWatch({ control, name: "qty" })
  const purchasePrice = useWatch({ control, name: "purchasePrice" })
  const brokerageCharges = useWatch({ control, name: "brokerageCharges" })
  const otherCharges = useWatch({ control, name: "otherCharges" })

  const totalInvestment = calculateTotalInvestment(
    qty,
    purchasePrice,
    brokerageCharges,
    otherCharges
  )

  const matchingShare = useMemo(
    () =>
      isEditing ? null : findMatchingShare(existingShares, scriptName, exchange),
    [isEditing, existingShares, scriptName, exchange]
  )

  const suggestions = useMemo(() => {
    if (isEditing || existingShares.length === 0) return []
    const query = scriptName.trim().toLowerCase()
    return existingShares.filter(
      (item) =>
        !query ||
        item.scriptName.toLowerCase().includes(query) ||
        item.exchange.toLowerCase().includes(query)
    )
  }, [isEditing, existingShares, scriptName])

  const mergePreview = useMemo(() => {
    if (!matchingShare) return null
    const addedQty = Number.isInteger(qty) && qty > 0 ? qty : 0
    if (addedQty === 0) return null
    const existingTotal = getShareTotals(matchingShare).avgValue
    const newQty = matchingShare.qty + addedQty
    const newTotalInvestment = Number((existingTotal + totalInvestment).toFixed(2))
    return {
      existingQty: matchingShare.qty,
      newQty,
      newAvgPrice: Number((newTotalInvestment / newQty).toFixed(2)),
      newTotalInvestment,
    }
  }, [matchingShare, qty, totalInvestment])

  useEffect(() => {
    if (!open) return
    reset(toShareFormValues(share))
  }, [open, share, reset])

  const handleExchangeChange = (nextExchange: ShareExchange) => {
    setValue("exchange", nextExchange, { shouldDirty: true })
  }

  const handleSelectSuggestion = (selected: ShareHolding) => {
    setValue("scriptName", selected.scriptName, { shouldDirty: true })
    setValue("exchange", selected.exchange, { shouldDirty: true })
    if (selected.brokerName) setValue("brokerName", selected.brokerName)
    if (selected.dematAccount) setValue("dematAccount", selected.dematAccount)
    if (selected.investmentType) {
      setValue("investmentType", selected.investmentType)
    }
    if (selected.portfolioCategory) {
      setValue("portfolioCategory", selected.portfolioCategory)
    }
  }

  const onSubmit = async (values: ShareFormInput) => {
    try {
      if (share) {
        await updateShare(uid, share.id, values, share.currentPrice)
        toast.success("Share updated")
      } else if (matchingShare) {
        await mergeIntoExistingShare(uid, matchingShare, values)
        toast.success("Existing holding updated")
      } else {
        await createShare(uid, values)
        toast.success("Share added")
      }
      onSaved()
      onOpenChange(false)
    } catch {
      toast.error(
        share || matchingShare
          ? "Could not update share. Please try again"
          : "Could not add share. Please try again"
      )
    }
  }

  const submitLabel = isEditing
    ? "Save changes"
    : matchingShare
      ? "Update holding"
      : "Add share"

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85dvh] overflow-y-auto p-6 sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Edit share" : "Add share"}</DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Update details for this stock holding"
              : "Pick an existing stock to add quantity and recalculate average price"}
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={handleSubmit(onSubmit, toastFirstError)}
          className="flex flex-col gap-5"
          noValidate
        >
          <ShareBasicFields
            register={register}
            exchange={exchange}
            onExchangeChange={handleExchangeChange}
            suggestions={suggestions}
            hasExistingStocks={!isEditing && existingShares.length > 0}
            onSelectSuggestion={handleSelectSuggestion}
          />
          <SharePurchaseFields
            register={register}
            totalInvestment={totalInvestment}
            mergePreview={mergePreview}
          />
          <ShareAdditionalFields register={register} />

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
              {submitLabel}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
