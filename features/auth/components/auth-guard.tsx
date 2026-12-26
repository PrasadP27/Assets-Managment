"use client";

import { Skeleton } from "@/components/ui/skeleton";
import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { useAuthStore } from "../store";

/** Renders a centered loading placeholder while auth state resolves. */
function GuardSkeleton() {
  return (
    <div className="flex min-h-dvh w-full items-center justify-center p-6">
      <div className="w-full max-w-sm space-y-3">
        <Skeleton className="h-6 w-32 rounded-lg" />
        <Skeleton className="h-12 w-full rounded-2xl" />
        <Skeleton className="h-12 w-full rounded-2xl" />
      </div>
    </div>
  );
}

/** Reads auth state and router instance for route guard components. */
function useAuthState() {
  const user = useAuthStore((state) => state.user);
  const loading = useAuthStore((state) => state.loading);
  const isSubmittingAuth = useAuthStore((state) => state.isSubmittingAuth);
  const router = useRouter();
  return { user, loading, isSubmittingAuth, router };
}

/** Blocks unauthenticated visitors from private routes and redirects them to `/login`. */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { user, loading, router } = useAuthState();

  useEffect(() => {
    if (!loading && !user) router.replace("/login");
  }, [loading, user, router]);

  return loading || !user ? <GuardSkeleton /> : <>{children}</>;
}

/** Blocks signed-in users from public auth routes and redirects them to `/dashboard`. */
export function RedirectIfAuthed({ children }: { children: ReactNode }) {
  const { user, loading, isSubmittingAuth, router } = useAuthState();

  useEffect(() => {
    // Wait until login/register finishes persisting Firestore profile before leaving public routes.
    if (!loading && user && !isSubmittingAuth) router.replace("/dashboard");
  }, [loading, user, isSubmittingAuth, router]);

  return loading || (user && !isSubmittingAuth) ? (
    <GuardSkeleton />
  ) : (
    <>{children}</>
  );
}

/** Redirects the root route (`/`) to `/dashboard` or `/login` once auth resolves. */
export function HomeRedirect() {
  const { user, loading, router } = useAuthState();

  useEffect(() => {
    if (!loading) router.replace(user ? "/dashboard" : "/login");
  }, [loading, user, router]);

  return <GuardSkeleton />;
}
