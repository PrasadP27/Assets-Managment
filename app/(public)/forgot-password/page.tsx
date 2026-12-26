import type { Metadata } from "next"
import { ForgotPasswordForm } from "@/features/auth/components/forgot-password-form"

export const instant = false

export const metadata: Metadata = {
  title: "Reset password — Asset Flow",
}

/** Public password recovery route rendering the reset form. */
export default function ForgotPasswordPage() {
  return <ForgotPasswordForm />
}
