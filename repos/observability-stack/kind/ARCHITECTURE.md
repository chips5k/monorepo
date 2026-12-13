# How this works — Kind + ArgoCD, explained

A companion to [README.md](README.md) (which has the step-by-step commands). This doc
explains the **why** behind every piece of the config, and logs every gotcha that was hit
while building it, so you can recognize the symptoms next time.

## The big picture

```text
Git (desired state)
  github.com/chips5k/monorepo  →  repos/observability-stack/kind/*.yaml
        │
        │  watched by ArgoCD — drift in the cluster is reverted automatically
        ▼
Kind cluster (one Docker container IS the node: observability-stack-control-plane)
  │
  ├─ ns argocd          ArgoCD control plane (7 pods)
  │
  └─ ns observability-stack
       ├─ frontend :3000   ── calls ──►  catalog :5000  (GET /items)
       │                      └──────►  order   :8080  (GET /order)
       ├─ prometheus :9090   scrapes /metrics on all three apps, every 5s
       ├─ blackbox-exporter :9115   probes http://frontend:3000/api/buy
       └─ grafana :3000     reads from prometheus (auto-provisioned datasource)
```

Two ideas stacked on top of each other:

1. **Kind** gives you a real Kubernetes cluster that is actually just one Docker
   container on your machine.
2. **ArgoCD** (GitOps) makes the git repo the source of truth: whatever is in
   `repos/observability-stack/kind/` is what the cluster should look like. ArgoCD
   compares git against the live cluster every few minutes and fixes any drift.

## Kind vs docker-compose: two habits that break

Translating the compose file to Kubernetes broke in two places, both worth remembering:

**1. Images are not shared.** The kind node runs its own `containerd`. `docker build`
puts the image in Docker's store, not the node's. You must copy it in:

```bash
kind load docker-image observability-stack/apps/frontend:latest --name observability-stack
```

**2. `:latest` implies `imagePullPolicy: Always`.** Even with the image loaded onto the
node, the kubelet still tries to pull from Docker Hub — and `observability-stack/apps/*`
doesn't exist there. Result: pods sit in `ImagePullBackOff` forever while the image sits
unused on the node. Every app manifest therefore pins:

```yaml
imagePullPolicy: IfNotPresent # use the node's copy, don't phone Docker Hub
```

That one line is the difference between a stack that runs and one that never schedules.

## The manifests, one by one

All resources live in namespace `observability-stack`. That has a pleasant side effect:
services resolve each other by short DNS names (`http://catalog:5000`), exactly like
compose service names — which is why the frontend's code works completely unchanged.

### namespace.yaml

