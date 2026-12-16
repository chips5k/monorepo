# Observability Stack

Self hosted observability stack to demonstrate and experiment with various observability and resilience concerns.

## Overview

Approximates a production topology locally with containerized services (Go, Python, Node.js) and an observability stack to test alert rules, SLOs, and telemetry scraping.

two implementations are provided: the original docker-compose stack (frozen — kept for reference, no longer the focus) and a Kubernetes setup via KIND, which is the active platform the scenario playground builds on.

## Scenario playground (planning)

The stack is evolving into a local SRE incident playground: paged on realistic failure
modes, diagnose with kubectl/ArgoCD/PromQL/AWS CLI, restore, write a postmortem, ship
durable fixes. The spec and per-scenario plans live in [plans/](plans/).

## Docker-Compose based observability stack

includes multiple microservices that interact to demonstrate a basic probe and supporting metrics

### Setup

`moon run observability-stack:dc-dev` to start the stack.

If you encounter issues with grafana not starting, address the volume mount inherited perms via:
`moon run observability-stack:dc-fix-grafana-volume-perms`

to clean:

`moon run observability-stack:dc-clean` and sudo rm-rf `.volumes/grafana-storage`

Default user/password for grafana is `admin/admin`

# Sample Prom Queries

```promql
# Total Volume in the last 2 hours
increase(http_request_duration_seconds_count[2h])

# total requests per second over last 2 hours
rate(http_request_duration_seconds_count[2h])

# Average Latency
sum(http_request_duration_seconds_sum) / sum(http_request_duration_seconds_count)

# Average of averages Latency (Dangerous)
sum(http_request_duration_seconds_sum / http_request_duration_seconds_count)

# how many requests per second took less than 0.1 second over the last 5 minutes
sum(rate(http_request_duration_seconds_bucket{le="0.1"}[5m]))

# how many total requests in the last 5 minutes:
sum(rate(http_request_duration_seconds_count[5m]))

# percentage of requests that finished in less than 0.1 seconds over the last 2 hours
sum(rate(http_request_duration_seconds_bucket{le="0.1"}[2h])) / sum(rate(http_request_duration_seconds_count[2h]))

# Find the P99 response time, e.g 99% of users requests were faster than the result
histogram_quantile(0.99, sum by (le) (rate(http_request_duration_seconds_bucket[2h])))

# percentage of requests that were failures since process start
sum(http_requests_total{status_code=~"4..|5.."}) / sum(http_requests_total)

# How many failures per second over a 5 minute period 1 hour ago
rate(http_requests_total{status_code=~"4..|5.."}[5m] offset 1h)

# how many failures per second since beginning of time
rate(http_requests_total{status_code=~"5.."}

# How many requests per second over last 2 hours
sum(rate(http_requests_total[2h]))

# How many requests per second broken down by unique metric dimensions
rate(http_requests_total[2h])
```
