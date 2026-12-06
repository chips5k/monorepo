# Linux - Chroot

With linux file system basics out of the way, we can move onto docker/containers.

We'll begin by looking at an old utility called "chroot"

```bash
man chroot
The chroot command changes its root directory to the supplied directory newroot and exec's command, if supplied,
or an interactive copy of your shell.
```

Fairly straight forward, this allows us to run a process and redefine what the root filesystem is (/). lets try it.

```bash
mkdir ~/myfs
sudo chroot ~/myfs
```

Going by the message, it would appear /bin/bash is missing - makes sense, our myfs directory is empty.
lets copy bash across and try again:

```bash
mkdir -p ~/myfs/bin
cp /bin/bash ~/myfs/bin
sudo chroot ~/myfs
```

Still failing - lets find out why:

```bash
file /bin/bash
```

The above tells us /bin/bash is a dynamically linked library - this means we need to bring some libraries along for the ride.

```bash
ldd /bin/bash
```

Lets create the required directories:

```bash
mkdir -p ~/myfs/lib/x86_64-linux-gnu
mkdir -p ~/myfs/lib64
```

and then copy the lib files across

```bash
cp /lib/x86_64-linux-gnu/libtinfo.so.6 ~/myfs/lib/x86_64-linux-gnu/libtinfo.so.6
cp /lib/x86_64-linux-gnu/libc.so.6 ~/myfs/lib/x86_64-linux-gnu/libc.so.6
cp /lib64/ld-linux-x86-64.so.2 ~/myfs/lib64/ld-linux-x86-64.so.2
```

Lets try chroot again:

```bash
sudo chroot ~/myfs /bin/bash
ls
```

It worked, but as you can see, we need to copy across EVERYTHING we care about (some exceptions e.g kill)
Lets pull LS in:

```bash
ldd /bin/ls
cp /bin/ls ~/myfs/bin
cp /lib/x86_64-linux-gnu/libselinux.so.1 ~/myfs/lib/x86_64-linux-gnu/libselinux.so.1
cp /lib/x86_64-linux-gnu/libc.so.6 ~/myfs/lib/x86_64-linux-gnu/libc.so.6
cp /lib/x86_64-linux-gnu/libpcre2-8.so.0 ~/myfs/lib/x86_64-linux-gnu/libpcre2-8.so.0
cp /lib64/ld-linux-x86-64.so.2 ~/myfs/lib64/ld-linux-x86-64.so.2
```

Now lets try again:

```bash
sudo chroot ~/myfs /bin/bash
ls
```

Hooray it works!.

Lets inspect our process id

```bash
echo $$
```

Interesting - its quite a large number - lets try an expirement:

First - launch our previous node app and grab its PID (in a separate term):

```bash
node index.js
```

in our main term:

```bash
netstat -lp | grep 8000
```

Now lets chroot again, and see if we can interfere with other processes:

```bash
kill 2896
```

Our other term just showed our process was killed.

Not great - so chroot only provides file system isolation AND its quite tedious to work with.

For listeners, im hoping the above is obvious that its not an ideal solution for shared hosting/virtualization when an indvidual process could kill other processes.

Note - had i wanted to, we could have used chroot with our node server/process but probably too fiddly/too many deps to copy manually.

It's also worth mentioning a few other points:

1. its possible for a process to break out of its chroot jail - google if you are interested
2. Its possible for a chrooted process to still access host network processes given the right tools are available.

Had i copied the dependencies for curl across, i could have also proved that the chrooted environment, can still access port 8000 on the host. Too many deps however!
