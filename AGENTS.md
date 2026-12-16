# AGENTS.md — chips5k.github.io

Instructions for coding agents working in this monorepo.

## Safety rules for coding agents (always apply, even in auto-approve mode)

- Do not run `git commit`, `git push`, or anything altering remote state without
  asking me first — propose the message and wait for approval.
- Do not delete files/dirs outside this working tree or run destructive commands
  (`rm -rf`, `git reset --hard`, force push) without asking first.
- Say so before any step with side effects beyond plain file edits
  (hook rewrites, generated files, lockfile updates).

## Layout & Naming

- Projects live under `repos/<category>/<project-name>/`. Categories: `interviews` (take-homes & interview builds), `kata` (challenges & learning builds), `ai-experiments`, `game-dev` (engines, renderers, canvas games), `tools-and-infra` (utilities & self-hosted ops), `presentations` (talks & workshops). Do not nest deeper than `repos/<category>/<project-name>/`.
- The portfolio site lives at `repos/portfolio/` (flat — its scripts resolve the workspace root from that depth).

## Package Manager & Tool Versions

- `moon` is pinned in `.prototools` (what CI installs); `node`, `pnpm`, `go`, `python` + `uv` (experimental `unstable_*` toolchains) are pinned in `.moon/toolchains.yml` and **installed automatically by moon** — never install them manually. No proto usage required.
- One-time bootstrap: `moon setup` (toolchains) and `brew install gitleaks` (secret scanner; any official gitleaks on PATH works — CI scans regardless).
- Always use `pnpm` (never `npm` or `yarn`).
- Do **not** add per-project `package-lock.json`, `yarn.lock`, `pnpm-lock.yaml`, `packageManager`, or `devEngines` fields.
- Workspace packages and dependency `overrides` (for security fixes) live in root `pnpm-workspace.yaml`.

## Consolidated JS/TS Configs

- **ESLint & Prettier:** Configured once at root (`eslint.config.mjs`, `.prettierrc`, `.prettierignore`). Never add per-project `.eslintrc*`, `eslint.config.*`, or `.prettierrc*` files.
- **TypeScript:** Extend `../../../tsconfig.base.json` in TS projects. Do **not** convert plain-JS projects to TypeScript unless explicitly asked.
- **Web bundler:** Use **Vite** (with `base: './'` so `/demos/<slug>/` relative paths work). Do not add `webpack` or `react-scripts`.
- **Untouched legacy:** `repos/interviews/spreadsheet-parser/` is excluded from root ESLint and Prettier; leave it untouched unless explicitly asked.

## Moon, Go, and Portfolio Catalog

- Register projects with tasks in `repos/<category>/<project-name>/moon.yml` (discovered via the per-category globs in `.moon/workspace.yml`). Set an accurate `language:` — inherited tasks and toolchains key off it.
- The **root project** (repo-root `moon.yml`, id `root`) owns repo-wide prettier (`moon run root:format`). Do not add per-project prettier tasks; gofmt is inherited from `.moon/tasks/gofmt.yml`.
- Git hooks are **moon-managed** (`vcs.hooks` in `.moon/workspace.yml`, synced to `.moon/hooks/`). Never add lefthook/husky or edit `.moon/hooks/*` by hand — regenerate with `moon sync hooks`.
- Register Go modules in root `go.work`.
- To list a project in the portfolio, add `repos/<category>/<project-name>/showcase.json` with an accurate `repoPath` (`"repos/<category>/<project-name>"`) and re-run `node repos/portfolio/scripts/generate-catalog.mjs` (or `moon run portfolio:build`).
- If `showcase.json` sets `demoUrl`, ensure the project builds to `dist/`, `build/`, `react-client/build/`, or `index.html` for `repos/portfolio/scripts/assemble-pages.mjs`, and add its build task to the `deps` of `assemble` in `repos/portfolio/moon.yml` (static `index.html` demos don't need one).
- Read `docs/moon.md` for the full architecture and task/hook conventions (dev = `preset: server`, CI-excluded tasks use `runInCI: false`, etc.).

## Verification

Before finishing changes, run the relevant checks from `chips5k.github.io/`:

- `moon run :format-check` (or `moon run root:format` to fix)
- `moon run root:lint`
- `moon ci` (or `moon run <project>:build` / `typecheck` / `test` for touched projects)
- `pnpm audit --audit-level=high` if dependencies changed
- Conventional commits — scope by subrepo name (e.g. `observability-stack`) or category
  (`repos`, `portfolio`, `ci`, `deps`, `security`, `docs`, `root`); scopes are free-form.
