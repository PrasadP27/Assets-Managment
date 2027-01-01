import { getFirebaseDb } from "@/lib/firebase/client"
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
import type {
  BankFormInput,
  BrokerFormInput,
  MemberFormInput,
} from "./schemas"
import type { BankAccount, Broker, Member } from "./types"
import { normalizeDematAccounts } from "./utils"

/** Returns the Firestore collection reference for a user's saved bank accounts. */
function banksCollection(uid: string) {
  return collection(getFirebaseDb(), "users", uid, "banks")
}

/** Returns the Firestore collection reference for a user's saved brokers. */
function brokersCollection(uid: string) {
  return collection(getFirebaseDb(), "users", uid, "brokers")
}

/** Returns the Firestore collection reference for a user's saved members. */
function membersCollection(uid: string) {
  return collection(getFirebaseDb(), "users", uid, "members")
}

/** Fetches all saved bank accounts ordered by newest first. */
export async function fetchBanks(uid: string): Promise<BankAccount[]> {
  if (!uid) return []
  const snapshot = await getDocs(
    query(banksCollection(uid), orderBy("createdAt", "desc"))
  )
  return snapshot.docs.map((item) => ({
    id: item.id,
    ...(item.data() as Omit<BankAccount, "id">),
  }))
}

/** Creates a bank account document and returns the created record. */
export async function createBank(
  uid: string,
  input: BankFormInput
): Promise<BankAccount> {
  const payload = {
    bankName: input.bankName.trim(),
    accountNumber: input.accountNumber.trim(),
    label: input.label.trim(),
  }
  const docRef = await addDoc(banksCollection(uid), {
    ...payload,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })
  return { id: docRef.id, ...payload }
}

/** Updates an existing bank account document. */
export async function updateBank(
  uid: string,
  bankId: string,
  input: BankFormInput
): Promise<void> {
  await updateDoc(doc(getFirebaseDb(), "users", uid, "banks", bankId), {
    bankName: input.bankName.trim(),
    accountNumber: input.accountNumber.trim(),
    label: input.label.trim(),
    updatedAt: serverTimestamp(),
  })
}

/** Deletes a saved bank account document. */
export async function deleteBank(uid: string, bankId: string): Promise<void> {
  await deleteDoc(doc(getFirebaseDb(), "users", uid, "banks", bankId))
}

/** Fetches all saved brokers (with nested demat accounts) ordered by newest first. */
export async function fetchBrokers(uid: string): Promise<Broker[]> {
  if (!uid) return []
  const snapshot = await getDocs(
    query(brokersCollection(uid), orderBy("createdAt", "desc"))
  )
  return snapshot.docs.map((item) => {
    const data = item.data() as Partial<Omit<Broker, "id">>
    return {
      id: item.id,
      brokerName: data.brokerName ?? "",
      dematAccounts: Array.isArray(data.dematAccounts)
        ? data.dematAccounts
        : [],
      createdAt: data.createdAt,
      updatedAt: data.updatedAt,
    }
  })
}

/** Creates a broker document with nested demat accounts and returns the created record. */
export async function createBroker(
  uid: string,
  input: BrokerFormInput
): Promise<Broker> {
  const payload = {
    brokerName: input.brokerName.trim(),
    dematAccounts: normalizeDematAccounts(input.dematAccounts),
  }
  const docRef = await addDoc(brokersCollection(uid), {
    ...payload,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })
  return { id: docRef.id, ...payload }
}

/** Updates an existing broker document and its nested demat accounts. */
export async function updateBroker(
  uid: string,
  brokerId: string,
  input: BrokerFormInput
): Promise<Broker> {
  const payload = {
    brokerName: input.brokerName.trim(),
    dematAccounts: normalizeDematAccounts(input.dematAccounts),
  }
  await updateDoc(doc(getFirebaseDb(), "users", uid, "brokers", brokerId), {
    ...payload,
    updatedAt: serverTimestamp(),
  })
  return { id: brokerId, ...payload }
}

/** Deletes a saved broker document. */
export async function deleteBroker(
  uid: string,
  brokerId: string
): Promise<void> {
  await deleteDoc(doc(getFirebaseDb(), "users", uid, "brokers", brokerId))
}

/** Fetches all saved members ordered by newest first. */
export async function fetchMembers(uid: string): Promise<Member[]> {
  if (!uid) return []
  const snapshot = await getDocs(
    query(membersCollection(uid), orderBy("createdAt", "desc"))
  )
  return snapshot.docs.map((item) => ({
    id: item.id,
    ...(item.data() as Omit<Member, "id">),
  }))
}

/** Creates a member document and returns the created record. */
export async function createMember(
  uid: string,
  input: MemberFormInput
): Promise<Member> {
  const payload = {
    name: input.name.trim(),
    relation: input.relation,
    pan: input.pan.trim().toUpperCase(),
    phone: input.phone.trim(),
    notes: input.notes.trim(),
  }
  const docRef = await addDoc(membersCollection(uid), {
    ...payload,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })
  return { id: docRef.id, ...payload }
}

/** Updates an existing member document. */
export async function updateMember(
  uid: string,
  memberId: string,
  input: MemberFormInput
): Promise<void> {
  await updateDoc(doc(getFirebaseDb(), "users", uid, "members", memberId), {
    name: input.name.trim(),
    relation: input.relation,
    pan: input.pan.trim().toUpperCase(),
    phone: input.phone.trim(),
    notes: input.notes.trim(),
    updatedAt: serverTimestamp(),
  })
}

/** Deletes a saved member document. */
export async function deleteMember(
  uid: string,
  memberId: string
): Promise<void> {
  await deleteDoc(doc(getFirebaseDb(), "users", uid, "members", memberId))
}
