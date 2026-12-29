import { create } from "zustand"
import { persist } from "zustand/middleware"

export const MASKED_AMOUNT = "••••••"

interface PrivacyState {
  showAmounts: boolean
  toggleAmounts: () => void
}

/** Global persisted toggle controlling monetary amount visibility across all pages. */
export const usePrivacyStore = create<PrivacyState>()(
  persist(
    (set) => ({
      showAmounts: true,
      toggleAmounts: () => set((state) => ({ showAmounts: !state.showAmounts })),
    }),
    { name: "asset-flow-privacy" }
  )
)

/** Returns a formatted amount string or masked placeholder based on visibility. */
export function maskAmount(formatted: string, showAmounts: boolean): string {
  return showAmounts ? formatted : MASKED_AMOUNT
}
