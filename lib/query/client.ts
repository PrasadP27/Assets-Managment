import { QueryClient, type QueryKey } from "@tanstack/react-query"

export const DEFAULT_STALE_TIME_MS = 60_000
export const DEFAULT_GC_TIME_MS = 5 * 60_000

/** Creates a QueryClient configured with shared caching defaults for client fetches. */
export function makeQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: DEFAULT_STALE_TIME_MS,
        gcTime: DEFAULT_GC_TIME_MS,
        refetchOnWindowFocus: false,
        retry: 1,
      },
    },
  })
}

let browserQueryClient: QueryClient | undefined

/** Returns a fresh QueryClient on the server and a shared singleton in the browser. */
export function getQueryClient(): QueryClient {
  if (typeof window === "undefined") return makeQueryClient()
  if (!browserQueryClient) {
    browserQueryClient = makeQueryClient()
  }
  return browserQueryClient
}

/** Clears every cached query entry (FDs, SIPs, Shares, etc.) from the browser cache. */
export function clearQueryCache(): void {
  browserQueryClient?.clear()
}

/** Marks a cached query stale and refetches active observers for the given key. */
export function revalidateQuery(
  queryClient: QueryClient,
  queryKey: QueryKey
): Promise<void> {
  return queryClient.invalidateQueries({ queryKey })
}
