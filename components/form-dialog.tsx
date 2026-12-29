"use client";

import { Loader2Icon } from "lucide-react";
import type { FormEventHandler, ReactNode } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

interface FormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  formId: string;
  onSubmit: FormEventHandler<HTMLFormElement>;
  submitLabel: string;
  isSubmitting: boolean;
  className?: string;
  children: ReactNode;
}

/** Subtle horizontal divider separating sections inside a form dialog. */
export function FormSectionDivider() {
  return <div role="separator" className="bg-border/60 h-px w-full shrink-0" />;
}

/** Shared wide dialog with sticky header, scrollable body, and sticky footer actions. */
export function FormDialog({
  open,
  onOpenChange,
  title,
  description,
  formId,
  onSubmit,
  submitLabel,
  isSubmitting,
  className,
  children,
}: FormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={cn(
          "flex max-h-[88dvh] flex-col gap-0 overflow-hidden p-0 sm:max-w-2xl",
          className,
        )}
      >
        <DialogHeader className="shrink-0 px-6 pt-6 pb-4">
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>

        <div className="bg-border/60 h-px w-full shrink-0" />

        <div
          data-lenis-prevent
          className="no-scrollbar min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 py-5"
        >
          <form
            id={formId}
            onSubmit={onSubmit}
            noValidate
            className="flex flex-col gap-6"
          >
            {children}
          </form>
        </div>

        <div className="bg-border/60 h-px w-full shrink-0" />

        <DialogFooter className="bg-card shrink-0 px-6 py-4">
          <Button
            type="button"
            variant="ghost"
            disabled={isSubmitting}
            onClick={() => onOpenChange(false)}
            className="bg-muted/60 hover:bg-muted h-10 rounded-xl px-4"
          >
            <span className="translate-y-[0.04em] leading-none">Cancel</span>
          </Button>
          <Button
            type="submit"
            form={formId}
            disabled={isSubmitting}
            className="bg-foreground text-background hover:bg-foreground/90 h-10 gap-2 rounded-xl px-5 transition-[background-color,transform,opacity] duration-200 ease-[cubic-bezier(0.2,0,0,1)] active:scale-[0.97]"
          >
            {isSubmitting ? (
              <Loader2Icon className="size-4 shrink-0 animate-spin" />
            ) : null}
            <span className="translate-y-[0.04em] leading-none">
              {submitLabel}
            </span>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
