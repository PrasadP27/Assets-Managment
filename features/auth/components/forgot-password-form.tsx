"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, MailCheck } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { mapAuthError } from "../errors";
import { forgotPasswordSchema, type ForgotPasswordInput } from "../schemas";
import { requestPasswordReset } from "../service";
import { AuthField, AuthHeader, toastFirstError } from "./auth-form-parts";

const RESEND_COOLDOWN_SECONDS = 30;

/** Link button returning the user to the sign-in page. */
function BackToLogin() {
  return (
    <Link
      href="/login"
      className="text-text-secondary hover:bg-muted hover:text-foreground inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl text-sm font-medium transition-colors"
    >
      <ArrowLeft className="size-4" strokeWidth={1.5} aria-hidden="true" />
      Back to sign in
    </Link>
  );
}

/** Password reset request form with neutral confirmation and 30s resend cooldown. */
export function ForgotPasswordForm() {
  const [submitted, setSubmitted] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordInput>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
  });

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setInterval(() => {
      setCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldown]);

  /** Triggers a password reset email and starts the resend cooldown timer. */
  async function onSubmit(values: ForgotPasswordInput) {
    try {
      await requestPasswordReset(values.email);
      toast.success(
        "If an account exists for that email, a reset link has been sent",
      );
      setSubmitted(true);
      setCooldown(RESEND_COOLDOWN_SECONDS);
    } catch (error) {
      toast.error(mapAuthError(error, "reset"));
    }
  }

  if (submitted) {
    return (
      <div className="space-y-6">
        <div className="bg-primary-soft text-primary flex size-11 items-center justify-center rounded-2xl">
          <MailCheck className="size-5" strokeWidth={1.5} aria-hidden="true" />
        </div>
        <AuthHeader
          title="Check your email"
          description="If an account exists for that email, a reset link has been sent."
        />
        <div className="space-y-3">
          <Button
            type="button"
            variant="secondary"
            disabled={cooldown > 0 || isSubmitting}
            onClick={() => cooldown === 0 && onSubmit(getValues())}
            className="h-12 w-full rounded-2xl font-medium transition-[background-color,transform,opacity] duration-150 active:scale-[0.985]"
          >
            {cooldown > 0 ? `Resend in ${cooldown}s` : "Send another link"}
          </Button>
          <BackToLogin />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <AuthHeader
        title="Reset password"
        description="Enter your account email and we will send a password reset link"
      />
      <form
        onSubmit={handleSubmit(onSubmit, toastFirstError)}
        noValidate
        className="space-y-4"
      >
        <AuthField id="reset-email" label="Email">
          <Input
            id="reset-email"
            type="email"
            autoComplete="email"
            inputMode="email"
            placeholder="you@example.com"
            aria-invalid={Boolean(errors.email)}
            {...register("email")}
          />
        </AuthField>
        <Button
          type="submit"
          disabled={isSubmitting}
          className="h-12 w-full rounded-2xl font-medium transition-[background-color,transform,opacity] duration-150 active:scale-[0.985]"
        >
          {isSubmitting ? "Sending link..." : "Send reset link"}
        </Button>
      </form>
      <BackToLogin />
    </div>
  );
}
