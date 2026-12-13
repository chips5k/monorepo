# chips5k.github.io

Polyglot monorepo for portfolio projects, web demos, Go tools, systems labs, and exercises—orchestrated with **Moon**, **pnpm**, and **Go workspaces**.

---

## Repository Layout

```text
.
├── .moon/                  # Moon workspace config, toolchain pins, inherited tasks, git hooks
├── .github/workflows/      # CI, GitHub Pages deploy, security, and release workflows
├── repos/                  # All projects and exercises (flat under repos/*)
│   ├── portfolio/          # React + Vite portfolio site, catalog/pages scripts (formerly showcase)
│   ├── canvas-engine-2d/   # Individual projects & demos
│   ├── ...
│   └── transfer-web/
├── docs/moon.md            # How this monorepo works with moon (read me!)
├── go.work                 # Multi-module Go workspace
├── moon.yml                # Root-level moon project (repo-wide prettier tasks)
├── package.json            # Root pnpm scripts
├── pnpm-workspace.yaml     # JS/TS workspace packages
└── .prototools             # Pins moon (installed by CI's setup-toolchain)
```

---

## Quick Start

1. **Install toolchains** (optional — moon downloads node, pnpm, go, python, uv automatically; this just pre-installs them):
   ```bash
   moon setup
   ```
2. **Secret scanner** (used by the pre-commit hook; CI enforces via gitleaks-action):
   ```bash
   brew install gitleaks
   # (or download from https://github.com/gitleaks/gitleaks/releases)
   ```
3. **Run the portfolio site locally** (regenerates `catalog.json` + starts Vite; moon auto-installs JS dependencies on the first run):
   ```bash
   moon run portfolio:dev
   ```

Git hooks are installed automatically by moon (`moon sync hooks` regenerates them; git's `core.hooksPath` points at `.moon/hooks/`).

---

## Using Moon

Moon discovers every folder under `repos/*` that has a `moon.yml` (see `.moon/workspace.yml`), plus the repo root itself (`moon.yml`, project id `root`). Tasks are explicitly defined in each project's `moon.yml` (`inferTasksFromScripts: false` in `.moon/toolchains.yml`). Formatting runs **once from the root project** (`moon run root:format`) so root configs and ignore files apply repo-wide; Go projects additionally inherit a `gofmt` task from `.moon/tasks/gofmt.yml`.

### Common Commands

| Command                     | What it does                                                                           |
| --------------------------- | -------------------------------------------------------------------------------------- |
| `moon run portfolio:dev`    | Regenerates catalog and starts the portfolio Vite dev server                           |
| `moon run portfolio:build`  | Regenerates catalog and builds `repos/portfolio/dist`                                  |
| `moon run <project>:<task>` | Run a task on one project (e.g. `moon run go-hdr:test`, `moon run tax-calculator:dev`) |
| `moon run :build`           | Run `build` across **all** projects that define a `build` task                         |
| `moon run :test`            | Run `test` across all projects that define `test`                                      |
| `moon run :typecheck`       | Run `typecheck` across all projects that define `typecheck`                            |
| `moon run :format-check`    | Prettier (root) + gofmt (Go projects) — what the pre-commit hook runs                  |
| `moon run root:lint`        | ESLint across the whole repo (single root config)                                      |
| `moon ci`                   | Run affected checks/builds based on git diff against `main`                            |
| `moon project <name>`       | Inspect a project's configured tasks, dependencies, and paths                          |
| `moon query projects`       | List all projects Moon sees in the workspace                                           |

Root `package.json` also exposes shortcuts (`pnpm build`, `pnpm test`, `pnpm lint`, `pnpm typecheck`, `pnpm format`, `pnpm format:check`) — thin wrappers over the moon tasks, so the moon commands above are the source of truth.

### Adding a New Project

1. **Create** `repos/<project-name>/` (flat under `repos/`).
2. **Add `moon.yml`** if you want Moon to run `build` / `test` / `lint` / `typecheck` in `moon ci` (`repos/*` in `.moon/workspace.yml` discovers it automatically).
3. **If JS/TS:**
   - Add `package.json` without a `packageManager` field or separate `package-lock.json` / `pnpm-lock.yaml` (`repos/*` in `pnpm-workspace.yaml` registers it; add nested globs only if it has sub-packages).
   - Do **not** add per-project `.eslintrc*`, `.prettierrc*`, or `tsconfig.base.json`—root `eslint.config.mjs` and `.prettierrc` govern the whole repo.
   - Keep plain JS projects as JS. For TypeScript projects, add `tsconfig.json` extending `../../tsconfig.base.json`.
   - Use **Vite** for web frontends (`base: './'` so `/demos/<slug>/` relative paths work).
4. **If Go:** Add `./repos/<project-name>` to `go.work`.
5. **Portfolio listing:** Add `showcase.json` (see below) if it should appear on the portfolio site.

---

## Portfolio & Showcase Catalog

The portfolio app lives at `repos/portfolio/` and reads its project list from `repos/portfolio/src/generated/catalog.json`.

### How `catalog.json` is generated

`repos/portfolio/scripts/generate-catalog.mjs` recursively walks the repo for any file named `showcase.json`, sorts featured items first, and writes `repos/portfolio/src/generated/catalog.json`. It runs automatically on `moon run portfolio:dev` and `moon run portfolio:build`, or manually via:

```bash
node repos/portfolio/scripts/generate-catalog.mjs
```

### Adding a Project to the Portfolio

Add a `showcase.json` in `repos/<project-name>/showcase.json`:

```json
{
  "id": "my-project",
  "title": "My Project",
  "summary": "Short one-line description.",
  "category": "web-apps",
  "stack": ["TypeScript", "React"],
  "demoUrl": "/demos/my-project/",
  "featured": false,
  "repoPath": "repos/my-project"
}
```

- `repoPath` must match the folder path relative to the repo root (e.g. `repos/my-project`).
- `demoUrl` is optional; if set, `repos/portfolio/scripts/assemble-pages.mjs` looks for `dist/`, `build/`, `react-client/build/`, or `index.html` inside `repoPath` and copies it into `_site/demos/<slug>/` during GitHub Pages builds.

---

## Automations & CI/CD

### Local Git Hooks (moon-managed)

Hooks are configured in `.moon/workspace.yml` (`vcs.hooks`) and synced into `.moon/hooks/` by moon; see `docs/moon.md` for details.

- **`commit-msg`:** Enforces conventional commits via `commitlint` (`commitlint.config.mjs`). Allowed scopes: `portfolio`, `repos`, `ci`, `deps`, `security`, `docs`, `root`.
- **`pre-commit`:**
  - Runs `moon run :format-check` (prettier at the root + gofmt per Go project).
  - Runs `gitleaks protect --staged` (fails the commit if `gitleaks` isn't installed).

### GitHub Actions (`.github/workflows/`)

- **`ci.yml`:** Validates PR titles (semantic commits) and runs `moon ci` for affected checks and builds on pushes/PRs to `main`.
- **`pages.yml`:** On push to `main`, runs `moon run portfolio:assemble` (builds the portfolio and assembles `_site/` with live demos) and deploys to GitHub Pages.
- **`security.yml`:** Weekly and on `main`/PRs—runs `gitleaks`, `trivy` (CRITICAL/HIGH), and the moon tasks `root:audit` (pnpm audit) and `root:govulncheck` (per-module Go scan).
- **`release-go-hdr.yml`:** Triggered on `go-hdr-v*` tags (or manual dispatch) to build the Windows `go-hdr` binary via `moon run go-hdr:build-windows` and create a GitHub Release.
