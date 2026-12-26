import type { FieldValue, Timestamp } from "firebase/firestore"

export interface UserProfile {
  uid: string
  name: string
  email: string
  createdAt: Timestamp | FieldValue
  updatedAt: Timestamp | FieldValue
}
