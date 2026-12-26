import type { Metadata } from "next"
import { RegisterForm } from "@/features/auth/components/register-form"

export const instant = false

export const metadata: Metadata = {
  title: "Create account — Asset Flow",
}

/** Public registration route rendering the sign-up form. */
export default function RegisterPage() {
  return <RegisterForm />
}
