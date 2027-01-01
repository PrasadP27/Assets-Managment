import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
} from "firebase/firestore"
import { getFirebaseDb } from "@/lib/firebase/client"
import type { OtherIncomeFormInput } from "./schemas"
import type { OtherIncomeAsset } from "./types"
import { buildIncomePayload } from "./utils"

/** Returns the Firestore collection reference for a user's other-income assets. */
function incomesCollection(uid: string) {
  return collection(getFirebaseDb(), "users", uid, "other_incomes")
}

/** Fetches all other-income assets for a user ordered by newest first. */
export async function fetchOtherIncomes(
  uid: string
): Promise<OtherIncomeAsset[]> {
  if (!uid) return []
  const snapshot = await getDocs(
    query(incomesCollection(uid), orderBy("createdAt", "desc"))
  )
  return snapshot.docs.map((item) => ({
    id: item.id,
    ...(item.data() as Omit<OtherIncomeAsset, "id">),
  }))
}

/** Fetches a single other-income asset by ID (returns `null` if missing). */
export async function fetchOtherIncomeById(
  uid: string,
  assetId: string
): Promise<OtherIncomeAsset | null> {
  if (!uid || !assetId) return null
  const snap = await getDoc(
    doc(getFirebaseDb(), "users", uid, "other_incomes", assetId)
  )
  if (!snap.exists()) return null
  return { id: snap.id, ...(snap.data() as Omit<OtherIncomeAsset, "id">) }
}

/** Creates a new other-income asset under `users/{uid}/other_incomes`. */
export async function createOtherIncome(
  uid: string,
  input: OtherIncomeFormInput
): Promise<string> {
  const docRef = await addDoc(incomesCollection(uid), {
    ...buildIncomePayload(input),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })
  return docRef.id
}

/** Updates an existing other-income asset document. */
export async function updateOtherIncome(
  uid: string,
  existing: OtherIncomeAsset,
  input: OtherIncomeFormInput
): Promise<void> {
  await updateDoc(
    doc(getFirebaseDb(), "users", uid, "other_incomes", existing.id),
    {
      ...buildIncomePayload(input),
      updatedAt: serverTimestamp(),
    }
  )
}

/** Permanently deletes an other-income asset document. */
export async function deleteOtherIncome(
  uid: string,
  assetId: string
): Promise<void> {
  await deleteDoc(doc(getFirebaseDb(), "users", uid, "other_incomes", assetId))
}
