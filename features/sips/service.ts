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
  writeBatch,
} from "firebase/firestore"
import { getFirebaseDb } from "@/lib/firebase/client"
import type { MutualFundFormInput, RdFormInput } from "./schemas"
import type { MutualFund, RdRecord } from "./types"
import { buildMfPayload, buildRdPayload } from "./utils"

/** Returns the Firestore collection reference for a user's RDs. */
function rdsCollection(uid: string) {
  return collection(getFirebaseDb(), "users", uid, "rds")
}

/** Returns the Firestore collection reference for a user's Mutual Funds. */
function mutualFundsCollection(uid: string) {
  return collection(getFirebaseDb(), "users", uid, "mutual_funds")
}

/** Returns the Firestore transactions subcollection for a Mutual Fund. */
function txCollection(uid: string, mfId: string) {
  return collection(
    getFirebaseDb(),
    "users",
    uid,
    "mutual_funds",
    mfId,
    "transactions"
  )
}

/** Fetches all RDs for a user ordered by newest first. */
export async function fetchRds(uid: string): Promise<RdRecord[]> {
  if (!uid) return []
  const snapshot = await getDocs(
    query(rdsCollection(uid), orderBy("createdAt", "desc"))
  )
  return snapshot.docs.map((item) => ({
    id: item.id,
    ...(item.data() as Omit<RdRecord, "id">),
  }))
}

/** Creates a new RD document under `users/{uid}/rds`. */
export async function createRd(
  uid: string,
  input: RdFormInput
): Promise<string> {
  const docRef = await addDoc(rdsCollection(uid), {
    ...buildRdPayload(input),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })
  return docRef.id
}

/** Updates an existing RD document under `users/{uid}/rds/{rdId}`. */
export async function updateRd(
  uid: string,
  rdId: string,
  input: RdFormInput
): Promise<void> {
  await updateDoc(doc(getFirebaseDb(), "users", uid, "rds", rdId), {
    ...buildRdPayload(input),
    updatedAt: serverTimestamp(),
  })
}

/** Deletes an RD document under `users/{uid}/rds/{rdId}`. */
export async function deleteRd(uid: string, rdId: string): Promise<void> {
  await deleteDoc(doc(getFirebaseDb(), "users", uid, "rds", rdId))
}

/** Fetches all Mutual Funds for a user ordered by newest first. */
export async function fetchMutualFunds(uid: string): Promise<MutualFund[]> {
  if (!uid) return []
  const snapshot = await getDocs(
    query(mutualFundsCollection(uid), orderBy("createdAt", "desc"))
  )
  return snapshot.docs.map((item) => ({
    id: item.id,
    ...(item.data() as Omit<MutualFund, "id">),
  }))
}

/** Creates a new Mutual Fund document under `users/{uid}/mutual_funds`. */
export async function createMutualFund(
  uid: string,
  input: MutualFundFormInput
): Promise<string> {
  const docRef = await addDoc(mutualFundsCollection(uid), {
    ...buildMfPayload(input),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })
  return docRef.id
}

/** Updates an existing Mutual Fund while preserving transaction-tracked totals. */
export async function updateMutualFund(
  uid: string,
  existing: MutualFund,
  input: MutualFundFormInput
): Promise<void> {
  await updateDoc(doc(getFirebaseDb(), "users", uid, "mutual_funds", existing.id), {
    ...buildMfPayload(input, existing),
    updatedAt: serverTimestamp(),
  })
}

/** Deletes a Mutual Fund and any legacy `transactions` subcollection docs in a batch. */
export async function deleteMutualFund(
  uid: string,
  mfId: string
): Promise<void> {
  const db = getFirebaseDb()
  const txSnapshot = await getDocs(txCollection(uid, mfId))
  const batch = writeBatch(db)
  txSnapshot.docs.forEach((txDoc) => batch.delete(txDoc.ref))
  batch.delete(doc(db, "users", uid, "mutual_funds", mfId))
  await batch.commit()
}
