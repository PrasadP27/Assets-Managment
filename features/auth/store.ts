import { create } from "zustand"
import type { User } from "firebase/auth"

interface AuthState {
  user: User | null
  loading: boolean
  isSubmittingAuth: boolean
  setAuthState: (user: User | null, loading: boolean) => void
  setIsSubmittingAuth: (isSubmittingAuth: boolean) => void
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  loading: true,
  isSubmittingAuth: false,
  setAuthState: (user, loading) => set({ user, loading }),
  setIsSubmittingAuth: (isSubmittingAuth) => set({ isSubmittingAuth }),
}))
