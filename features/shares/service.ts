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
} from "firebase/firestore"
import { getFirebaseDb } from "@/lib/firebase/client"
import type { ShareFormInput } from "./schemas"
import type { ShareHolding } from "./types"
import { buildSharePayload, mergeShareLot } from "./utils"

/** Returns the Firestore collection reference for a user's shares. */
function sharesCollection(uid: string) {
  return collection(getFirebaseDb(), "users", uid, "shares")
}

/** Fetches all share holdings for a user ordered by newest first. */
export async function fetchShares(uid: string): Promise<ShareHolding[]> {
  if (!uid) return []
  const snapshot = await getDocs(
    query(sharesCollection(uid), orderBy("createdAt", "desc"))
  )
  return snapshot.docs.map((item) => ({
    id: item.id,
    ...(item.data() as Omit<ShareHolding, "id">),
  }))
}

/** Creates a new share document under `users/{uid}/shares`. */
export async function createShare(
  uid: string,
  input: ShareFormInput
): Promise<string> {
  const payload = buildSharePayload(input)
  const docRef = await addDoc(sharesCollection(uid), {
    ...payload,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })
  return docRef.id
}

/** Updates an existing share document under `users/{uid}/shares/{shareId}`. */
export async function updateShare(
  uid: string,
  shareId: string,
  input: ShareFormInput,
  currentPrice: number | null
): Promise<void> {
  const payload = buildSharePayload(input, currentPrice)
  await updateDoc(doc(getFirebaseDb(), "users", uid, "shares", shareId), {
    ...payload,
    updatedAt: serverTimestamp(),
  })
}

/** Merges a new purchase lot into an existing share holding document. */
export async function mergeIntoExistingShare(
  uid: string,
  existing: ShareHolding,
  input: ShareFormInput
): Promise<void> {
  const { avgPrice: _avgPrice, ...payload } = mergeShareLot(existing, input)
  void _avgPrice
  await updateDoc(doc(getFirebaseDb(), "users", uid, "shares", existing.id), {
    ...payload,
    updatedAt: serverTimestamp(),
  })
}

/** Deletes a share document under `users/{uid}/shares/{shareId}`. */
export async function deleteShare(uid: string, shareId: string): Promise<void> {
  await deleteDoc(doc(getFirebaseDb(), "users", uid, "shares", shareId))
}
