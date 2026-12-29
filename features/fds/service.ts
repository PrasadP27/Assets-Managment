import { getFirebaseDb } from "@/lib/firebase/client";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
} from "firebase/firestore";
import type { FdFormInput } from "./schemas";
import type { FixedDeposit } from "./types";
import { buildFdPayload } from "./utils";

/** Returns the Firestore collection reference for a user's fixed deposits. */
function fdsCollection(uid: string) {
  return collection(getFirebaseDb(), "users", uid, "fds");
}

/** Fetches all fixed deposits for a user ordered by newest first. */
export async function fetchFds(uid: string): Promise<FixedDeposit[]> {
  if (!uid) return [];
  const snapshot = await getDocs(
    query(fdsCollection(uid), orderBy("createdAt", "desc")),
  );
  return snapshot.docs.map((item) => ({
    id: item.id,
    ...(item.data() as Omit<FixedDeposit, "id">),
  }));
}

/** Creates a new fixed deposit document under `users/{uid}/fds`. */
export async function createFd(
  uid: string,
  input: FdFormInput,
): Promise<string> {
  const payload = buildFdPayload(input);
  const docRef = await addDoc(fdsCollection(uid), {
    ...payload,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return docRef.id;
}

/** Updates an existing fixed deposit document under `users/{uid}/fds/{fdId}`. */
export async function updateFd(
  uid: string,
  fdId: string,
  input: FdFormInput,
): Promise<void> {
  const payload = buildFdPayload(input);
  await updateDoc(doc(getFirebaseDb(), "users", uid, "fds", fdId), {
    ...payload,
    updatedAt: serverTimestamp(),
  });
}

/** Deletes a fixed deposit document under `users/{uid}/fds/{fdId}`. */
export async function deleteFd(uid: string, fdId: string): Promise<void> {
  await deleteDoc(doc(getFirebaseDb(), "users", uid, "fds", fdId));
}
