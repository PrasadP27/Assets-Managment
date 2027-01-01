"use client"

import { useEffect, useMemo, useRef } from "react"
import { useForm, useWatch } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { toast } from "sonner"

import type { BrokerDematSelection } from "@/components/broker-select"
import { FormDialog, FormSectionDivider } from "@/components/form-dialog"
import { toastFirstError } from "@/features/auth/components/auth-form-parts"
import { useCachedQuery } from "@/lib/query/hooks"
import { shareSchema, type ShareFormInput } from "../schemas"
import {
  createShare,
  fetchStockCatalog,
  mergeIntoExistingShare,
  updateShare,
} from "../service"
import type {
  ShareExchange,
  ShareHolding,
  StockCatalogEntry,
} from "../types"
import {
  filterStockCatalog,
  findMatchingShare,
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
  const selectedCatalogEntryRef = useRef<StockCatalogEntry | null>(null)

  const { data: stockCatalog = [] } = useCachedQuery(
    ["stock-catalog"],
    fetchStockCatalog,
    { enabled: open && !isEditing, staleTime: Infinity, gcTime: Infinity }
  )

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
  const brokerId = useWatch({ control, name: "brokerId" }) ?? null
  const brokerName = useWatch({ control, name: "brokerName" }) ?? ""
  const dematId = useWatch({ control, name: "dematId" }) ?? null
  const dematAccount = useWatch({ control, name: "dematAccount" }) ?? ""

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

  const catalogSuggestions = useMemo(
    () =>
      isEditing || stockCatalog.length === 0
        ? []
        : filterStockCatalog(stockCatalog, scriptName, exchange, 10),
    [isEditing, stockCatalog, scriptName, exchange]
  )

  const mergePreview = useMemo(() => {
    if (!matchingShare) return null
    const addedQty = Number.isInteger(qty) && qty > 0 ? qty : 0
    if (addedQty === 0) return null
    const safePrice =
      Number.isFinite(purchasePrice) && purchasePrice > 0 ? purchasePrice : 0
    const newQty = matchingShare.qty + addedQty
    const newAvgPrice = Number(
      (
        (matchingShare.qty * matchingShare.purchasePrice +
          addedQty * safePrice) /
        newQty
      ).toFixed(2)
    )
    return {
      existingQty: matchingShare.qty,
      newQty,
      newAvgPrice,
    }
  }, [matchingShare, qty, purchasePrice])

  useEffect(() => {
    if (!open) return
    selectedCatalogEntryRef.current = null
    reset(toShareFormValues(share))
  }, [open, share, reset])

  const handleExchangeChange = (nextExchange: ShareExchange) => {
    setValue("exchange", nextExchange, { shouldDirty: true })
    const entry = selectedCatalogEntryRef.current
    if (entry) {
      setValue("symbol", (nextExchange === "NSE" ? entry.nse : entry.bse) ?? "", {
        shouldDirty: true,
      })
    }
  }

  const handleBrokerDematChange = (next: BrokerDematSelection) => {
    setValue("brokerId", next.brokerId, { shouldDirty: true })
    setValue("brokerName", next.brokerName, { shouldDirty: true })
    setValue("dematId", next.dematId, { shouldDirty: true })
    setValue("dematAccount", next.dematAccount, { shouldDirty: true })
  }

  const handleSelectSuggestion = (selected: ShareHolding) => {
    selectedCatalogEntryRef.current = null
    setValue("scriptName", selected.scriptName, { shouldDirty: true })
    setValue("symbol", selected.symbol ?? "", { shouldDirty: true })
    setValue("exchange", selected.exchange, { shouldDirty: true })
    if (selected.brokerId || selected.brokerName) {
      setValue("brokerId", selected.brokerId ?? null)
      setValue("brokerName", selected.brokerName)
    }
    if (selected.dematId || selected.dematAccount) {
      setValue("dematId", selected.dematId ?? null)
      setValue("dematAccount", selected.dematAccount)
    }
    if (selected.investmentType) {
      setValue("investmentType", selected.investmentType)
    }
  }

  const handleSelectCatalogEntry = (entry: StockCatalogEntry) => {
    selectedCatalogEntryRef.current = entry
    setValue("scriptName", entry.name, { shouldDirty: true })
    setValue("symbol", (exchange === "NSE" ? entry.nse : entry.bse) ?? "", {
      shouldDirty: true,
    })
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
      : "Add script"

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={isEditing ? "Edit script" : "Add script"}
      description={
        isEditing
          ? "Update details for this stock holding"
          : "Pick an existing stock to add quantity and recalculate average price"
      }
      formId="share-form"
      onSubmit={handleSubmit(onSubmit, toastFirstError)}
      submitLabel={submitLabel}
      isSubmitting={isSubmitting}
    >
      <ShareBasicFields
        register={register}
        exchange={exchange}
        onExchangeChange={handleExchangeChange}
        suggestions={suggestions}
        hasExistingStocks={!isEditing && existingShares.length > 0}
        catalogSuggestions={catalogSuggestions}
        hasCatalog={!isEditing && stockCatalog.length > 0}
        onSelectSuggestion={handleSelectSuggestion}
        onSelectCatalogEntry={handleSelectCatalogEntry}
      />
      <FormSectionDivider />
      <SharePurchaseFields
        register={register}
        control={control}
        mergePreview={mergePreview}
      />
      <FormSectionDivider />
      <ShareAdditionalFields
        uid={uid}
        register={register}
        control={control}
        brokerId={brokerId}
        brokerName={brokerName}
        dematId={dematId}
        dematAccount={dematAccount}
        onBrokerDematChange={handleBrokerDematChange}
      />
    </FormDialog>
  )
}
