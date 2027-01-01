import { useSyncExternalStore } from "react";

const MOBILE_BREAKPOINT = 768;
const MOBILE_QUERY = `(max-width: ${MOBILE_BREAKPOINT - 1}px)`;

/** Subscribes to mobile breakpoint media-query changes. */
function subscribe(callback: () => void) {
  const mql = window.matchMedia(MOBILE_QUERY);
  mql.addEventListener("change", callback);
  return () => mql.removeEventListener("change", callback);
}

/** Reads whether the current viewport is narrower than `768px`. */
function getSnapshot() {
  return window.innerWidth < MOBILE_BREAKPOINT;
}

/** Server snapshot defaulting to desktop layout during SSR. */
function getServerSnapshot() {
  return false;
}

/** Returns whether the viewport width is below the mobile breakpoint (`768px`). */
export function useIsMobile() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
