/** Extracts a Firebase string error code from an unknown thrown value. */
export function getErrorCode(error: unknown): string | null {
  if (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    typeof error.code === "string"
  ) {
    return error.code;
  }
  return null;
}

const COMMON_ERRORS: Record<string, string> = {
  "auth/too-many-requests": "Too many attempts. Wait a moment and try again",
  "auth/network-request-failed":
    "Network error. Check your connection and try again",
};

const CONTEXT_FALLBACKS = {
  login: "Invalid email or password",
  register: "Could not create account. Please try again",
  reset: "Could not send reset link. Please try again",
} as const;

/** Maps unknown auth errors to safe, generic user-facing messages per flow context. */
export function mapAuthError(
  error: unknown,
  context: keyof typeof CONTEXT_FALLBACKS,
): string {
  const code = getErrorCode(error);
  if (code && COMMON_ERRORS[code]) {
    return COMMON_ERRORS[code];
  }
  return CONTEXT_FALLBACKS[context];
}
