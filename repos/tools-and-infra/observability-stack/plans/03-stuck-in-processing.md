# Scenario 03 — "Stuck in PROCESSING" (orchestration: queue + state machine)

Class: orchestration / async pipeline. Build phase 3.
New: LocalStack (SQS) in-cluster, `order-worker` (Go state machine), `shipping` (slow/hanging
svc), order-status endpoint. frontend enqueues to SQS instead of calling order synchronously.

## Story

Orders go async: frontend enqueues to SQS `orders`; order-worker consumes and transitions
PENDING → PROCESSING → SHIPPED, calling shipping per step, then acks by deleting the
message. Visibility timeout 15s (compressed from 30s). No DLQ. At 15:00 a feed pushes a
batch of malformed orders; shipping hangs forever on them because the worker's HTTP client
has no timeout. Messages never get deleted → visibility expires → redelivery → the same
poison cycles through the worker forever. Real orders keep arriving; the queue grows;
"my order's been stuck for an hour" complaints pile up. Worker CPU: fine.

## The page (incident-brief draft)

> **[P2 → P1] 214 orders stuck in PROCESSING > 30 min** (support escalations rising).
> No alerts firing. The only queue-ish panel — worker CPU — is green. Support has been
> checking the hand-rolled `/admin/stuck` debug endpoint manually.

The hand-rolled debug endpoint is part of the anti-pattern story: manual status checks
instead of real telemetry.

## Fault mechanics

- LocalStack in-cluster; host CLI via `aws --endpoint-url`.
- worker: 1 pod, 4 goroutines; delete-on-success only; state map in memory with
  `/admin/stuck` counting.
- poison batch: ~20 messages whose payload makes shipping hang (worker `http.Client` has
  no `Timeout`) → goroutines block forever → concurrency shrinks to zero → total stall,
  not a slowdown.
- Not-visible redeliveries: `ApproximateNumberOfMessagesNotVisible` climbs; nothing exports it.

## Baked-in observability gaps

- Nothing exports queue depth / `ApproximateAgeOfOldestMessage` — the two metrics that
  would have caught this pre-page.
- "Monitoring" = worker CPU (green) + a hand-rolled debug endpoint.
- Logs: transitions logged without order id on some paths; no correlation between the
  frontend enqueue and the worker.
- No DLQ / no `maxReceiveCount`; no idempotency — redelivery risks double-shipping.

## Tools practiced (the AWS payoff)

`aws sqs list-queues`, `get-queue-attributes` (Messages, NotVisible, AgeOfOldest),
receive-and-inspect a message, moving messages between queues, `purge-queue` (the danger
lever), `kubectl logs` + grep by order id.

## Expected diagnosis path

complaints → `/admin/stuck` confirms → where are the orders? → SQS attributes: NotVisible
huge, oldest-age climbing → receive one message and watch it come back → logs show the
same order id cycling → poison identified.

## Restore levers (route around failure)

- **Quarantine**: receive the poison batch, send to `orders-quarantine`, let real orders
  drain. The route-around-the-failure move; comes with a data-loss/consent discussion.
- `purge-queue`: faster, destroys real orders too — "what do you tell the customer" discussion.
- `kubectl scale` worker: doesn't help — poison eats all goroutines. Another
  scaling-isn't-always-the-answer beat.

## Improvements

- DLQ with `maxReceiveCount=3` + redrive policy (the headline fix).
- `http.Client{Timeout}` + context deadline per state transition.
- Idempotency: check state before PROCESSING (skip already-shipped).
- Tiny SQS→Prometheus exporter (depth, not-visible, oldest age) + alert on age > 5m.
- Structured transition logs with order id; state-transition counter metric.
- Well-handled: order-status API returns honest states + ETA; frontend shows "processing,
  N ahead of you" instead of silence.

## Dials

| Dial               | Default | Effect                              |
| ------------------ | ------- | ----------------------------------- |
| visibility timeout | 15s     | shorter → faster redelivery cycling |
| worker goroutines  | 4       | fewer → stall sooner                |
| poison batch size  | ~20     | bigger → more dramatic stall        |
| shipping hang      | forever | finite → slowdown instead of stall  |

## Acceptance criteria

- Total stall reproduces ≤5 min after the poison batch; no alerts fire throughout
  (until the improvements add them).
- After fixes: same poison batch + same load → DLQ catches poison, real orders drain
  within the order SLO; k6 + aws-attribute asserts green.
