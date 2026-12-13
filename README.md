# chips5k.github.io

Monorepo for portfolio projects, web demos, Go tools, systems labs, and exercises. Orchestrated with Moon, pnpm, and Go workspaces.

## Repository Layout

```text
.
├── .moon/              # Moon workspace config, toolchain pins, inherited tasks, git hooks
├── .github/workflows/  # CI, Pages deploy, security, releases
├── repos/              # All projects under category dirs: repos/<category>/<name>
│   ├── portfolio/      # The portfolio site, flat (see repos/portfolio/README.md)
│   └── ...
├── docs/moon.md        # How this monorepo works with moon
├── go.work             # Multi-module Go workspace
├── moon.yml            # Root moon project (repo-wide prettier, lint, audit, govulncheck)
├── package.json        # Root pnpm scripts (thin wrappers over moon tasks)
├── pnpm-workspace.yaml # JS/TS workspace packages + dependency overrides
└── .prototools         # Pins moon (CI installs from this)
```

## Quick Start

1. **Secret scanner** (the pre-commit hook needs it locally; CI runs its own):
   ```bash
   brew install gitleaks
   # or grab a release: https://github.com/gitleaks/gitleaks/releases
   ```
2. **Run anything.** Moon installs the pinned node, pnpm, go, python, and uv versions, plus project dependencies, on first use. A fresh checkout just works:
   ```bash
   moon run portfolio:dev
   moon run imposterlab:dev
   ```

`moon setup` pre-installs every toolchain if you would rather not wait on the first run. Git hooks install themselves; `moon sync hooks` regenerates them.

## Using Moon

Moon discovers every project folder `repos/<category>/<name>` with a `moon.yml`, plus the repo root (project id `root`). Tasks are defined per project. Formatting runs once from the root (`moon run root:format`) so root configs apply everywhere; Go projects inherit gofmt from `.moon/tasks/gofmt.yml`.

| Command                                    | What it does                                    |
| ------------------------------------------ | ----------------------------------------------- |
| `moon run <project>:<task>`                | Run one task (e.g. `moon run go-hdr:test`)      |
| `moon run :build` / `:test` / `:typecheck` | Same task across every project defining it      |
| `moon run :format-check`                   | Prettier + gofmt; what the pre-commit hook runs |
| `moon run root:lint`                       | ESLint for the whole repo (single root config)  |
| `moon ci`                                  | Affected checks and builds vs `main`            |
| `moon project <name>`                      | Inspect a project's tasks                       |
| `moon query projects`                      | List all projects                               |

Root `package.json` shortcuts (`pnpm build`, `pnpm test`, `pnpm lint`, `pnpm typecheck`, `pnpm format`, `pnpm format:check`) are thin wrappers over the moon tasks.

### Adding a New Project

1. Create `repos/<category>/<project-name>/` (categories: `interviews`, `kata`, `ai-experiments`, `game-dev`, `tools-and-infra`, `presentations`; add new ones to the globs in `.moon/workspace.yml`).
2. Add a `moon.yml` with a `language:` so moon runs its `build` / `test` / `typecheck` in `moon ci`.
3. JS/TS: add a `package.json` (no lockfile, no `packageManager` field). Root eslint, prettier, and tsconfig govern the whole repo, so skip per-project configs. Use Vite with `base: './'` for web frontends.
4. Go: add the module to `go.work`.
5. Want it on the portfolio site? Add a `showcase.json`, see [repos/portfolio/README.md](repos/portfolio/README.md).

## CI & Hooks

- **pre-commit** runs `moon run :format-check` and `gitleaks protect --staged`.
- **commit-msg** enforces conventional commits. Scopes: `portfolio`, `repos`, `ci`, `deps`, `security`, `docs`, `root`.
- **ci.yml** validates PR titles and runs `moon ci` on pushes and PRs to `main`.
- **pages.yml** deploys the portfolio site (plus demos) to GitHub Pages on every push to `main`, then dispatches the bare-domain rebuild (chips5k.github.io) when `USER_SITE_DISPATCH_TOKEN` is set.
- **security.yml** (weekly, plus on `main` and PRs) runs gitleaks, trivy (CRITICAL/HIGH), and the moon tasks `root:audit` and `root:govulncheck`.
- **release-go-hdr.yml** builds the Windows `go-hdr` binary on `go-hdr-v*` tags.

More on hooks and moon internals: [docs/moon.md](docs/moon.md).
