"use client"

import { useCallback, useMemo } from "react"
import { useCachedQuery, useRevalidate } from "@/lib/query/hooks"
import { fetchBanks, fetchBrokers, fetchMembers } from "./service"

/** Queries and caches saved bank accounts for the given user ID. */
export function useBanks(uid: string) {
  const queryKey = useMemo(() => ["banks", uid] as const, [uid])
  const revalidate = useRevalidate()
  const query = useCachedQuery(queryKey, () => fetchBanks(uid), {
    enabled: Boolean(uid),
  })
  const refresh = useCallback(() => void revalidate(queryKey), [revalidate, queryKey])
  return { ...query, banks: query.data ?? [], refresh, queryKey }
}

/** Queries and caches saved brokers and their demat accounts for the given user ID. */
export function useBrokers(uid: string) {
  const queryKey = useMemo(() => ["brokers", uid] as const, [uid])
  const revalidate = useRevalidate()
  const query = useCachedQuery(queryKey, () => fetchBrokers(uid), {
    enabled: Boolean(uid),
  })
  const refresh = useCallback(() => void revalidate(queryKey), [revalidate, queryKey])
  return { ...query, brokers: query.data ?? [], refresh, queryKey }
}

/** Queries and caches saved members for the given user ID. */
export function useMembers(uid: string) {
  const queryKey = useMemo(() => ["members", uid] as const, [uid])
  const revalidate = useRevalidate()
  const query = useCachedQuery(queryKey, () => fetchMembers(uid), {
    enabled: Boolean(uid),
  })
  const refresh = useCallback(() => void revalidate(queryKey), [revalidate, queryKey])
  return { ...query, members: query.data ?? [], refresh, queryKey }
}
