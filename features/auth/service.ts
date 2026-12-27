import { getFirebaseAuth, getFirebaseDb } from "@/lib/firebase/client";
import { clearQueryCache } from "@/lib/query/client";
import {
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from "firebase/auth";
import { doc, serverTimestamp, setDoc } from "firebase/firestore";
import { getErrorCode } from "./errors";
import type { LoginInput, RegisterInput } from "./schemas";
import type { UserProfile } from "./types";

/** Signs a user in with email and password via Firebase Auth. */
export async function loginWithEmail({ email, password }: LoginInput) {
  const auth = getFirebaseAuth();
  return signInWithEmailAndPassword(auth, email, password);
}

/** Creates a Firebase Auth user, updates displayName, and persists `/users/{uid}` in Firestore. */
export async function registerWithEmail({
  name,
  email,
  password,
}: RegisterInput) {
  const auth = getFirebaseAuth();
  const db = getFirebaseDb();

  const credential = await createUserWithEmailAndPassword(
    auth,
    email,
    password,
  );
  const { user } = credential;

  await updateProfile(user, { displayName: name });

  const profile: UserProfile = {
    uid: user.uid,
    name,
    // Match request.auth.token.email so firebase/firestore.rules create validation succeeds.
    email: user.email ?? email,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  await setDoc(doc(db, "users", user.uid), profile);
  return user;
}

/** Sends a password reset email while suppressing account-lookup errors. */
export async function requestPasswordReset(email: string): Promise<void> {
  const auth = getFirebaseAuth();
  try {
    await sendPasswordResetEmail(auth, email);
  } catch (error) {
    const code = getErrorCode(error);
    // Suppress account-lookup errors so callers always show a neutral confirmation.
    if (code === "auth/user-not-found" || code === "auth/invalid-email") {
      return;
    }
    throw error;
  }
}

/** Signs the current user out of Firebase Auth and clears all cached queries. */
export async function logout(): Promise<void> {
  const auth = getFirebaseAuth();
  await signOut(auth);
  clearQueryCache();
}
