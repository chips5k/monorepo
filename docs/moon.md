# How This Monorepo Uses Moon

A practical map of the moon setup in this repo — what each config does, how
tasks/hooks/toolchains flow, and the conventions to follow when adding things.
Moon docs: <https://moonrepo.dev/docs> (this repo targets **moon v2**).

---

## TL;DR — how to work here

```bash
moon setup                     # optional: pre-install node/pnpm/go toolchains (into ~/.proto)
brew install gitleaks          # one-time: secret scanner for the pre-commit hook
moon run <project>:dev         # start any project's dev server / app
moon run :format               # format the whole repo (prettier + gofmt)
moon ci                        # everything CI checks, locally
```

Requirements on a fresh machine: `git`, `moon` (brew/installer), and an
official `gitleaks` (brew or a release download) for the pre-commit secret
scan. **Node, pnpm, Go, Python and uv are installed by moon** — you never
install them yourself, and nothing requires the `proto` CLI. Dependencies are
the same: the first `moon run` in a fresh checkout runs `pnpm install` (JS,
root workspace, single lockfile) and `uv sync` (Python, project `.venv`)
automatically, so there is no manual install step.

---

## Workspace structure

| File                               | Purpose                                                                                                 |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `.moon/workspace.yml`              | Registers projects and configures git hooks.                                                            |
| `.moon/toolchains.yml`             | Pins + auto-installs tool versions (node `~26`, pnpm `~12.26`, go `~1.27`, python `~3.12`, uv `~0.12`). |
| `.moon/tasks/gofmt.yml`            | Tasks inherited by every `language: go` project.                                                        |
| `moon.yml` (repo root)             | The **root project** — repo-wide tasks live here.                                                       |
| `repos/<category>/<name>/moon.yml` | Per-project registration: language, layer, stack, tasks.                                                |
| `.prototools`                      | Pins `moon` — the version CI installs via moonrepo/setup-toolchain.                                     |

### Project discovery

```yaml
projects:
  globs:
    # Explicit per-category globs (a bare repos/** would warn on every
    # ignored dir; repos/*/* would junk-register e.g. repos/portfolio/src)
    - 'repos/portfolio'
    - 'repos/interviews/*'
    - 'repos/kata/*'
    - 'repos/ai-experiments/*'
    - 'repos/game-dev/*'
    - 'repos/tools-and-infra/*'
    - 'repos/presentations/*'
  sources:
    root: '.' # the repo root itself, named "root"
```

- A folder matched by a category glob becomes a **project** when it has a `moon.yml`
  with (at minimum) a `language:`. Without one it's still discovered, but it
  gets no tasks and no inherited tooling — always add the file.
- The **root project** (`sources.root`) exists so repo-wide concerns (root
  configs, README) have a home with tasks. It disables inherited
  tasks (`workspace.inheritedTasks.include: []`) so nothing greedy applies.

### `language:` matters

`language:` in a project's `moon.yml` decides which inherited task files and
toolchains apply (e.g. `inheritedBy: language: go` in
`.moon/tasks/gofmt.yml`). A wrong `language:` silently opts a project out of
formatting/tooling — keep it accurate: `javascript`, `typescript`, `go`,
`python`, `cplusplus`, or `unknown` for docs/infra.

---

## Tasks

### Formatting (prettier for most, gofmt for Go, ruff for Python)

