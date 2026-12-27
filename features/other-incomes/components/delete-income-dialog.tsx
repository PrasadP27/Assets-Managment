"use client"

import { useState } from "react"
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
import { deleteOtherIncome } from "../service"
import type { OtherIncomeAsset } from "../types"

interface DeleteIncomeDialogProps {
  asset: OtherIncomeAsset | null
  uid: string
  onOpenChange: (open: boolean) => void
  onDeleted: () => void
}

/** Confirmation dialog before permanently deleting an asset and its income logs. */
export function DeleteIncomeDialog({
  asset,
  uid,
  onOpenChange,
  onDeleted,
}: DeleteIncomeDialogProps) {
  const [isDeleting, setIsDeleting] = useState(false)

  const handleDelete = async () => {
    if (!asset) return
    setIsDeleting(true)
    try {
      await deleteOtherIncome(uid, asset.id)
      toast.success("Asset deleted")
      onDeleted()
      onOpenChange(false)
    } catch {
      toast.error("Could not delete asset. Please try again")
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <Dialog open={Boolean(asset)} onOpenChange={onOpenChange}>
      <DialogContent className="p-6 sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Delete asset</DialogTitle>
          <DialogDescription>
            {asset
              ? `Permanently delete ${asset.name} and all income logs? This cannot be undone.`
              : "This action cannot be undone."}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={isDeleting}
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={isDeleting}
            onClick={() => void handleDelete()}
          >
            {isDeleting ? (
              <Loader2Icon className="size-4 animate-spin" />
            ) : null}
            Delete
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
