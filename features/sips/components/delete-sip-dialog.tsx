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
import { deleteMutualFund, deleteRd } from "../service"
import type { MutualFund, RdRecord } from "../types"

export type DeleteSipTarget =
  | { kind: "rd"; item: RdRecord }
  | { kind: "mf"; item: MutualFund }

interface DeleteSipDialogProps {
  target: DeleteSipTarget | null
  uid: string
  onOpenChange: (open: boolean) => void
  onDeleted: (kind: "rd" | "mf") => void
}

/** Shared confirmation dialog for deleting an RD or Mutual Fund. */
export function DeleteSipDialog({
  target,
  uid,
  onOpenChange,
  onDeleted,
}: DeleteSipDialogProps) {
  const [isDeleting, setIsDeleting] = useState(false)

  const handleDelete = async () => {
    if (!target) return
    setIsDeleting(true)
    try {
      if (target.kind === "rd") {
        await deleteRd(uid, target.item.id)
        toast.success("RD deleted")
      } else {
        await deleteMutualFund(uid, target.item.id)
        toast.success("Mutual fund deleted")
      }
      onDeleted(target.kind)
      onOpenChange(false)
    } catch {
      toast.error("Could not delete item. Please try again")
    } finally {
      setIsDeleting(false)
    }
  }

  const label = target
    ? target.kind === "rd"
      ? target.item.bankName || "this RD"
      : target.item.fundName
    : ""

  return (
    <Dialog open={Boolean(target)} onOpenChange={onOpenChange}>
      <DialogContent className="p-6 sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>
            {target?.kind === "rd" ? "Delete RD" : "Delete mutual fund"}
          </DialogTitle>
          <DialogDescription>
            {target?.kind === "mf"
              ? `Permanently delete ${label} and all logged transactions? This cannot be undone.`
              : `Permanently delete ${label}? This action cannot be undone.`}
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
