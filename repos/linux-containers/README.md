# Linux & Containers from First Principles

> **Workshop & Technical Talk:** Practical deep dive demonstrating how Linux containers work under the hood using native kernel primitives (`chroot`, namespaces, and `cgroups`) rather than Docker magic.

## Lab Guide & Index

1. [`00-setup.md`](./00-setup.md) — Environment setup & prerequisites
2. [`01-linux.md`](./01-linux.md) — Linux filesystem hierarchy & process basics
3. [`02-chroot.md`](./02-chroot.md) — Filesystem isolation using `chroot`
4. [`03-containers.md`](./03-containers.md) — What actually makes a container?
5. [`04-namespaces.md`](./04-namespaces.md) — Process & network isolation via Linux namespaces (`unshare`)
6. [`05-cgroups.md`](./05-cgroups.md) — Resource limiting and memory caps with Control Groups (`cgroups`)

Demonstration scripts and code are located in the [`examples/`](./examples) directory.
