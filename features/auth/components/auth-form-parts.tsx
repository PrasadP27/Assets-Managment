import { Button } from "@/components/ui/button";
import { cn } from "cn";
import { Check, Loader2 } from "lucide-react";
import * as React from "react";
import type { FieldErrors, FieldValues } from "react-hook-form";
import { toast } from "sonner";
import type { PasswordCheck } from "../schemas";

/** Displays the first form validation error message in a Sonner error toast. */
export function toastFirstError<T extends FieldValues>(errors: FieldErrors<T>) {
  const first = Object.values(errors).find((err) => err?.message);
  toast.error(
    typeof first?.message === "string"
      ? first.message
      : "Check your details and try again",
  );
}

/** Renders the heading and optional subtitle block for an auth form. */
export function AuthHeader({
  title,
  description,
}: {
  title: string;
  description?: string;
}) {
  return (
    <div className="space-y-1.5 text-center lg:text-left">
      <h1 className="header-text text-2xl">{title}</h1>
      {description && <p className="subtext">{description}</p>}
    </div>
  );
}

/** Wraps a form input with an accessible label and optional right-aligned slot. */
export function AuthField({
  id,
  label,
  labelRight,
  children,
}: {
  id: string;
  label: string;
  labelRight?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="text-foreground text-sm font-medium">
          {label}
        </label>
        {labelRight}
      </div>
      {children}
    </div>
  );
}

/** Full-width submit button displaying a spinner while an auth request is pending. */
export function AuthSubmitButton({
  loading,
  label,
  loadingLabel,
}: {
  loading: boolean;
  label: string;
  loadingLabel: string;
}) {
  return (
    <Button type="submit" disabled={loading} className="w-full">
      {loading && (
        <Loader2
          className="size-4 animate-spin"
          strokeWidth={1.75}
          aria-hidden="true"
        />
      )}
      {loading ? loadingLabel : label}
    </Button>
  );
}

/** Renders the live password requirement checklist and strength bar for registration. */
export function PasswordRules({ checks }: { checks: PasswordCheck[] }) {
  const metCount = checks.filter((check) => check.met).length;
  const barEase = "ease-[cubic-bezier(0.22,1,0.36,1)]";

  return (
    <div id="register-password-rules" className="space-y-2 pt-1.5">
      <div className="flex gap-1" aria-hidden="true">
        {checks.map((check, idx) => (
          <span
            key={check.label}
            className={cn(
              "h-1 flex-1 rounded-full transition-colors duration-200",
              barEase,
              idx < metCount ? "bg-primary" : "bg-border-strong",
            )}
          />
        ))}
      </div>
      <ul className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs">
        {checks.map((check) => (
          <li
            key={check.label}
            className={cn(
              "flex items-center gap-1.5 transition-colors duration-200",
              check.met ? "text-foreground" : "text-muted-foreground",
            )}
          >
            <span
              className={cn(
                "shrink-0 rounded-full transition-[background-color,transform] duration-200",
                barEase,
                check.met
                  ? "bg-primary text-primary-foreground flex size-3.5 items-center justify-center"
                  : "bg-border-strong mx-1 size-1.5",
              )}
              aria-hidden="true"
            >
              {check.met && <Check className="size-2.5" strokeWidth={2.5} />}
            </span>
            <span>{check.label}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
