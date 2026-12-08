# Wayne’s homepage

The personal homepage at [rcyw.github.io](https://rcyw.github.io/) — a classic Mac OS 9 Platinum desktop (adapted from `cofy-x/x-base`) powered by a real Linux 7.x WebAssembly kernel (`unkernel` + Alpine Linux 3.24), running 100% statically on GitHub Pages.

- **Wayne’s Desk**: independently maintained at [rcyw.github.io/desk/](https://rcyw.github.io/desk/)
- **cofy-x**: [github.com/cofy-x](https://github.com/cofy-x)
- **Third-party licenses**: see [THIRD-PARTY.md](THIRD-PARTY.md)

## Local development

Use the Node.js and pnpm versions pinned by this repository.

```sh
pnpm install --frozen-lockfile
pnpm prepare:alpine
pnpm dev
```

`pnpm prepare:alpine` downloads and SHA-256 verifies the pinned `alpine.erofs` image into the gitignored `public/distros/` directory. `pnpm build` runs it automatically before bundling.

## Verification

```sh
pnpm check
pnpm build
pnpm test:e2e --project=chromium --project=touch
```

## Publication

Pull requests run checks and Chromium browser tests. A push to `main` builds, tests, and publishes this homepage through GitHub Actions. [Homepage workflow](.github/workflows/pages.yml)
