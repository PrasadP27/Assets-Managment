"use client";

import { Input } from "@/components/ui/input";
import { cn } from "cn";
import { Eye, EyeOff } from "lucide-react";
import { useState, type ComponentProps } from "react";

type PasswordInputProps = Omit<ComponentProps<typeof Input>, "type">;

/** Password input with an accessible show/hide visibility toggle button. */
export function PasswordInput({ className, ...props }: PasswordInputProps) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative">
      <Input
        {...props}
        type={visible ? "text" : "password"}
        className={cn("pr-12", className)}
      />
      <button
        type="button"
        onClick={() => setVisible((prev) => !prev)}
        aria-label={visible ? "Hide password" : "Show password"}
        aria-pressed={visible}
        className="text-muted-foreground hover:text-foreground focus-visible:outline-ring absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-r-2xl transition-[color,transform] duration-150 focus-visible:outline-2 focus-visible:outline-offset-0 active:scale-95"
      >
        {visible ? (
          <EyeOff className="size-4" strokeWidth={1.5} aria-hidden="true" />
        ) : (
          <Eye className="size-4" strokeWidth={1.5} aria-hidden="true" />
        )}
      </button>
    </div>
  );
}
