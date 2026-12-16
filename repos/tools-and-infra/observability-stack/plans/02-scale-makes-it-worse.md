# Scenario 02 — "Scaling Makes It Worse" (scaling: saturation + cascading failure)

Class: scaling / dependency saturation. Build phase 2.
New: postgres (`max_connections ~ 20`), order persists to it, HPA on order (CPU),
frontend retries failed checkouts. k6 checkout ramp profile.

## Story

Checkout now writes orders to postgres (shipped last sprint). Traffic doubles. Order's
connection pool is fixed at 5/pod and uninstrumented. CPU climbs, HPA does its job — each
new replica opens 5 more connections. Postgres hits `max_connections`: every replica's
queries now fail or hang. Frontend immediately retries failed checkouts (no backoff),
tripling effective load. Order CPU pegs on retry handling; HPA adds more replicas. Death
spiral: the more you scale, the worse it gets. p99 climbs, success rate craters.

## The page (incident-brief draft)

> **[P1] checkout errors 34% and rising since 14:05** — email campaign live.
> HPA has added 6 replicas on its own. CPU alert on order is firing — but adding replicas
> doesn't seem to help?

The firing CPU alert actively points at the wrong story — the misleading-alert lesson.

## Fault mechanics

- HPA: min 2, max 10, target CPU 65%.
- postgres `max_connections 20`; order pool 5/pod, no gauges exported.
- frontend retry: 3 attempts, immediate, no backoff/jitter, no circuit breaker.
- k6: ramp checkout traffic ~2x baseline over 60s.
- Pool math does the rest: `replicas × 5 > 20` → spiral.

## Baked-in observability gaps

- No postgres exporter; pool saturation invisible while utilization looks fine.
- Frontend counts retries as fresh requests; order's errors land in a generic counter with
  no status labels — the retry storm is unmeasurable.
- Logs: unstructured one-liners, no request ids — can't follow one checkout across services.
- Alerting: CPU only, fires loud, tells the wrong story.

## Tools practiced

`kubectl get hpa`, `kubectl top`, exec into postgres (`SHOW max_connections`, count
`pg_stat_activity`), log grepping, PromQL, git hotfix, HPA behavior.

## Expected diagnosis path

HPA climbing while errors climb → "scaling isn't helping" is the tell → utilization vs
saturation vs errors thinking → postgres logs "too many clients" → the pool math.

## Restore levers (emergency → durable)

- Scale HPA **down** / pause it and hold order at 2–3 replicas — counterintuitive, the lesson.
  (If done by kubectl, selfHeal reverts it in ~3 min — either git the change or notice
  the GitOps fight; both are instructive.)
- Raise `max_connections` via git — buys headroom.
- `FE_RETRY_MAX=0` env hotfix via git — kills the amplification immediately.

## Improvements

- Saturation metrics: pool in-use/max gauges on order; postgres_exporter + `pg_stat_activity` panel.
- Retries with exponential backoff + jitter + a retry budget; circuit breaker on order calls.
- HPA scaling math: `max_replicas × pool ≤ connection budget` (or scale on a metric that
  matches the bottleneck).
- Latency + success-rate SLO on checkout.
- Structured logs with request ids; Loki + promtail as the central-search exercise.
- Well-handled: breaker opens → frontend says "checkout busy, cart saved — retry in 30s"
  (honest 503 + Retry-After) instead of a retry storm.

## Dials

| Dial               | Default | Effect                                   |
| ------------------ | ------- | ---------------------------------------- |
| pg max_connections | 20      | lower → earlier wall                     |
| pool per pod       | 5       | bigger → wall exactly at N pods          |
| k6 ramp            | 2x/60s  | steeper → faster spiral                  |
| HPA max            | 10      | lower → spiral caps early (escape hatch) |

## Acceptance criteria

- Spiral reproduces ≤3 min: replicas up, errors up, latency up, together.
- After fixes: same load, no connection exhaustion, scaling genuinely helps, k6 thresholds
  green.
