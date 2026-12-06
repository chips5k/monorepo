# chips5k.github.io

Polyglot monorepo for portfolio projects, web demos, Go tools, systems labs, and exercises—orchestrated with **Moon**, **pnpm**, and **Go workspaces**.

---

## Repository Layout

```text
.
├── .moon/                  # Moon workspace & toolchain config (proto-pinned)
├── .github/workflows/      # CI, GitHub Pages deploy, security, and release workflows
├── repos/                  # All projects and exercises (flat under repos/*)
│   ├── portfolio/          # React + Vite portfolio site (formerly showcase)
│   ├── 2d-canvas-engine/   # Individual projects & demos
│   ├── ...
│   └── transfer-web/
├── scripts/
│   ├── generate-catalog.mjs  # Scans for showcase.json -> repos/portfolio/src/generated/catalog.json
│   └── assemble-pages.mjs    # Combines portfolio dist + project demos into _site/
├── go.work                 # Multi-module Go workspace
├── package.json            # Root pnpm scripts
├── pnpm-workspace.yaml     # JS/TS workspace packages
├── lefthook.yml            # Local git hooks (commitlint, prettier, gitleaks)
└── .prototools             # Pinned tool versions (node, pnpm, go, python, uv, moon)
```

---

## Quick Start

1. **Install pinned tools** (optional if using [proto](https://moonrepo.dev/proto)):
   ```bash
   proto install
   ```
2. **Install JS dependencies** (also installs `lefthook` git hooks via `prepare`):
   ```bash
   pnpm install
   ```
3. **Run the portfolio site locally** (regenerates `catalog.json` + starts Vite):
   ```bash
   pnpm dev
   # or directly via moon:
   moon run portfolio:dev
   ```

---

## Using Moon

Moon discovers every folder under `repos/*` that has a `moon.yml` (see `.moon/workspace.yml`). Tasks are explicitly defined in each project's `moon.yml` (`inferTasksFromScripts: false` in `.moon/toolchain.yml`).

### Common Commands

| Command                     | What it does                                                                         |
| --------------------------- | ------------------------------------------------------------------------------------ |
| `moon run portfolio:dev`    | Regenerates catalog and starts the portfolio Vite dev server                         |
| `moon run portfolio:build`  | Regenerates catalog and builds `repos/portfolio/dist`                                |
| `moon run <project>:<task>` | Run a task on one project (e.g. `moon run go-hdr:test`, `moon run math-solver:lint`) |
| `moon run :build`           | Run `build` across **all** projects that define a `build` task                       |
| `moon run :test`            | Run `test` across all projects that define `test`                                    |
| `moon run :lint`            | Run `lint` across all projects that define `lint`                                    |
| `moon run :typecheck`       | Run `typecheck` across all projects that define `typecheck`                          |
| `moon ci`                   | Run affected checks/builds based on git diff against `main`                          |
| `moon project <name>`       | Inspect a project's configured tasks, dependencies, and paths                        |
| `moon query projects`       | List all projects Moon sees in the workspace                                         |

Root `package.json` also exposes shortcuts (`pnpm dev`, `pnpm build`, `pnpm test`, `pnpm lint`, `pnpm typecheck`, `pnpm format`, `pnpm format:check`).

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

`scripts/generate-catalog.mjs` recursively walks the repo for any file named `showcase.json`, sorts featured items first, and writes `repos/portfolio/src/generated/catalog.json`. It runs automatically on `moon run portfolio:dev` and `moon run portfolio:build`, or manually via:

```bash
node scripts/generate-catalog.mjs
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
- `demoUrl` is optional; if set, `scripts/assemble-pages.mjs` looks for `dist/`, `build/`, `react-client/build/`, or `index.html` inside `repoPath` and copies it into `_site/demos/<slug>/` during GitHub Pages builds.

---

## Automations & CI/CD

### Local Git Hooks (`lefthook.yml`)

- **`commit-msg`:** Enforces conventional commits via `commitlint` (`commitlint.config.mjs`). Allowed scopes: `portfolio`, `repos`, `ci`, `deps`, `security`, `docs`, `root`.
- **`pre-commit` (parallel):**
  - Runs `gitleaks protect --staged` if `gitleaks` is installed locally.
  - Runs `prettier --check` on staged `.js/.jsx/.ts/.tsx/.mjs/.json/.md/.yml/.yaml/.css` files.

### GitHub Actions (`.github/workflows/`)

- **`ci.yml`:** Validates PR titles (semantic commits) and runs `moon ci` for affected checks and builds on pushes/PRs to `main`.
- **`pages.yml`:** On push to `main`, runs `moon run portfolio:build`, assembles `_site/` via `node scripts/assemble-pages.mjs` (portfolio + live demos), and deploys to GitHub Pages.
- **`security.yml`:** Weekly and on `main`/PRs—runs `gitleaks`, `trivy` (CRITICAL/HIGH), `pnpm audit`, and `govulncheck ./...`.
- **`release-go-hdr.yml`:** Triggered on `go-hdr-v*` tags (or manual dispatch) to build the Windows `go-hdr` binary and create a GitHub Release.
