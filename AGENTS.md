<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Local environment notes (rfq-costing)
- Local DNS refuses `*.neon.tech`, so DB-backed Vitest tests run only in GitHub Actions
  (`gh run list`). Locally, run the pure unit tests + `typecheck` + `lint` + `build`.
- Scripts importing `@react-pdf/renderer` fail under `tsx` (ESM exports). Run them via Vitest.
- `next build` type-checks test files too, so fix test import paths before building.
- `react-hooks/purity` lint blocks `Date.now()`/`performance.now()` in page/component
  bodies (server ones too). Put them in a plain async helper the page calls.
