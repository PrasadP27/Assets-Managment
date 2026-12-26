import { getApp, getApps, initializeApp, type FirebaseApp } from "firebase/app";
import { getAuth, type Auth } from "firebase/auth";
import { getFirestore, type Firestore } from "firebase/firestore";
import { z } from "zod";

const firebaseEnvSchema = z.object({
  apiKey: z.string().min(1),
  authDomain: z.string().min(1),
  projectId: z.string().min(1),
  storageBucket: z.string().min(1),
  messagingSenderId: z.string().min(1),
  appId: z.string().min(1),
});

/** Reads static NEXT_PUBLIC_FIREBASE_* env vars so Next.js inlines them in client bundles. */
function readFirebaseEnv() {
  return {
    apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY ?? "",
    authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN ?? "",
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ?? "",
    storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET ?? "",
    messagingSenderId:
      process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID ?? "",
    appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID ?? "",
  };
}

export class FirebaseConfigError extends Error {
  constructor() {
    super(
      "Firebase is not configured. Add NEXT_PUBLIC_FIREBASE_* values to .env.local.",
    );
    this.name = "FirebaseConfigError";
  }
}

/** Returns whether all required Firebase client environment variables are set. */
export function isFirebaseConfigured(): boolean {
  return firebaseEnvSchema.safeParse(readFirebaseEnv()).success;
}

/** Returns the singleton FirebaseApp, throwing FirebaseConfigError if env vars are missing. */
function getFirebaseApp(): FirebaseApp {
  if (getApps().length > 0) return getApp();

  const parsed = firebaseEnvSchema.safeParse(readFirebaseEnv());
  if (!parsed.success) {
    throw new FirebaseConfigError();
  }

  return initializeApp(parsed.data);
}

/** Returns the Firebase Auth instance for the singleton app. */
export function getFirebaseAuth(): Auth {
  return getAuth(getFirebaseApp());
}

/** Returns the Cloud Firestore instance for the singleton app. */
export function getFirebaseDb(): Firestore {
  return getFirestore(getFirebaseApp());
}
