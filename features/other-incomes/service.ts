import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  writeBatch,
} from "firebase/firestore"
import { getFirebaseDb } from "@/lib/firebase/client"
import type { IncomeEntryFormInput, OtherIncomeFormInput } from "./schemas"
import type { IncomeEntry, OtherIncomeAsset } from "./types"
import {
  buildEntryPayload,
  buildIncomePayload,
  computeEntryTotalsDelta,
} from "./utils"

/** Returns the Firestore collection reference for a user's other-income assets. */
function incomesCollection(uid: string) {
  return collection(getFirebaseDb(), "users", uid, "other_incomes")
}

/** Returns the Firestore subcollection reference for an asset's payout logs. */
function entriesCollection(uid: string, assetId: string) {
  return collection(
    getFirebaseDb(),
    "users",
    uid,
    "other_incomes",
    assetId,
    "entries"
  )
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

/** Updates an existing other-income asset while preserving received totals. */
export async function updateOtherIncome(
  uid: string,
  existing: OtherIncomeAsset,
  input: OtherIncomeFormInput
): Promise<void> {
  await updateDoc(
    doc(getFirebaseDb(), "users", uid, "other_incomes", existing.id),
    {
      ...buildIncomePayload(input, existing),
      updatedAt: serverTimestamp(),
    }
  )
}

/** Deletes an other-income asset and its `entries` subcollection in a batch. */
export async function deleteOtherIncome(
  uid: string,
  assetId: string
): Promise<void> {
  const db = getFirebaseDb()
  const entrySnapshot = await getDocs(entriesCollection(uid, assetId))
  const batch = writeBatch(db)
  entrySnapshot.docs.forEach((entryDoc) => batch.delete(entryDoc.ref))
  batch.delete(doc(db, "users", uid, "other_incomes", assetId))
  await batch.commit()
}

/** Fetches payout log entries for an asset ordered by newest date first. */
export async function fetchIncomeEntries(
  uid: string,
  assetId: string
): Promise<IncomeEntry[]> {
  if (!uid || !assetId) return []
  const snapshot = await getDocs(
    query(entriesCollection(uid, assetId), orderBy("date", "desc"))
  )
  return snapshot.docs.map((item) => ({
    id: item.id,
    ...(item.data() as Omit<IncomeEntry, "id">),
  }))
}

/** Atomically logs a received, pending, or empty entry and optionally updates totals/rate. */
export async function logIncomeEntry(
  uid: string,
  asset: OtherIncomeAsset,
  input: IncomeEntryFormInput
): Promise<void> {
  const db = getFirebaseDb()
  const entryRef = doc(entriesCollection(uid, asset.id))
  const assetRef = doc(db, "users", uid, "other_incomes", asset.id)
  const payload = buildEntryPayload(input, asset.mySharePercent)

  const batch = writeBatch(db)
  batch.set(entryRef, {
    ...payload,
    createdAt: serverTimestamp(),
  })

  const parentUpdates: Record<string, unknown> = {}
  if (payload.status === "received") {
    parentUpdates.totalReceived = Number(
      (asset.totalReceived + payload.grossAmount).toFixed(2)
    )
    parentUpdates.myTotalReceived = Number(
      (asset.myTotalReceived + payload.myShareAmount).toFixed(2)
    )
  }
  if (
    payload.status !== "empty" &&
    input.updateRecurringRate &&
    asset.incomeMode === "recurring"
  ) {
    parentUpdates.recurringIncome = payload.grossAmount
  }

  if (Object.keys(parentUpdates).length > 0) {
    parentUpdates.updatedAt = serverTimestamp()
    batch.update(assetRef, parentUpdates)
  }

  await batch.commit()
}

/** Atomically marks a pending payout entry as received and updates parent totals. */
export async function markEntryReceived(
  uid: string,
  asset: OtherIncomeAsset,
  entry: IncomeEntry
): Promise<void> {
  if (entry.status !== "pending") return
  const db = getFirebaseDb()
  const entryRef = doc(entriesCollection(uid, asset.id), entry.id)
  const assetRef = doc(db, "users", uid, "other_incomes", asset.id)
  const next = computeEntryTotalsDelta(
    asset.totalReceived,
    asset.myTotalReceived,
    entry,
    { ...entry, status: "received" }
  )

  const batch = writeBatch(db)
  batch.update(entryRef, { status: "received" })
  batch.update(assetRef, {
    totalReceived: next.totalReceived,
    myTotalReceived: next.myTotalReceived,
    updatedAt: serverTimestamp(),
  })
  await batch.commit()
}

/** Atomically updates a log entry and adjusts parent received totals and optional rent rate. */
export async function updateIncomeEntry(
  uid: string,
  asset: OtherIncomeAsset,
  existingEntry: IncomeEntry,
  input: IncomeEntryFormInput
): Promise<void> {
  const db = getFirebaseDb()
  const entryRef = doc(entriesCollection(uid, asset.id), existingEntry.id)
  const assetRef = doc(db, "users", uid, "other_incomes", asset.id)
  const payload = buildEntryPayload(input, asset.mySharePercent)
  const totals = computeEntryTotalsDelta(
    asset.totalReceived,
    asset.myTotalReceived,
    existingEntry,
    payload
  )

  const batch = writeBatch(db)
  batch.update(entryRef, { ...payload })

  const parentUpdates: Record<string, unknown> = {}
  if (totals.changed) {
    parentUpdates.totalReceived = totals.totalReceived
    parentUpdates.myTotalReceived = totals.myTotalReceived
  }
  if (
    payload.status !== "empty" &&
    input.updateRecurringRate &&
    asset.incomeMode === "recurring"
  ) {
    parentUpdates.recurringIncome = payload.grossAmount
  }

  if (Object.keys(parentUpdates).length > 0) {
    parentUpdates.updatedAt = serverTimestamp()
    batch.update(assetRef, parentUpdates)
  }

  await batch.commit()
}

/** Atomically deletes a log entry and subtracts it from received totals if it was received. */
export async function deleteIncomeEntry(
  uid: string,
  asset: OtherIncomeAsset,
  entry: IncomeEntry
): Promise<void> {
  const db = getFirebaseDb()
  const entryRef = doc(entriesCollection(uid, asset.id), entry.id)
  const assetRef = doc(db, "users", uid, "other_incomes", asset.id)
  const totals = computeEntryTotalsDelta(
    asset.totalReceived,
    asset.myTotalReceived,
    entry,
    null
  )

  const batch = writeBatch(db)
  batch.delete(entryRef)
  if (totals.changed) {
    batch.update(assetRef, {
      totalReceived: totals.totalReceived,
      myTotalReceived: totals.myTotalReceived,
      updatedAt: serverTimestamp(),
    })
  }
  await batch.commit()
}