Just the box everything else goes in. ArgoCD also references this namespace as its
destination, and the namespace itself is under GitOps (it's in the same folder).

### The app deployments (frontend / catalog / order)

A Deployment says "keep N pods matching this template running". The three-part
label contract is what wires everything together:

```yaml
spec:
  replicas: 1
  selector:
    matchLabels:
      app: frontend # ← the pods this Deployment owns…
  template:
    metadata:
      labels:
        app: frontend # ← …must carry these labels
```

and the Service finds those same pods:

```yaml
kind: Service
spec:
  selector:
    app: frontend # ← routes traffic to anything with this label
```

Change a label in one place and not the others, and you get silent, healthy-looking
isolation: pods run, nobody can reach them.

Each container also gets `resources` (e.g. frontend: request 100m CPU / 64Mi,
limit 200m / 128Mi). The scheduler places pods by **requests**; the kubelet throttles
CPU at **limits** and OOM-kills at the memory limit. For a local playground these are
small on purpose so 13 pods fit comfortably in one container.

Each app exposes Prometheus metrics itself (the docker-compose code already did):
frontend via `prom-client`, catalog via `prometheus_client`, order via
`promhttp` — all on `/metrics`, all scraped by the `microservices` job.

### prometheus.yaml — three resources in one file

- **Deployment + Service** — the usual pair; `:9090`.
- **ConfigMap `prometheus-config`** — the interesting part. In compose this was two
  files bind-mounted into the container; in Kubernetes files-in-a-container-image are an
  anti-pattern, so the config lives in a ConfigMap and is mounted as a volume:

  ```yaml
  volumes:
    - name: config
      configMap:
        name: prometheus-config # prometheus.yml + alerts.yml, mounted at /etc/prometheus
    - name: storage
      emptyDir: {} # TSDB at /prometheus — wiped on restart, fine for a playground
  ```

  The scrape config, annotated:

  ```yaml
  global:
    scrape_interval: 5s

  rule_files:
    - 'alerts.yml' # from the same ConfigMap

  scrape_configs:
    - job_name: 'microservices'
      static_configs:
        - targets: ['frontend:3000', 'catalog:5000', 'order:8080'] # short DNS names
      # SRE protection from the compose variant, kept:
      sample_limit: 5000 # a misbehaving app can't melt Prometheus
      label_limit: 50
      label_name_length_limit: 64
  ```

  The alert rule is the original one from docker-compose, not a new invention:

  ```yaml
  - alert: EndpointDown
    expr: probe_success == 0 # blackbox probe failing…
    for: 2m # …continuously for 2 minutes
    labels:
      severity: critical
  ```

### blackbox.yaml — the relabeling trick, decoded

The blackbox job is the most "how does that even work" piece of the Prometheus
config. Before relabeling, the scrape target is literally the URL
`http://frontend:3000/api/buy` — which is wrong, because Prometheus would try to
scrape that page as a metrics endpoint. Three relabel rules rewrite the scrape into
"ask the exporter to probe it":

```yaml
relabel_configs:
  - source_labels: [__address__]
    target_label: __param_target # ① move the URL into the ?target= query param
  - source_labels: [__param_target]
    target_label:
      instance # ② keep the URL as the instance label, so probe
      #    metrics say WHICH endpoint they're about
  - target_label: __address__
    replacement: blackbox-exporter:9115 # ③ the real thing to scrape is the exporter
```

Net effect: Prometheus requests
`GET blackbox-exporter:9115/probe?target=http://frontend:3000/api/buy&module=http_2xx`
and the exporter fetches the URL itself, exporting `probe_success`,
`probe_duration_seconds`, etc. This is how you get black-box availability metrics
without touching the target's code.

The `http_2xx` module (from the ConfigMap `blackbox-config`) says: GET, follow
redirects, succeed on 200/201/202, timeout 5s.

### grafana.yaml — provisioning and the path gotcha

Grafana is configured entirely by environment + files, so it needs no clicking:

- `GF_SECURITY_ADMIN_PASSWORD=admin` — the UI password.
- A ConfigMap with `datasources.yml` pointing at `http://prometheus:9090`.

The mount path matters: Grafana only reads provisioning files from **subdirectories**
of `/etc/grafana/provisioning/`. Mounting the ConfigMap at the provisioning root puts
`datasources.yml` somewhere Grafana never looks (and shadows the default subdirectories).
Mounted at `/etc/grafana/provisioning/datasources` it just works, and the Prometheus
datasource appears on first boot with no manual setup.

### argocd.yaml — the Application, field by field

```yaml
apiVersion: argoproj.io/v1alpha1
kind: Application
metadata:
  name: observability-stack
  namespace: argocd # Applications are read from ArgoCD's own namespace
spec:
  project: default # ArgoCD project = permission boundary; default = allow all
  source: # WHERE desired state comes from
    repoURL: https://github.com/chips5k/monorepo.git
    targetRevision: main
    path: repos/observability-stack/kind # every YAML in this folder is "the app"
    directory:
      exclude: argocd.yaml # the app must not manage its own definition
  destination: # WHERE it gets applied
    server: https://kubernetes.default.svc # "this cluster"
    namespace: observability-stack
  syncPolicy:
    automated:
      prune: true # delete things that were removed from git
      selfHeal: true # revert manual kubectl edits back to git state
  ignoreDifferences:
    - group: apps
      kind: Deployment
      jsonPointers:
        - /spec/replicas # ...except `kubectl scale`, which is allowed to stick
```

Why the `exclude`: without it, syncing the app would apply `argocd.yaml` itself into
`observability-stack`, creating a second, confusing copy of the Application. (ArgoCD only
reads Applications from the `argocd` namespace by default, so the copy would be inert —
but inert clutter is still clutter.)

Practical consequences of `automated`:

- Edit a manifest in git, push → ArgoCD applies it within ~3 minutes. No kubectl.
- `kubectl edit` something in the namespace → ArgoCD **reverts it** (selfHeal). If you
  want a change, make it in git. That friction is the point of GitOps.
- `kubectl scale` is the one sanctioned manual change (`ignoreDifferences` above).

Until the `kind/` folder is pushed to the repo, the app tile shows
`app path does not exist` — that's ArgoCD honestly saying "the repo doesn't have this
path yet". Push, and it goes green and takes ownership.

## The ArgoCD install, and the CRD gotcha

```bash
kubectl create namespace argocd
kubectl apply --server-side -n argocd -f https://raw.githubusercontent.com/argoproj/argo-cd/stable/manifests/install.yaml
```

Why `--server-side`: plain `kubectl apply` stores the whole applied object in an
annotation (`kubectl.kubernetes.io/last-applied-configuration`) on the live object.
Annotation values are capped at 262144 bytes, and the `applicationsets` CRD is bigger
than that — so client-side apply rejects it. Symptom if you skip it: the
`argocd-applicationset-controller` pod crash-loops forever (its CRD doesn't exist).
Server-side apply keeps merge state server-side, no giant annotation, CRD goes in.

The admin password is generated at install:

```bash
kubectl -n argocd get secret argocd-initial-admin-secret -o jsonpath='{.data.password}' | base64 -d
```

## Everything that went wrong, and what fixed it

The symptoms, causes and fixes from actually building this — in the order they appeared:

| #   | Symptom                                                                                                                                         | Cause                                                                                                                                | Fix                                                                                                                                                           |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | `go mod download` fails in the order build: `go.mod requires go >= 1.26.0 (running go 1.24)`                                                    | go.mod pinned a newer Go than the `golang:1.24-*` builder image                                                                      | Pinned go.mod to `go 1.24` + an older `prometheus/client_golang`, regenerated go.sum with `go mod tidy`                                                       |
| 2   | App pods in `ImagePullBackOff` even though `crictl images` on the node showed all three images present                                          | `:latest` ⇒ `imagePullPolicy: Always` ⇒ kubelet insists on pulling from Docker Hub, where the images don't exist                     | `imagePullPolicy: IfNotPresent` in all three app manifests                                                                                                    |
| 3   | First ArgoCD install half-failed: `namespaces "argocd" not found`, then CRD `metadata.annotations: Too long: may not be more than 262144 bytes` | The namespace was created _after_ starting the apply; and the huge applicationsets CRD can't fit in the client-side-apply annotation | `kubectl create namespace argocd` first; `--server-side` apply for the CRD                                                                                    |
| 4   | `argocd-applicationset-controller` crash-looping (`Error`, 4 restarts)                                                                          | The CRD from #3 was missing                                                                                                          | Server-side applied just that CRD, then `rollout restart` of the controller                                                                                   |
| 5   | ArgoCD Application stuck `Unknown`, error mentions `lookup gitserver ... server misbehaving`                                                    | The Application pointed at a placeholder git URL that doesn't exist                                                                  | Pointed it at the real remote (`github.com/chips5k/monorepo`, branch `main`)                                                                                  |
| 6   | Grafana up, but no Prometheus datasource provisioned                                                                                            | ConfigMap mounted at `/etc/grafana/provisioning` root; Grafana only reads subdirectories                                             | Mount at `/etc/grafana/provisioning/datasources`                                                                                                              |
| 7   | Kind node died: container `Exited (137)`, API server unreachable (`connection refused` on its published port)                                   | 137 = SIGKILL — Docker Desktop/WSL restarted or OOM-killed the VM                                                                    | Nothing was lost: `docker start observability-stack-control-plane`, node came back Ready, all 13 pods restarted (metrics history wiped — emptyDir, by design) |
| 8   | Port-forward dies with `failed to find sandbox ... in store: not found`                                                                         | `kubectl port-forward svc/x` binds to one specific pod; when the pod is replaced (rollout, node restart) the forward is orphaned     | Re-run the port-forward after any pod churn                                                                                                                   |

Two of these (#2, #3/#4) are the ones most likely to bite you again in any kind + ArgoCD
project — the rest are specific to this stack.

## Verify it yourself (after rebuilding)

```bash
# all six app pods 1/1
kubectl get pods -n observability-stack

# the full request chain works (frontend → catalog + order)
kubectl -n observability-stack run curltest --rm -i --restart=Never \
  --image=curlimages/curl -- curl -s http://frontend:3000/api/buy
# → "Purchase Complete"

# Prometheus: 4 targets, all "up"
kubectl -n observability-stack port-forward svc/prometheus 9090:9090 &
curl -s localhost:9090/api/v1/targets | grep '"health":"up"' | wc -l   # → 4

# Grafana: datasource provisioned
kubectl -n observability-stack port-forward svc/grafana 3001:3000 &
curl -s -u admin:admin localhost:3001/api/datasources

# The EndpointDown alert is loaded
curl -s localhost:9090/api/v1/rules | grep EndpointDown
```

## Ports and credentials

| Service                    | In-cluster                  | On your laptop (port-forward) | Login                            |
| -------------------------- | --------------------------- | ----------------------------- | -------------------------------- |
| ArgoCD UI                  | svc 80 → 8080               | `3000`                        | `admin` / initial secret (above) |
| Prometheus                 | `:9090`                     | `9090`                        | none                             |
| Grafana                    | `:3000`                     | `3001`                        | `admin`/`admin`                  |
| Frontend                   | `:3000`                     | `3002`                        | none                             |
| catalog / order / blackbox | `:5000` / `:8080` / `:9115` | internal only                 | —                                |

## Deliberate simplifications

Things this setup intentionally does NOT do, so you know what's a shortcut vs. a real
pattern:

- **No persistent volumes** — Prometheus TSDB and Grafana state are `emptyDir`; a restart
  wipes them. Real setup: PVCs (or a remote-storage backend for Prometheus).
- **One replica of everything** — no high availability; killing a pod means downtime
  until the Deployment recreates it.
- **No ingress** — UIs are reached via `kubectl port-forward`. Real setup: an ingress
  controller + hostnames.
- **`latest` tags** — fine locally with `IfNotPresent`; real setup pins digests.
- **ArgoCD app goes green only after you push** — until `kind/` is on `main`, the app
  tile shows `app path does not exist`. That's GitOps working as intended: git is truth.
- **ArgoCD itself is installed imperatively** (kubectl, not via an Application). The
  bootstrap problem is real: _something_ has to install the installer. Real setups solve
  it with a separate "root" app repo.
