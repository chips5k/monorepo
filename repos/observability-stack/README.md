# SRE Playground

> **Curiosity Experiment:** A local testing ground for experimenting with platform reliability, Prometheus metrics, Blackbox probes, and Grafana alerting across microservices.

## Overview

Approximates a production topology locally with containerized services (Go, Python, Node.js) and an observability stack to test alert rules, SLOs, and telemetry scraping.

## Quickstart

1. Clone the repository:
   ```bash
   git clone https://github.com/chips5k/sre-playground.git
   ```
2. Navigate to the compose directory:
   ```bash
   cd sre-playground/docker-compose
   ```
3. Start the topology:
   ```bash
   docker compose up -d
   ```
4. Access endpoints:
   - Prometheus: `http://localhost:9090`
   - Grafana: `http://localhost:3000`
   - Frontend: `http://localhost:8080`
