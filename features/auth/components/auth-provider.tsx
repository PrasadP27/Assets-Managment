"use client";

import { getFirebaseAuth, isFirebaseConfigured } from "@/lib/firebase/client";
import { onAuthStateChanged } from "firebase/auth";
import { useEffect } from "react";
import { useAuthStore } from "../store";

/** Subscribes once to Firebase Auth state changes and syncs them into Zustand. */
export function AuthListener() {
  const setAuthState = useAuthStore((state) => state.setAuthState);

  useEffect(() => {
    if (!isFirebaseConfigured()) {
      setAuthState(null, false);
      return;
    }

    const auth = getFirebaseAuth();
    const unsubscribe = onAuthStateChanged(
      auth,
      (nextUser) => setAuthState(nextUser, false),
      () => setAuthState(null, false),
    );

    return unsubscribe;
  }, [setAuthState]);

  return null;
}
