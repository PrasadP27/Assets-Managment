import type { Metadata } from "next"
import { LoginForm } from "@/features/auth/components/login-form"

export const instant = false

export const metadata: Metadata = {
  title: "Sign in — Asset Flow",
}

/** Public sign-in route rendering the login form. */
export default function LoginPage() {
  return <LoginForm />
}
