# SRE Incident Playground — spec (v0.1)

Turn observability-stack into a self-contained SRE training ground: spin up a scenario, get
paged, debug a realistic incident with real tooling, restore service, write a postmortem,
and ship durable fixes through GitOps.

## Goals

- Replicate common production failure modes locally — faults are **latent bugs + load**,
  not runtime chaos injection. That's how real incidents actually happen.
- Practice the full loop: kubectl, ArgoCD, PromQL/Grafana, AWS CLI, restoring service,
  blameless postmortem, durable improvements via git.
- Observability gaps as teaching material: CPU-only monitoring, no SLOs, health probes
  instead of user-path probes, unmeasured queues/pools, unstructured logs.
- **Well-handled failure as a first-class theme**: route around failure, degrade partially,
  tell users the truth (honest 503s, fallback content, feature flags, visible order
  status) instead of leaving them guessing. Threads through every scenario's improvement
  phase, and gets its own scenario (04).

## Non-goals (for now)

- Multi-node clusters for 01–04, real cloud spend — one kind node is the whole world
  (cluster-ops scenarios below graduate to multi-node).
- Chaos Mesh / Litmus style runtime injection — skipped on purpose (see Goals).
- CI/CD pipelines for the apps — git push → ArgoCD sync is the deployment story.
- AI coworker before scenarios 1–3 work (sketched below, built later).

## Platform

Built on the existing kind/ stack; nothing thrown away. Kubernetes via kind is the **only**
scenario platform. The docker-compose variant is frozen: kept as a quick-start reference,
no longer extended, never a scenario target.

| Piece         | Choice                                     | Why                                                                                                                 |
| ------------- | ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------- |
| Cluster       | kind (existing)                            | Real k8s, one Docker container.                                                                                     |
| GitOps        | ArgoCD (existing)                          | Git is truth; selfHeal reverts kubectl edits; `/spec/replicas` ignored → emergency scale sticks (existing pattern). |
| Metrics       | Prometheus + Grafana + blackbox (existing) | Baseline dashboards/alerts are deliberately poor — the gaps are the lesson.                                         |
| Load          | k6, in-cluster Deployment                  | Scriptable user journeys; k6 thresholds double as post-fix verification.                                            |
| Cloud emulate | LocalStack (community), in-cluster         | SQS for scenario 03; AWS CLI practice (`--endpoint-url`). S3 later if a scenario needs it.                          |
| Logs          | kubectl logs first                         | The realistic first line. Loki/Alloy is an _improvement exercise_ (scenario 02), not baseline.                      |
| Baseline add  | metrics-server                             | kind doesn't ship it; `kubectl top` and HPA need it.                                                                |

## Scenario anatomy (identical loop every time)

