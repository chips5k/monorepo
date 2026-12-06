## Containers - cgroups

lets do a quick dive into cgroups:

First off - the `/sys` directory, is a file interface into the kernal api. much like dev shows us devices, and proc process info, sys lets us fiddle with advanced features.
it is another form of pseudo file system...

To begin with, launch our fake container from before in a separate terminal:

```bash
unshare --ipc  --pid --uts --keep-caps --user --net --cgroup --time --fork --kill-child --mount-proc --mount --map-root-user -R ./container-extract
```

In a separate terminal, launch htop

```bash
htop
```

Back in the unshared "container", run the folliwing command which will ramp mem usage up to 1gb

```bash
yes | tr \\n x | head -c 1048576000 | grep n
```

Verify the memory continues to grow in htop.

Kill the processes - and talk about this being dangerous etc...

Next lets try to constrain things, launch a new container:

```bash
unshare --ipc  --pid --uts --keep-caps --user --net --cgroup --time --fork --kill-child --mount-proc --mount --map-root-user -R ./container-extract
```

Lookup its PID in a separate terminal - it'll be grouped with the ones at the bottom:

```bash
ps -aux
```

Create a new cgroup for memory consumption

```bash
sudo su
cd /sys/fs/cgroup/memory
ls
mkdir site-express-<use unique name>
cd site-express-<use unique name>
ls
echo <PID> > cgroup.procs
# 50 mb
echo 50000000 > memory.limit_in_bytes
echo 1 > memory.oom_control
htop
```

In your other terminal, run the following:

```bash
yes | tr \\n x | head -c 1048576000 | grep n
```

Now monitor top and you should note that the memory usage doesnt exceed 50mb.
