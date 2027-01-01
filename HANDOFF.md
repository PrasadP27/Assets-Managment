# Handoff

## Status
Auth UI polish and motion complete across `/login`, `/register`, and `/forgot-password`. `tsc --noEmit` and `eslint features/auth/components` passed (exit 0).

## Modified Files
- `features/auth/components/auth-stage.tsx` (new: `AUTH_EASE`, `AuthStage` route transition + `MotionConfig reducedMotion="user"`)
- `features/auth/components/auth-shell.tsx` (locked desktop viewport height `lg:h-dvh lg:overflow-hidden`, `min-h-0` right card with background `DotGrid`, `overflow-y-auto` fallback on left column, delegates right panel to `AuthOverviewPanel`)
- `features/auth/components/dot-grid.tsx` (new: spring-physics canvas `DotGrid` replacing `MagnetLines` — supports all requested props, theme-aware `--border`/`--foreground` defaults, click shockwave, intro reveal, HiDPI, `prefers-reduced-motion`)
- `features/auth/components/portfolio-preview.tsx` (`AuthOverviewPanel`: route-synced headline/subtext transition + morphing `AppLogo`-inspired geometric SVG shapes across `/login`, `/register`, and `/forgot-password`, shrinking cleanly inside `100dvh`)
- `features/auth/components/auth-form-parts.tsx` (optional `description` on `AuthHeader`, added `AuthSubmitButton`, fixed `PasswordRules` orphan item + 5-segment strength bar; kept `toastFirstError` API unchanged)
- `features/auth/components/password-input.tsx` (unified focus ring, `AnimatePresence` eye icon swap)
- `features/auth/components/login-form.tsx` (removed left-panel subtext, moved Forgot password into `labelRight`, used `AuthSubmitButton`)
- `features/auth/components/register-form.tsx` (removed left-panel subtext, used `AuthSubmitButton`)
- `features/auth/components/forgot-password-form.tsx` (removed initial-form subtext, kept confirmation message without trailing period, fixed light-mode resend/back surfaces, `AnimatePresence` step swap, `tabular-nums` cooldown, directional arrow hover)

## Next 3 Tasks
1. Visually inspect `/login`, `/register`, and `/forgot-password` in light & dark modes at mobile (`360px`), short laptop (`1280×720`), and desktop.
2. Enable Google Sign-In in Firebase Console and implement `loginWithGoogle` in `features/auth/service.ts` + error mappings in `features/auth/errors.ts` (respecting `firebase/firestore.rules` `hasOnlyUserKeys` and `isValidName`).
3. Add a Google button in `login-form.tsx` / `register-form.tsx` once Console OAuth setup is complete.
