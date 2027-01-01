"use client"

import { useCallback } from "react"
import {
  keepPreviousData,
  useQuery,
  useQueryClient,
  type QueryKey,
  type UseQueryResult,
} from "@tanstack/react-query"
import { DEFAULT_STALE_TIME_MS, revalidateQuery } from "./client"

interface CachedQueryOptions {
  enabled?: boolean
  staleTime?: number
  gcTime?: number
}

/** Reusable hook to fetch and cache async data via TanStack Query. */
export function useCachedQuery<TData>(
  queryKey: QueryKey,
  fetcher: () => Promise<TData>,
  options: CachedQueryOptions = {}
): UseQueryResult<TData> {
  return useQuery({
    queryKey,
    queryFn: fetcher,
    enabled: options.enabled ?? true,
    staleTime: options.staleTime ?? DEFAULT_STALE_TIME_MS,
    ...(options.gcTime !== undefined ? { gcTime: options.gcTime } : {}),
    placeholderData: keepPreviousData,
  })
}

/** Returns a stable helper to invalidate and refetch any cached query by key. */
export function useRevalidate() {
  const queryClient = useQueryClient()

  return useCallback(
    (queryKey: QueryKey) => revalidateQuery(queryClient, queryKey),
    [queryClient]
  )
}
