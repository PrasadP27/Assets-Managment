"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, MailCheck } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { mapAuthError } from "../errors";
import { forgotPasswordSchema, type ForgotPasswordInput } from "../schemas";
import { requestPasswordReset } from "../service";
import {
  AuthField,
  AuthHeader,
  AuthSubmitButton,
  toastFirstError,
} from "./auth-form-parts";
import { AUTH_EASE } from "./auth-stage";

const RESEND_COOLDOWN_SECONDS = 30;
const STEP_MOTION = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -8 },
  transition: { duration: 0.22, ease: AUTH_EASE },
} as const;

/** Link button returning the user to the sign-in page. */
function BackToLogin() {
  return (
    <Link
      href="/login"
      className="group text-text-secondary hover:bg-card hover:text-foreground inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl text-sm font-medium transition-colors duration-150"
    >
      <ArrowLeft
        className="size-4 transition-transform duration-150 group-hover:-translate-x-0.5"
        strokeWidth={1.5}
        aria-hidden="true"
      />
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

  return (
    <AnimatePresence mode="wait" initial={false}>
      {submitted ? (
        <motion.div key="sent" {...STEP_MOTION} className="space-y-6">
          <div className="bg-primary-soft text-primary flex size-11 items-center justify-center rounded-2xl">
            <MailCheck
              className="size-5"
              strokeWidth={1.5}
              aria-hidden="true"
            />
          </div>
          <AuthHeader
            title="Check your email"
            description="If an account exists for that email, a reset link has been sent"
          />
          <div className="space-y-3">
            <Button
              type="button"
              disabled={cooldown > 0 || isSubmitting}
              onClick={() => cooldown === 0 && onSubmit(getValues())}
              className="bg-card text-foreground hover:bg-muted w-full tabular-nums"
            >
              {cooldown > 0 ? `Resend in ${cooldown}s` : "Send another link"}
            </Button>
            <BackToLogin />
          </div>
        </motion.div>
      ) : (
        <motion.div key="form" {...STEP_MOTION} className="space-y-6">
          <AuthHeader title="Reset password" />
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
            <AuthSubmitButton
              loading={isSubmitting}
              label="Send reset link"
              loadingLabel="Sending link"
            />
          </form>
          <BackToLogin />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
