"use client";

import { Input } from "@/components/ui/input";
import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { mapAuthError } from "../errors";
import { loginSchema, type LoginInput } from "../schemas";
import { loginWithEmail } from "../service";
import { useAuthStore } from "../store";
import {
  AuthField,
  AuthHeader,
  AuthSubmitButton,
  toastFirstError,
} from "./auth-form-parts";
import { PasswordInput } from "./password-input";

/** Email and password sign-in form backed by React Hook Form, Zod, and Firebase Auth. */
export function LoginForm() {
  const router = useRouter();
  const setAuthState = useAuthStore((state) => state.setAuthState);
  const setIsSubmittingAuth = useAuthStore(
    (state) => state.setIsSubmittingAuth,
  );

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  /** Signs the user in and redirects to `/dashboard`, showing errors via toast. */
  async function onSubmit(values: LoginInput) {
    setIsSubmittingAuth(true);
    try {
      const credential = await loginWithEmail(values);
      // Sync Zustand immediately so RequireAuth on /dashboard does not bounce back to /login.
      setAuthState(credential.user, false);
      toast.success("Signed in");
      router.replace("/dashboard");
    } catch (error) {
      toast.error(mapAuthError(error, "login"));
    } finally {
      setIsSubmittingAuth(false);
    }
  }

  return (
    <div className="space-y-6">
      <AuthHeader title="Sign in" />
      <form
        onSubmit={handleSubmit(onSubmit, toastFirstError)}
        noValidate
        className="space-y-4"
      >
        <AuthField id="login-email" label="Email">
          <Input
            id="login-email"
            type="email"
            autoComplete="email"
            inputMode="email"
            placeholder="you@example.com"
            aria-invalid={Boolean(errors.email)}
            {...register("email")}
          />
        </AuthField>
        <AuthField
          id="login-password"
          label="Password"
          labelRight={
            <Link
              href="/forgot-password"
              className="text-text-secondary hover:text-foreground text-xs font-medium transition-colors"
            >
              Forgot password?
            </Link>
          }
        >
          <PasswordInput
            id="login-password"
            autoComplete="current-password"
            placeholder="Enter password"
            aria-invalid={Boolean(errors.password)}
            {...register("password")}
          />
        </AuthField>
        <AuthSubmitButton
          loading={isSubmitting}
          label="Sign in"
          loadingLabel="Signing in"
        />
      </form>
      <p className="text-muted-foreground text-center text-sm">
        New to Asset Flow?{" "}
        <Link
          href="/register"
          className="text-foreground decoration-primary/70 hover:decoration-primary font-medium underline underline-offset-4 transition-colors"
        >
          Create account
        </Link>
      </p>
    </div>
  );
}