1. **`up`** — moon task: reuse/create the kind cluster, apply the scenario's ArgoCD
   Application, wait for healthy. (First time you bootstrap manually, per kind/README —
   that's practice too.)
2. **`page`** — task ramps k6 to incident level and prints a PagerDuty-style page plus
   customer reports. The clock starts; you know only what the page tells you.
3. **Respond** — diagnose with kubectl / ArgoCD / PromQL / aws cli. Optional AI coworker.
4. **Restore** — service back inside the scenario's SLO.
5. **Postmortem** — from `docs/postmortem-template.md`, blameless, committed to the repo.
6. **Improve** — durable fixes as git changes (code, alerts, SLO dashboards); ArgoCD applies.
7. **`verify`** — k6 re-runs the incident load with thresholds; green = the fix is real.

## Layout

```text
observability-stack/
  kind/                      existing steady-state baseline (kept as reference)
  harness/k6/                shared load profiles + threshold presets
  scenarios/<nn-name>/
    manifests/               self-contained app set for this scenario (its ArgoCD path)
    incident-brief.md        player-facing: what you know at page time (no spoilers)
    solution.md              sealed: root cause, expected diagnosis path, reference postmortem
    coworker.md              (later) AI persona brief
  docs/postmortem-template.md
  plans/                     this spec + per-scenario plans (author-facing, spoilers OK)
```

Two audiences: `plans/` is the author spec and contains spoilers. Everything under
`scenarios/` is player-facing and must not leak the cause.

One scenario live at a time (laptop RAM + an unambiguous incident). Each scenario ships
its own ArgoCD Application using the existing `kind/argocd.yaml` pattern: automated,
prune, selfHeal, exclude its own file, ignore `/spec/replicas`. Scenario manifests are
copies of the baseline that then deliberately diverge — the divergence is the point, so
no kustomize overlay machinery.

## Scenario lineup

| #   | Name                   | Class                 | The hook                                      | Monitoring gap baked in                           |
| --- | ---------------------- | --------------------- | --------------------------------------------- | ------------------------------------------------- |
| 01  | The CPU Looks Fine     | scaling (memory)      | OOMKilled under promo load                    | CPU-only alerts; `/health` probe; no memory data  |
| 02  | Scaling Makes It Worse | scaling (saturation)  | HPA adds replicas, each opens DB conns        | No pool/DB metrics; CPU alert actively misleading |
| 03  | Stuck in PROCESSING    | orchestration (queue) | SQS backlog, poison messages wedge the worker | Queue depth/age invisible; only worker CPU        |
| 04  | Degrade Gracefully     | rollout / dependency  | Optional widget takes the core path down      | ArgoCD + pods all green; no per-journey SLO       |

01–03 are the initial build; 04 lands after and is the well-handled-failure showcase.

## Roadmap: cluster-ops scenarios (after 04)

The flip side of app incidents: operating the cluster itself. Needs a multi-node kind
cluster (control-plane + 2 workers via kind config — still just three Docker containers).
Research verdict (details in [05-cluster-ops-research.md](05-cluster-ops-research.md)):
cordon/drain/taints, PDB-blocked drains, node failure, and graceful shutdown all work
natively on kind. The genuinely hard parts — in-place upgrades, adding nodes post-create,
node-level memory pressure — have workarounds (pre-shaped topologies with cordoned spare
nodes, `docker update` on node containers) and a proper escape hatch (Cluster API's Docker
provider, CAPD, which does real rolling node replacement).

| Draft          | Class             | The hook                                                                                                                                                                                 |
| -------------- | ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Drain Day      | node lifecycle    | Patch day: `kubectl drain` hangs — single-replica apps and a missing/incorrect PodDisruptionBudget block eviction. The existing "one replica of everything" baseline becomes the lesson. |
| Noisy Neighbor | taints/scheduling | A memory-hog pod lands on the wrong node and starves its neighbors; practice taints, tolerations, node affinity, topology spread.                                                        |
| Surge Upgrade  | upgrade rollout   | Replace workers via a pre-created, newer-version cordoned spare node: surge readiness, PDBs honored, version-skew awareness, ArgoCD watching pods reschedule (see 05).                   |

Drain Day and Surge Upgrade overlap by design (drain is a step of upgrade) — they may merge
into one arc with two stages when specced.

## Well-handled failure patterns (the improvement toolbox)

Each scenario's improve phase draws from this list, so the vocabulary repeats and sticks:
timeouts everywhere; retries with exponential backoff + jitter + budget; circuit breakers;
fallback content / partial UI; feature flags as a dial (not a rollback time machine);
load shedding with honest 503 + Retry-After; queue visibility + honest order status; a
minimal status page.

## Time compression (deliberate dials)

Real incidents unfold over hours; local ones in minutes: 5s scrape (already), 128–256Mi
limits, 15s SQS visibility timeouts, k6 ramps of 1–3 min, postgres `max_connections ~ 20`.
Each scenario plan lists its dials so pacing is tunable without touching code logic.

## AI coworker (later phase — sketch)

Per-scenario `coworker.md` loaded as the opencode system prompt: behaves like a teammate —
knows the architecture and on-call habits, does **not** know the root cause, never touches
the cluster unless asked. Graded hints on request (L1 nudge → L2 technique → L3 pointer),
then plays postmortem reviewer at the end. It's a prompt file, not a service.

## Build phases

- **0. Harness skeleton** — metrics-server, k6 deployment pattern, `page`/`verify` task
  pattern, postmortem template.
- **1. Scenario 01** — reuses existing apps + one cache bug + tighter limits.
- **2. Scenario 02** — adds postgres, HPA, retry behavior.
- **3. Scenario 03** — adds LocalStack, order-worker, shipping.
- **4. Scenario 04** — adds recommendations svc, flags, fallback UI.
- **5. AI coworker prompts + polish** (Alertmanager/fake pager?).
- **6. Cluster-ops scenarios** — multi-node kind config; drain/PDB, taints/scheduling,
  node-replacement upgrades.

## Open questions

- Alertmanager + a fake pager channel (realistic alert routing) in v1, or Prometheus UI
  alerts only and Alertmanager is a later improvement?
- Loki: strictly an improvement exercise in 02, or baseline from day one?
- Scenario 04 scope OK as specced, or split rollout / dependency-outage into two?
- `up` fully automated from the start, or manual-first-time as part of the exercise
  (propose: manual first run, task after)?
- Cluster-ops scenarios: after 04, or interleaved earlier? And do Drain Day / Surge
  Upgrade merge into one arc?
