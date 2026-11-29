# Landing page agent instructions

Read the [README](README.md) for local setup and publishing. Check the repository, branch, and existing changes before editing.

- Maintain Wayne’s introduction and project index in [index.html](index.html), with styles in [src/home.css](src/home.css). Project entries link to their independently maintained sites. Desk is published at `/desk/`.
- Before committing, run `pnpm check` and `pnpm build`. For visible or interactive changes, verify the affected views in a browser and retain representative screenshots locally. Run `pnpm test:e2e` against the built preview for browser regressions. [Playwright config](playwright.config.ts)
- A push to `main` triggers a GitHub Pages release. Confirm the task’s release authorization before pushing or merging. [Pages workflow](.github/workflows/pages.yml)
