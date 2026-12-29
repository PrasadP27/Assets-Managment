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
import { deleteBank, deleteMember } from "../service"
import type { BankAccount, Member } from "../types"

export type DeleteDirectoryTarget =
  | { kind: "bank"; item: BankAccount }
  | { kind: "member"; item: Member }

interface DeleteDirectoryDialogProps {
  target: DeleteDirectoryTarget | null
  uid: string
  onOpenChange: (open: boolean) => void
  onDeleted: (kind: DeleteDirectoryTarget["kind"]) => void
}

/** Confirmation dialog before deleting a saved bank account or member. */
export function DeleteDirectoryDialog({
  target,
  uid,
  onOpenChange,
  onDeleted,
}: DeleteDirectoryDialogProps) {
  const [isDeleting, setIsDeleting] = useState(false)
  const label = target
    ? target.kind === "bank"
      ? target.item.bankName
      : target.item.name
    : ""

  const handleDelete = async () => {
    if (!target) return
    setIsDeleting(true)
    try {
      if (target.kind === "bank") await deleteBank(uid, target.item.id)
      else await deleteMember(uid, target.item.id)
      toast.success(target.kind === "bank" ? "Bank deleted" : "Member deleted")
      onDeleted(target.kind)
      onOpenChange(false)
    } catch {
      toast.error(
        target.kind === "bank"
          ? "Could not delete bank. Please try again"
          : "Could not delete member. Please try again"
      )
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <Dialog open={Boolean(target)} onOpenChange={onOpenChange}>
      <DialogContent className="p-6 sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>
            Delete {target?.kind === "bank" ? "bank" : "member"}
          </DialogTitle>
          <DialogDescription>
            {target
              ? `Delete ${label}? Linked records will keep their last saved name.`
              : "Linked records will keep their last saved name."}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button
            type="button"
            variant="ghost"
            disabled={isDeleting}
            onClick={() => onOpenChange(false)}
            className="h-10 rounded-xl bg-muted/60 hover:bg-muted"
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={isDeleting}
            onClick={() => void handleDelete()}
            className="h-10 rounded-xl"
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
