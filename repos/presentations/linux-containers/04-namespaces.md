# Containers - Namespaces

As illustrated previously, using a tool like chroot still allows us to see and interact with other processes and network interfaces.

Lets try launching the container we extracted previously via the unshare command.

```bash
unshare --ipc  --pid --uts --keep-caps --user --net --cgroup --time --fork --kill-child --mount-proc --mount --map-root-user -R ./container-extract
```

Breaking it down, this command is effectively saying "please unshare the following namespaces with this process". This results in new namespaces being created for each kind listed.
By default this command will drop us into a shell session.

Lets inspect the processes via top

```bash
echo $$
top
ps -aux
```

Looks like we're the primary process, we can't see or interact with anything else.

In a separate terminal, lets look at the some processes.

```bash
ps -aux
```

We can see here that it indeed has a longer/different process id. If we copy one of the other process ids here and try to kill it from our unshared shell:

from our normal terminal:

```
echo $$
```

from our unshared terminal

```
kill (other-terminal-pid)
```

You will see that it is not possible.

if we try using curl to access this service:

```
curl localhost:3000
```

You should see that it is also inaccessible
This is because we've unshared the "pid" namespace which results in a new PID namespace specific to our process that begins with 1. Also note, we've used the fork option which ensures that any processes run from here are forked from the parent unshare command.

Lets try again but this time we wont unshare the network or process namespaces - note due to unsharing PID we need to remove the -mount-proc option since we share this namespace:

```
unshare --ipc --uts --keep-caps --user --cgroup --time --fork --kill-child --mount --map-root-user -R ./container-extract
```

From another terminal, grab our terminal PID:

```
echo $$
```

From our container, check top

```
top
```

looks like we can't due to missing the proc directory.

lets try killing the parent terminal:

```bash
kill -9 terminal-id
```

Next lets launch our node app:

```bash
node /app/index.js
```

And in a new terminal, try to access it:

```bash
curl localhost:3000
```

and it looks like we can.

One final note, to truly run this like a container, we can use the following:

```
unshare --ipc  --pid --uts  --user --net --cgroup --time --fork --kill-child --mount-proc --mount --map-root-user --root ./container-extract/ --wd /app npm start
```

Pretty cool!, i've skipped over quite a lot of detail here.

One quick note - as i mentioned earlier, everything is abstracted as a file in linux, the same is true for namepspaces.

Run our "container" as previously:

```
unshare --ipc  --pid --uts  --user --net --cgroup --time --fork --kill-child --mount-proc --mount --map-root-user --root ./container-extract/ --wd /app npm start
```

In a separate terminal, lets look inside `/proc/$$/ns` - here we can see another file type representing namespaces for the current process.

```
ps -aux
ls -la /proc/id/ns
```

We can see here the remappings of namespaces.

I'd encourage exploring the other flags i've provided above, e.g -user and --map-root-user setup and map users. You can even go from a regular user on the host system, to a root user in the unshared system.

We're also using the -R -root flag here to set the root filesystem which is performing the job of chroot.
