import { HomeRedirect } from "@/features/auth/components/auth-guard"

/** Root entry route redirecting visitors based on authentication state. */
export default function HomePage() {
  return <HomeRedirect />
}
