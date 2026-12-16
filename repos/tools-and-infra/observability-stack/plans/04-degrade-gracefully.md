# Scenario 04 — "Degrade Gracefully" (rollout / optional dependency)

Class: release + dependency, and the well-handled-failure showcase. Build phase 4 (after 01–03).
New: `recommendations` svc, a rollout that couples it to the catalog page, a degradation
fault toggle.

## Story

Marketing wants "you may also like". The rollout adds a recommendations call into the
catalog page render path — blocking, no timeout, no flag. Two hours later recommendations
starts timing out (degradation is injected on purpose). The whole storefront 500s: one
optional widget took the core path with it. ArgoCD says Synced and Healthy — the rollout
"succeeded". Dashboards: catalog pods green. The only red is on a service nobody alerts on.

## The page (incident-brief draft)

> **[P1] storefront down — all pages, all users** (support flood). ArgoCD green. Catalog
> pods green. Started ~17:20. No deploy at that time... or was there one two hours ago?

The trap: the deploy was fine; the dependency it coupled in is what broke, later.

## Fault mechanics

- recommendations: 100ms happy path; when the fault toggle flips it hangs ~30s (tiny CPU
  limit + k6 noise, or a manifest env — whatever is simplest and honest).
- catalog render: synchronous call, no timeout, no flag, no fallback content.
- All the "green" lights: deployment healthy, ArgoCD synced, pod uptime alerts quiet.

## Baked-in observability gaps

- Alerts keyed to pod/uptime, not the user journey; recommendations has zero alerting.
- No feature flag → the only lever is a rollback (a time machine) when you want a dial.
- No per-journey SLO: "catalog green" while the page is red.

## Restore levers

- git revert of the rollout commit (ArgoCD rollback/revert practice).
- If the flag improvement lands first: flip it off, page recovers in seconds — the payoff demo.

## Improvements (this scenario IS the theme)

- Feature flag for optional features (ConfigMap/env dial).
- Circuit breaker + static fallback: widget simply hidden when the dep is down.
- Per-journey SLOs + alerts (page render, not pod uptime).
- Load shedding / graceful 503 + Retry-After at the edges; minimal status-page pattern.
- Stretch: ArgoCD sync waves / SLO-gated rollouts as the "real world" version.

## Dials

| Dial             | Default      | Effect                                    |
| ---------------- | ------------ | ----------------------------------------- |
| hang duration    | 30s          | longer → more thread/conn pileup          |
| fault trigger    | env/manifest | manifest = deterministic, noise = organic |
| rollout coupling | blocking     | async render = softer degradation         |

## Acceptance criteria

- Full-page outage from an optional dependency reproduces with ArgoCD + pod alerts green.
- After improvements: same fault → page renders with the widget hidden, journey SLO holds,
  flag flip = instant recovery.
