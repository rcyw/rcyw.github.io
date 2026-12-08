# Homepage agent instructions

Read the [README](README.md) for local setup and publishing. Check the repository, branch, and existing changes before editing.

## Architecture and design

- The root homepage is a static React 19 + Vite **Platinum 9** desktop powered on demand by **unkernel** (Linux 7.x Wasm + Alpine Linux). Keep [index.html](index.html) SEO metadata and `<noscript>` fallback aligned with Wayne’s intro and independent project links (`Wayne’s Desk` at `/desk/`, `cofy-x`, `@rcyw`).
- Keep desktop chrome in English, shared app primitives in [src/styles/apps.css](src/styles/apps.css), and app-specific styles colocated beside each app in [src/apps/](src/apps/). Optional bilingual notes live in [src/fs/seedFiles.ts](src/fs/seedFiles.ts). [App shell](src/App.tsx) · [Platinum UI](src/platinum/)
- Follow authentic Mac OS 9 Platinum hierarchy: prefer inset list wells, etched `<fieldset>` group boxes, concise copy, and compact toolbar controls over heavy modern web cards. Preserve the custom `wayne-cat` and `cofy-x` pixel icons in [src/platinum/controls.tsx](src/platinum/controls.tsx), keep [public/favicon.svg](public/favicon.svg) synced with `wayne-cat`, and keep the top-left menu bar system icon as the `platinum` diamond (matching `/desk/`).
- In SimpleText ([src/apps/NotesApp.tsx](src/apps/NotesApp.tsx)), open `.md` files in the zero-dependency React Markdown preview ([src/apps/MarkdownView.tsx](src/apps/MarkdownView.tsx), no `dangerouslySetInnerHTML`) by default with an `Edit` / `Preview` toggle; keep `.txt` and dotfiles in plain-text edit mode.

## Kernel, filesystem, and static hosting

- Keep `TerminalApp` and `unkernel` lazily loaded, and preserve `optimizeDeps.exclude: ['unkernel']` in [vite.config.ts](vite.config.ts) so `unkernel.wasm` resolves cleanly.
- Never commit binary Linux images. `public/distros/` is gitignored and populated with SHA-256 verification by [scripts/fetch-alpine.mjs](scripts/fetch-alpine.mjs) (`pnpm prepare:alpine`). Keep [THIRD-PARTY.md](THIRD-PARTY.md) updated when upstream versions or licenses change.
- Load `alpine.erofs` via a single `fetch()` into a read-only in-memory `BlockDevice` in [src/kernel/kernelManager.ts](src/kernel/kernelManager.ts) instead of a streaming Range URL, preventing EROFS decompression errors from preview servers or GitHub Pages edge-node ETag drift.
- Keep `/home/wayne` ([src/fs/homeFs.ts](src/fs/homeFs.ts)) and host commands ([src/kernel/hostCommands.ts](src/kernel/hostCommands.ts)) consistent across Alpine Linux and [src/kernel/liteShell.ts](src/kernel/liteShell.ts). Preserve offline-first operation (`?wisp=` optional), Lite Shell fallback for non-JSPI browsers and default mobile, and Factory Reset.

## Verification and release

- Run `pnpm check` and `pnpm build` before committing. For visible or interactive changes, run `pnpm test:e2e --project=chromium --project=touch` against the built preview and inspect desktop and mobile screenshots locally without committing them. [Playwright config](playwright.config.ts)
- Pushing to `main` triggers a GitHub Pages release. Confirm release authorization before pushing or merging. [Pages workflow](.github/workflows/pages.yml)
