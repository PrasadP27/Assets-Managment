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
import { deleteShare } from "../service"
import type { ShareHolding } from "../types"

interface DeleteShareDialogProps {
  share: ShareHolding | null
  uid: string
  onOpenChange: (open: boolean) => void
  onDeleted: () => void
}

/** Confirmation dialog before permanently deleting a share holding. */
export function DeleteShareDialog({
  share,
  uid,
  onOpenChange,
  onDeleted,
}: DeleteShareDialogProps) {
  const [isDeleting, setIsDeleting] = useState(false)

  const handleDelete = async () => {
    if (!share) return
    setIsDeleting(true)
    try {
      await deleteShare(uid, share.id)
      toast.success("Share deleted")
      onDeleted()
      onOpenChange(false)
    } catch {
      toast.error("Could not delete share. Please try again")
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <Dialog open={Boolean(share)} onOpenChange={onOpenChange}>
      <DialogContent className="p-6 sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Delete share</DialogTitle>
          <DialogDescription>
            {share
              ? `Permanently delete ${share.scriptName}? This action cannot be undone.`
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
