# Scenario 01 — "The CPU Looks Fine" (scaling: memory)

Class: scaling / resource exhaustion. Build phase 1.
Reuses: frontend, catalog, order, prometheus, grafana, blackbox (all existing).
New: a response cache in catalog (the bug), promo load profile in k6, tighter catalog limits.

## Story

Flash-sale traffic hits catalog. Last week an engineer added an in-process response cache —
no eviction, keyed by product id. The promo carries tens of thousands of unique ids. Heap
grows until the pod hits its memory limit: OOMKilled, restart, cold cache, repeat. Customers
see intermittent spin/500s on the storefront. The dashboard the team watches shows CPU at
~35%. The only alert (`CPU > 80%`) never fires. Blackbox probes `frontend /health`, which
doesn't touch catalog — probe green while the site is broken. First notification: support.

## The page (incident-brief draft)

> **[P1] storefront degraded** — "sometimes the page just spins" (support #4711, 12 complaints in 10 min).
> Marketing confirms the promo email went out 09:00. Main dashboard green. /health green.

## Fault mechanics

- catalog: `map[string][]byte` cache, no max size, no TTL; ~2KiB per cached body.
- catalog limit 128Mi / request 64Mi (dial: lower = faster incident).
- k6 promo profile: ~200 rps, high-cardinality product ids.
- OOMKill cycle ~90–120s → `kubectl get pods` shows climbing RESTARTS.
- frontend has no timeout on catalog calls → hung requests pile up while catalog restarts,
  so frontend also degrades (red herring with a grain of truth).

## Baked-in observability gaps

- Alert + main dashboard: CPU only. No memory panels — kubelet/cAdvisor not scraped at all.
- Blackbox probes `/health`, not the user path.
- No SLO anywhere. No Alertmanager (alerts sit in the Prometheus UI, nobody watching).

## Tools practiced

`kubectl get pods` (the RESTARTS column), `kubectl describe pod` (OOMKilled, exit 137),
`kubectl top pods`, PromQL, `kubectl logs`, git hotfix → ArgoCD sync.

## Expected diagnosis path

restarts column → describe shows OOMKilled → top confirms memory (not CPU) →
PromQL/logs show monotonic heap growth tracking traffic → git blame finds the cache.

## Restore levers (emergency → durable)

- `kubectl scale catalog` — buys minutes, doesn't fix (each replica grows its own cache).
- Set `CATALOG_CACHE_ENABLED=false` via git (one-line manifest change, ArgoCD syncs) —
  the durable hotfix. Note: `kubectl set env` would work for ~3 minutes until selfHeal
  reverts it; that fight is itself a GitOps lesson.
- Raise the memory limit via git.

## Improvements

- Scrape kubelet/cAdvisor; alert on `container_memory_working_set_bytes` > 85% of limit.
- LRU / max-entries cache (or move to Redis with TTL — tradeoff discussion).
- Blackbox the user path (`/api/buy`); availability + latency SLO (99% over rolling 10m).
- Frontend timeout + fallback for catalog calls (well-handled: "some items unavailable"
  partial page, not a spin).

## Dials

| Dial           | Default | Effect                      |
| -------------- | ------- | --------------------------- |
| catalog limit  | 128Mi   | lower → faster OOM cycle    |
| cached body    | ~2KiB   | bigger → fewer ids needed   |
| k6 cardinality | 50k ids | higher → faster heap growth |

## Acceptance criteria

- Incident reproduces within ~5 min of `page`; the CPU alert stays quiet throughout.
- After improvements, re-run incident load: zero restarts, SLO holds (k6 thresholds green).