- **Prettier runs once, from the repo root** (`moon run root:format[-check]`),
  using the root `.prettierrc` + `.prettierignore`. This is deliberate:
  running prettier per-project breaks ignore paths (they're root-relative) and
  misses root-level files entirely. Prettier never touches `.go`/`.py` code.
- **gofmt is inherited per Go project** (`.moon/tasks/gofmt.yml`): `format`
  writes, `format-check` fails the build if any file is listed (plain
  `gofmt -l` always exits 0 — the task wraps it with a `test -z`).
- **ruff is inherited per Python project** (`.moon/tasks/python.yml`), run
  through `uvx` so no project-level dependency changes are needed
  (`uvx ruff format [--check] .`).
- Exceptions:
  - `repos/interviews/spreadsheet-parser/` is excluded from prettier/eslint via
    `.prettierignore` (legacy, left untouched).

### Task conventions

| Task                      | Meaning                                                                                                  |
| ------------------------- | -------------------------------------------------------------------------------------------------------- |
| `dev`                     | Starts the app/dev server. Always `preset: server` (long-running, Ctrl-C to stop, skipped by `moon ci`). |
| `build`                   | Produces artifacts; declare `outputs:` so moon can cache them.                                           |
| `test`                    | Test suite.                                                                                              |
| `typecheck`               | `tsc --noEmit` for TS projects.                                                                          |
| `format` / `format-check` | Formatting (write / verify).                                                                             |

`options.runInCI: false` marks tasks that must only run locally (system
dependencies, WIP tests). Everything else runs in `moon ci`.

### Projects without a `dev` task (on purpose)

- `linux-containers` — markdown labs, nothing to run.
- `game-host-automations` — AWS SAM lambdas; `moon run game-host-automations:check`
  syntax-validates the handlers, but actually running needs AWS creds + SAM local
  (deploy with `deploy.sh`).
- `gophercises` extras — `dev` runs the CYOA story server (`:3000`); the other
  exercises are argument-taking CLIs/servers:
  `go run ./quiz -filename quiz/problems.csv`,
  `go run ./link -path link/ex1.html`,
  `go run ./urlshort -json urlshort/links.json` (serves `:8080`).

### Dev commands that need extra local setup

- `imposterlab:dev` — Electron; opens app windows.
- `godot-npc-agent:dev` — needs the `godot` binary on PATH (opens the editor window).
- `go-chip8-emulator:dev` — needs a chip8 ROM placed at `ROMS/TANK` (not committed).
- `go-hdr:dev` — Windows HDR utility (Fyne GUI, cgo system deps); build/test are CI-excluded.
- `opengl-renderer:build/dev` — needs system GLFW/GLM dev packages (see its README).
- `local-rag-service:dev`, `observability-stack:dev` — need Docker.

---

## Git hooks (moon-managed — no lefthook)

`.moon/workspace.yml` defines them; moon syncs them into `.moon/hooks/` and
points git's `core.hooksPath` there. Regenerate anytime with
`moon sync hooks`.

- **pre-commit**
  1. `moon run :format-check` — prettier (root project) + gofmt (go projects).
  2. `gitleaks protect --staged --redact --verbose` — secret scanning, with a
     clear error if `gitleaks` isn't installed.
- **commit-msg** — `pnpm exec commitlint --edit "$ARG1"`. Moon passes hook
  args as `$ARG<n>` environment variables (using `$1` silently breaks).

Notes:

- These commands run from the repo root and must exist on PATH.
- CI independently enforces secrets (gitleaks-action), dependency audits
  (trivy + pnpm audit), and Go vulns (govulncheck) — see
  `.github/workflows/security.yml`.

### Why lefthook was removed

It duplicated moon's hook feature, and its `pnpm install`-triggered install
overwrote moon's hook files in `.moon/hooks/`, leaving the moon-configured
hooks dead. One hook manager, configured in one place, synced by moon.

---

## Toolchains & external tools

`.moon/toolchains.yml` pins node/pnpm/go. Moon downloads and installs them
(into `~/.proto`, with shims on PATH) the first time a task needs them — no
manual installs, no proto CLI required.

### gitleaks (the one tool outside moon)

gitleaks (secret scanning) has no official moon/proto toolchain, and wiring it
through a third-party plugin just to avoid one `brew install` isn't worth the
supply-chain surface. Instead:

- **Local:** install it yourself — `brew install gitleaks` (or a release from
  <https://github.com/gitleaks/gitleaks/releases>). The pre-commit hook
  hard-fails with this instruction if it's missing.
- **CI:** enforced independently by the official
  [gitleaks-action](https://github.com/gitleaks/gitleaks-action) in
  `.github/workflows/security.yml`, so the local hook is defense-in-depth.

`.prototools` therefore pins only `moon` — nothing in the local workflow
requires the proto CLI.

Go modules are registered in `go.work`; JS packages in `pnpm-workspace.yaml`.
Moon keeps both in sync (`go.work sync`, workspace dependency installs).

---

## CI (`.github/workflows/`)

- **ci.yml** — `moonrepo/setup-toolchain` (installs moon from `.prototools`)
  → `moon setup` (installs node/pnpm/go, so plain `pnpm`/`node`/`go` work in
  later steps) → `pnpm install --frozen-lockfile` → `moon ci` (affected
  checks/builds vs `main`). PR titles must be conventional commits.
- **pages.yml** — runs `moon run portfolio:assemble` (portfolio build +
  `_site/` assembly), deploys Pages, then dispatches the chips5k.github.io
  showcase rebuild (skipped without `USER_SITE_DISPATCH_TOKEN`).
- **security.yml** — gitleaks, trivy, pnpm audit, govulncheck (reads
  `go.work` for the Go version).
- `moon ci` runs every task whose `runInCI` allows it; `preset: server`
  tasks (dev servers) are automatically skipped.

---

## Adding a new project

1. `mkdir repos/<category>/<name>/` and add `moon.yml`:
   ```yaml
   $schema: https://moonrepo.dev/schemas/project.json
   language: typescript # go | javascript | python | cplusplus | unknown
   layer: application # application | library
   stack: frontend # backend | frontend | systems | infrastructure | data | unknown
   tasks:
     dev:
       command: pnpm run dev
       preset: server
   ```
2. JS/TS → add `package.json` (workspace via `pnpm-workspace.yaml`, no lockfiles,
   no per-project eslint/prettier configs; TS projects extend
   `../../../tsconfig.base.json`).
3. Go → add the module to `go.work`.
4. Portfolio listing → add `showcase.json` (`repoPath`, optional `demoUrl`
   with a build task producing `dist/`, `build/`, or `index.html`).
5. `moon query projects` should now list it; `moon run <name>:dev` should start it.

## Known shortcuts (deliberate)

- `shortcut: gophercises (WIP TestFunc) is CI-excluded; remove runInCI:false when fixed`
- `shortcut: go-hdr/opengl-renderer need system GLFW; CI-excluded until a deps step is added to workflows`
