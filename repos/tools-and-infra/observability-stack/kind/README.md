# SRE Playground — Kind + ArgoCD

Kubernetes-in-Docker deployment of the observability stack, managed declaratively by ArgoCD.

**New to this?** [ARCHITECTURE.md](ARCHITECTURE.md) explains how every piece works, why
the config looks the way it does, and every gotcha hit while building it. This README is
just the commands.

## Prerequisites

- Docker
- `kind` and `kubectl` (e.g. `brew install kind kubectl`)

## 1. Create the cluster

```bash
kind create cluster --name observability-stack
```

## 2. Build and load the app images

The images build from the sources in `../apps/`:

```bash
docker build -t observability-stack/apps/frontend:latest ../apps/frontend
docker build -t observability-stack/apps/catalog:latest ../apps/catalog
docker build -t observability-stack/apps/order:latest ../apps/order

kind load docker-image observability-stack/apps/frontend:latest --name observability-stack
kind load docker-image observability-stack/apps/catalog:latest --name observability-stack
kind load docker-image observability-stack/apps/order:latest --name observability-stack
```

The deployment manifests pin `imagePullPolicy: IfNotPresent` so the kubelet uses the
node-loaded images instead of failing to pull them from Docker Hub.

## 3. Apply the manifests

```bash
kubectl apply -f namespace.yaml
kubectl apply -f frontend.yaml -f catalog.yaml -f order.yaml
kubectl apply -f prometheus.yaml -f blackbox.yaml -f grafana.yaml
```

## 4. Install ArgoCD

Use a server-side apply — plain `kubectl apply` fails on the `applicationsets` CRD
with `metadata.annotations: Too long` on newer kubectl versions:

```bash
kubectl create namespace argocd
kubectl apply --server-side -n argocd -f https://raw.githubusercontent.com/argoproj/argo-cd/stable/manifests/install.yaml
```

## 5. Register the Application (GitOps)

`argocd.yaml` points at `https://github.com/chips5k/monorepo.git`, branch `main`, path
`repos/observability-stack/kind`, with automated sync, prune and self-heal. The app
excludes `argocd.yaml` itself from its source.

```bash
kubectl apply -f argocd.yaml -n argocd
```

Until the `kind/` files are pushed to the repo, the app shows `app path does not exist`.
Once pushed, ArgoCD owns the `observability-stack` namespace: change a manifest in git,
ArgoCD rolls it out.

## 6. Access

```bash
# ArgoCD UI (admin / password below)
kubectl port-forward -n argocd svc/argocd-server 3000:80

# Prometheus
kubectl port-forward -n observability-stack svc/prometheus 9090:9090

# Grafana (admin/admin)
kubectl port-forward -n observability-stack svc/grafana 3001:3000

# Frontend
kubectl port-forward -n observability-stack svc/frontend 3002:3000
```

ArgoCD admin password:

```bash
kubectl -n argocd get secret argocd-initial-admin-secret -o jsonpath='{.data.password}' | base64 -d
```

## Teardown

```bash
kind delete cluster --name observability-stack
```
