import * as React from "react"
import { RequireAuth } from "@/features/auth/components/auth-guard"

// Gate all private routes until Firebase Auth state resolves.
export const instant = false

/** Layout gating all private routes behind `RequireAuth`. */
export default function PrivateLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return <RequireAuth>{children}</RequireAuth>
}
