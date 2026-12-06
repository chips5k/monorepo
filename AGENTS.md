# AGENTS.md — chips5k.github.io

Instructions for coding agents working in this monorepo.

## Layout & Naming

- All projects and exercises live flat under `repos/<project-name>/`. Do not introduce nested category directories.
- The portfolio site lives at `repos/portfolio/`.

## Package Manager & Tool Versions

- Tool versions are pinned in `.prototools` (`node`, `pnpm`, `go`, `python`, `uv`, `moon`).
- Always use `pnpm` (never `npm` or `yarn`).
- Do **not** add per-project `package-lock.json`, `yarn.lock`, `pnpm-lock.yaml`, `packageManager`, or `devEngines` fields.
- Workspace packages and dependency `overrides` (for security fixes) live in root `pnpm-workspace.yaml`.

## Consolidated JS/TS Configs

- **ESLint & Prettier:** Configured once at root (`eslint.config.mjs`, `.prettierrc`, `.prettierignore`). Never add per-project `.eslintrc*`, `eslint.config.*`, or `.prettierrc*` files.
- **TypeScript:** Extend `../../tsconfig.base.json` in TS projects. Do **not** convert plain-JS projects to TypeScript unless explicitly asked.
- **Web bundler:** Use **Vite** (with `base: './'` so `/demos/<slug>/` relative paths work). Do not add `webpack` or `react-scripts`.
- **Untouched legacy:** `repos/spreadsheet-parser/` is excluded from root ESLint and Prettier; leave it untouched unless explicitly asked.

## Moon, Go, and Portfolio Catalog

- Register projects with tasks in `repos/<project-name>/moon.yml` (discovered via `repos/*` in `.moon/workspace.yml`).
- Register Go modules in root `go.work`.
- To list a project in the portfolio, add `repos/<project-name>/showcase.json` with an accurate `repoPath` (`"repos/<project-name>"`) and re-run `node scripts/generate-catalog.mjs` (or `moon run portfolio:build`).
- If `showcase.json` sets `demoUrl`, ensure the project builds to `dist/`, `build/`, `react-client/build/`, or `index.html` for `scripts/assemble-pages.mjs`.

## Verification

Before finishing changes, run the relevant checks from `chips5k.github.io/`:

- `pnpm run lint`
- `pnpm run format:check` (or `pnpm run format` to fix)
- `moon run <project>:build` / `typecheck` / `test` for touched projects
- `pnpm audit --audit-level=high` if dependencies changed
- Conventional commits (`commitlint.config.mjs` scopes: `portfolio`, `repos`, `ci`, `deps`, `security`, `docs`, `root`)
