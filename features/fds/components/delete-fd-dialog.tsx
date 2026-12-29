"use client";

import { Loader2Icon } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { deleteFd } from "../service";
import type { FixedDeposit } from "../types";

interface DeleteFdDialogProps {
  fd: FixedDeposit | null;
  uid: string;
  onOpenChange: (open: boolean) => void;
  onDeleted: () => void;
}

/** Confirmation dialog before permanently deleting a fixed deposit. */
export function DeleteFdDialog({
  fd,
  uid,
  onOpenChange,
  onDeleted,
}: DeleteFdDialogProps) {
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDelete = async () => {
    if (!fd) return;
    setIsDeleting(true);
    try {
      await deleteFd(uid, fd.id);
      toast.success("FD deleted");
      onDeleted();
      onOpenChange(false);
    } catch {
      toast.error("Could not delete FD. Please try again");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <Dialog open={Boolean(fd)} onOpenChange={onOpenChange}>
      <DialogContent className="p-6 sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Delete FD</DialogTitle>
          <DialogDescription>
            {fd
              ? `Permanently delete ${fd.name}? This action cannot be undone.`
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
  );
}
