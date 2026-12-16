# Cluster-ops on kind — capabilities & blockers (researched 2026-12)

Findings for the cluster-ops roadmap in [00-spec.md](00-spec.md). Sources: kind
configuration docs + GitHub issues, Cluster API v1.12 release material, the Kubernetes
blog's PSI-on-kind post (Dec 2026), CKA-style drain practice guides.

## What works out of the box

| Capability                             | Status | Notes                                                                                                                                                                                                   |
| -------------------------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Multi-node cluster (CP + N workers)    | ✅     | `nodes:` in kind config; docs bless it explicitly for "testing rolling updates etc." One Docker container per node.                                                                                     |
| cordon / drain / uncordon / taint      | ✅     | Standard API operations, work on kind like anywhere. CKA practice guides use kind for exactly this.                                                                                                     |
| PDB-blocked drain (the Drain Day beat) | ✅     | The Eviction API honors PodDisruptionBudgets; single-replica apps block eviction exactly like production.                                                                                               |
| Graceful node shutdown                 | ✅     | `docker stop -t 90` → SIGTERM → kubelet graceful shutdown; models AWS instance termination (cordon → drain → stop pattern used in the wild).                                                            |
| Node failure / NotReady                | ✅     | `docker stop` a worker: node NotReady in ~40s (`node-monitor-grace-period`), pods reschedule after ~5m (default `unreachable` toleration 300s). Both are tunable dials.                                 |
| Taints & labels at creation            | ✅     | `kubeadmConfigPatches` → `JoinConfiguration.nodeRegistration.kubeletExtraArgs.register-with-taints`; labels via per-node `labels:`.                                                                     |
| NetworkPolicy                          | ✅\*   | kindnet enforces basic policy since kind v0.24 (policy controller runs in-cluster). Trap: older kindnet **silently accepted and ignored** policies — pin a current kind (v0.32+ era, k8s 1.37 default). |
| Per-node image (mixed versions)        | ✅\*   | `nodes[].image` accepts different `kindest/node` tags per node, so a version-skewed cluster is constructible within kubeadm skew rules. Officially a footnote, not a feature — verify at build.         |

## The real blockers (and mitigations)

1. **No in-place cluster/node upgrade — official kind policy.** The only supported path is
   delete + recreate. _Mitigation for Surge Upgrade_: pre-shape the topology — workers on
   vX, one cordoned spare worker on vX+1 (kubelet must never be newer than the API server;
   workers may lag within the skew window). The rollout choreography — uncordon spare →
   drain old worker → retire — is then 100% real; only the node's birth time was moved
   earlier. Verify at build; kind won't support mixed-image configs if they break.
2. **No adding/removing nodes after creation** (kind issues #452, #3205 — "no plans, kind
   is for local clusters"). Same mitigation: shape at creation, keep a cordoned worker as
   standing surge capacity, retire dead nodes via `docker rm` + `kubectl delete node`.
   Manual kubeadm-join-in-a-container scripts exist in the wild — fragile, skip them.
3. **Node capacity ≈ host capacity.** kubelet inside a kind node reports the host's
   CPU/memory, so **node-pressure memory eviction would require exhausting the whole
   laptop**. Mitigations: `docker update --memory/--cpus` on the node container — the
   CPU-contention variant is a proven pattern (the Dec 2026 Kubernetes PSI blog pins kind
   nodes with `docker update --cpuset-cpus` to create real contention); whether kubelet
   re-reads a changed memory cgroup limit needs a build-time check. Fallback for Noisy
   Neighbor: CPU starvation (works regardless) or pod-level OOM (pod limit, not node eviction).
4. **KubeletConfiguration only honored from the first node** (kind issue #3849). Per-node
   kubelet flags must go through `JoinConfiguration` patches instead.
5. **Never drain the control-plane.** Static pods (API server, etcd, scheduler) live there;
   single-CP kind has one brain. Scenarios drain workers only; once multi-node, taint the
   CP at creation so nothing lands there to begin with.
6. **Drain refusal flags are teaching beats, not bugs.** kindnet + kube-proxy need
   `--ignore-daemonsets`; our Prometheus TSDB is an `emptyDir`, so drain refuses without
   `--delete-emptydir-data`. Keep both in Drain Day's story.
7. **Client skew.** kubectl is supported within roughly ±1 minor of the node version — pin
   kind and node images together.
8. **Per-node RAM cost.** Each node container costs real memory (Kubernetes CI has measured
   multi-GiB idle peaks on some versions; expect ~1–2GiB each locally with our small
   workloads). CP + 2 workers fits a laptop; CAPD (below) roughly doubles it.

## The CAPD option — the real deal, later

Cluster API's Docker provider (CAPD) is the proper long-term home for node-lifecycle
scenarios. It is explicitly "intended for development & test only" — i.e., exactly our use
case:

- kind cluster becomes the **management cluster**; workload-cluster nodes are Docker
  containers managed by `MachineDeployment`s.
- Change the machine template → a **real rolling replacement**: surge machine created, old
  node cordoned + drained (PDBs honored), deleted. "You never upgrade a node, you replace
  it" — and during the roll there is always one extra node alive, exactly like a cloud
  surge upgrade.
- Cluster API v1.12 (Jan 2026) added **in-place updates** too, with the reference
  KubeadmUpdater shipped for CAPD — both lifecycle models practiced locally.
- Cost: `clusterctl` bootstrap, extra controllers, a CNI install on the workload cluster,
  roughly double the RAM. The skills transfer directly to CAPA/EKS-style fleets.
- Bonus realism: CAPD is how "locally (Docker provider), then EKS (CAPA)" practice paths
  are actually run in the industry.

**Decision for the spec:** scenarios 01–04 stay single-node kind. Cluster-ops scenarios
start kind-native (Drain Day and Noisy Neighbor need nothing exotic; Surge Upgrade uses the
pre-shaped spare-node trick). CAPD becomes the flagship platform for Surge Upgrade once the
kind-native version is boring — phase 6+, not a prerequisite.

## Scenario implications

- **Drain Day** — works as specced, zero blockers. Include the emptyDir/DaemonSet refusal
  beats and PDB blocking.
- **Noisy Neighbor** — taints/affinity/topology-spread all fine. If the beat requires
  _node-level_ memory pressure, verify the `docker update --memory` path first; otherwise
  pivot to CPU pressure (PSI blog pattern) or pod-level OOM.
- **Surge Upgrade** — needs the mixed-version spare-node mechanism (blocker #1). Mark as
  "verify at build" until proven on a laptop.
