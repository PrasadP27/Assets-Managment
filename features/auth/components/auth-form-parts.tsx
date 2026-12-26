import { Check } from "lucide-react";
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

/** Renders the heading and subtitle block for an auth form. */
export function AuthHeader({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="space-y-1.5 text-center lg:text-left">
      <h1 className="header-text text-2xl">{title}</h1>
      <p className="subtext">{description}</p>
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

/** Renders the live password requirement checklist for registration. */
export function PasswordRules({ checks }: { checks: PasswordCheck[] }) {
  return (
    <ul
      id="register-password-rules"
      className="grid grid-cols-2 gap-x-3 gap-y-1 pt-1 text-xs"
    >
      {checks.map((check) => (
        <li
          key={check.label}
          className={
            check.met
              ? "text-foreground flex items-center gap-1.5 transition-colors duration-200"
              : "text-muted-foreground flex items-center gap-1.5 transition-colors duration-200"
          }
        >
          {check.met ? (
            <span className="bg-primary text-primary-foreground flex size-3.5 shrink-0 items-center justify-center rounded-full transition-transform duration-200">
              <Check
                className="size-2.5"
                strokeWidth={2.5}
                aria-hidden="true"
              />
            </span>
          ) : (
            <span
              className="bg-border-strong mx-1 size-1.5 shrink-0 rounded-full transition-colors duration-200"
              aria-hidden="true"
            />
          )}
          <span>{check.label}</span>
        </li>
      ))}
    </ul>
  );
}
