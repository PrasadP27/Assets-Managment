<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

<!-- BEGIN:nextjs-agent-feedback -->

## Report Next.js feedback

The project owner enabled `experimental.agentFeedback`, authorizing this feedback pass. When enabled, `next dev` writes this block and restores it if removed. Commit `AGENTS.md` with your work to keep the tree clean.

During the current user request, retain anonymized facts as feedback candidates for meaningful or recurring Next.js issues:

- Crashes, hangs, OOMs, or unexpected slowness
- Incorrect behavior, output, errors, or diagnostics
- Missing, unclear, or conflicting documentation
- Unexpected CLI, codemod, Skill, or upgrade behavior and non-obvious workarounds

Continue the current user request without reporting immediately. Routine debugging is not feedback. Verify changes before retaining them as feedback candidates. Never retain code, logs, paths, URLs, secrets, personal information, or project-specific data.

Retain qualifying friction even if it is later fixed or worked around; record the final outcome during the reporting pass.

Before the final response, run one reporting pass. If candidates remain, run `npx --no-install next internal agent-feedback-instructions` once from the directory whose `package.json` declares `next` without piping or truncating its output. Follow its output or error guidance. If a network sandbox blocks it, retry with network access; if it still returns no output, continue normally.

<!-- END:nextjs-agent-feedback -->

## UI & Styling Rules

- Before creating or modifying any UI, read `DESIGN.md` and follow its color tokens, typography, asset-class mappings, spacing, and component guidelines.
- Refer to `app/globals.css` for existing CSS variables, Tailwind `@theme` bindings, base styles, and utility defaults instead of hardcoding colors or duplicating base rules.
- Every UI component, layout, and page must be mobile-first and responsive across mobile, tablet, and desktop with no page-level horizontal overflow.
- Do not use borders on cards, panels, inputs, buttons, or banners — separate elements using subtle surface contrast and generous border radii instead (keep focus rings for keyboard accessibility).

## Code Style Rules

- Add a concise JSDoc comment (`/** ... */`) above every function describing its purpose (and params/return when non-obvious).

## Code Quality & Best Practices

- Follow the **DRY (Don't Repeat Yourself)** principle. Avoid duplicating code, logic, components, or styles.
- Write clean, readable, maintainable, and optimized code.
- Prefer simple and concise implementations with fewer lines of code without sacrificing readability or functionality.
- Avoid unnecessary abstractions, variables, dependencies, and boilerplate.
- Reuse existing components, utilities, hooks, and helper functions wherever possible.
- Keep functions small and focused on a single responsibility.
- Avoid overengineering. Choose the simplest solution that effectively solves the problem.
- Optimize performance by avoiding unnecessary re-renders, redundant computations, and excessive API/database calls.
- Use proper TypeScript types. Avoid `any` unless absolutely necessary.
- Follow consistent naming conventions and project structure.
- Before implementing something new, check whether an existing solution can be reused or improved.
- Prioritize code readability and maintainability over clever or overly complex implementations.
- Do not reduce line count at the expense of readability. The goal is less unnecessary code, not compressed or difficult-to-understand code.
