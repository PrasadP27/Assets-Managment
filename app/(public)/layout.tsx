import * as React from "react"
import { RedirectIfAuthed } from "@/features/auth/components/auth-guard"
import { AuthShell } from "@/features/auth/components/auth-shell"

// Gate public auth routes until Firebase Auth state resolves.
export const instant = false

/** Layout gating public auth pages behind `RedirectIfAuthed` and `AuthShell`. */
export default function PublicLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <RedirectIfAuthed>
      <AuthShell>{children}</AuthShell>
    </RedirectIfAuthed>
  )
}
