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
import type { StockQuoteRequest } from "@/lib/market-data/types"
import type { ShareFormInput } from "./schemas"
import type {
  ShareHolding,
  SharePricesResponse,
  StockCatalogEntry,
} from "./types"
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

/** Fetches cached or refreshed equity quotes from the server route handler. */
export async function fetchShareQuotes(
  requests: StockQuoteRequest[],
  force = false
): Promise<SharePricesResponse> {
  const response = await fetch("/api/shares/prices", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ requests, force }),
  })
  if (!response.ok) {
    const errorBody = (await response.json().catch(() => null)) as {
      error?: string
    } | null
    throw new Error(errorBody?.error || "Could not fetch stock prices")
  }
  return (await response.json()) as SharePricesResponse
}

/** Loads the static NSE/BSE equity script catalog from `public/data/stocks.json`. */
export async function fetchStockCatalog(): Promise<StockCatalogEntry[]> {
  const response = await fetch("/data/stocks.json")
  if (!response.ok) {
    throw new Error("Could not load stock catalog")
  }
  const rows = (await response.json()) as Array<
    [string, string | null, string | null]
  >
  return rows.map(([name, nse, bse]) => ({ name, nse, bse }))
}
