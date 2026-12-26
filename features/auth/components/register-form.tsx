"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { mapAuthError } from "../errors";
import {
  getPasswordChecks,
  registerSchema,
  type RegisterInput,
} from "../schemas";
import { registerWithEmail } from "../service";
import { useAuthStore } from "../store";
import {
  AuthField,
  AuthHeader,
  PasswordRules,
  toastFirstError,
} from "./auth-form-parts";
import { PasswordInput } from "./password-input";

/** Account registration form creating a Firebase Auth user and Firestore profile. */
export function RegisterForm() {
  const router = useRouter();
  const setAuthState = useAuthStore((state) => state.setAuthState);
  const setIsSubmittingAuth = useAuthStore(
    (state) => state.setIsSubmittingAuth,
  );

  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
  } = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: "", email: "", password: "" },
  });

  const passwordValue = useWatch({
    control,
    name: "password",
    defaultValue: "",
  });

  /** Creates the account, persists `/users/{uid}`, and redirects to `/dashboard`. */
  async function onSubmit(values: RegisterInput) {
    setIsSubmittingAuth(true);
    try {
      const user = await registerWithEmail(values);
      setAuthState(user, false);
      toast.success("Account created");
      router.replace("/dashboard");
    } catch (error) {
      toast.error(mapAuthError(error, "register"));
    } finally {
      setIsSubmittingAuth(false);
    }
  }

  return (
    <div className="space-y-6">
      <AuthHeader
        title="Create account"
        description="Set up your ledger to track shares, FDs, SIPs, and mutual funds"
      />
      <form
        onSubmit={handleSubmit(onSubmit, toastFirstError)}
        noValidate
        className="space-y-4"
      >
        <AuthField id="register-name" label="Full name">
          <Input
            id="register-name"
            type="text"
            autoComplete="name"
            placeholder="Aarav Mehta"
            aria-invalid={Boolean(errors.name)}
            {...register("name")}
          />
        </AuthField>
        <AuthField id="register-email" label="Email">
          <Input
            id="register-email"
            type="email"
            autoComplete="email"
            inputMode="email"
            placeholder="you@example.com"
            aria-invalid={Boolean(errors.email)}
            {...register("email")}
          />
        </AuthField>
        <AuthField id="register-password" label="Password">
          <PasswordInput
            id="register-password"
            autoComplete="new-password"
            placeholder="Create password"
            aria-invalid={Boolean(errors.password)}
            aria-describedby="register-password-rules"
            {...register("password")}
          />
          <PasswordRules checks={getPasswordChecks(passwordValue)} />
        </AuthField>
        <Button
          type="submit"
          disabled={isSubmitting}
          className="h-12 w-full rounded-2xl font-medium transition-[background-color,transform,opacity] duration-150 active:scale-[0.985]"
        >
          {isSubmitting ? "Creating account..." : "Create account"}
        </Button>
      </form>
      <p className="text-muted-foreground text-center text-sm">
        Already have an account?{" "}
        <Link
          href="/login"
          className="text-foreground decoration-primary/70 hover:decoration-primary font-medium underline underline-offset-4 transition-colors"
        >
          Sign in
        </Link>
      </p>
    </div>
  );
}
