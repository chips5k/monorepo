# Linux - Everything is a file

Grab the PID of our terminal session

```bash
echo $$
```

Inspect the files associated with this

```bash
ls /proc/$$
```

Look at the file descriptors attached to this process

```bash
ls -la /proc/$$/fd
```

We can see `stdin(0)`, `stdout(1)`, `stderr(2)` are all pointing to a device file in `pts`. We also have 255 which is used by bash for internal tty control in the case of the others becoming blocked.

`pts` stands for pseudo termial device.

If i login to the main entrypoint for our system, we will see i get mapped to a tty device instead.

In general - `PTS` is for virtualized `ttys`, anything from ssh connections, to your gui terminal applications.
Whereas `TTYs` represent physical devices connected to the system - e.g keyboard and monitor.

Lets verify we are in fact using this device:

```bash
tty
```

It matches!

lets also verify the type of file it is:

```
file /dev/pts/0
```

Special character file - as mentioned earlier.

now lets experiment with manipulating these files from a separate terminal.

In a separate terminal (side by side) - First prove we have been assigned a different process and pts:

```bash
tty
echo $$
ls -la /proc/1722/fd
```

Send something to our first terminal

```bash
echo "Hi from $(tty)" > /dev/pts/0
top > /dev/pts/0
```

If we look at our first terminal, we should see it has output both the greeting, and then the contents of the top command.

One last thing - lets look at some interesting device files:

```bash
ls -la /dev/std*
```

Interestingly, what we think are primary std* devices, actually dynamically link to whatever the calling process currently is.

If we run the following:

```bash
ls -la /proc/self
```

We notice this in fact points to another process entirely.

the reason for this, is that the /proc/self folder is related to the calling process. E.g if we run it again, or with a different command we get different process ids.

```bash
ls -la /proc/self
```

Interesting, but not super useful to us, and kinda confusing. but it does illustrate its possible to tweak the environment based on a calling process. Something we will touch on further with chroot/namespaces.

# Linux - everything is sort of a file...

To demonstrate where things get blurry, we can look at sockets - the ones used for network and IPC.

For this i've created a basic node express app:

```bash
cat site/index.js
```

Start this server:

```bash
node site/index.js
```

In a separate terminal, look up the process:

```bash
netstat -lp | grep 8000
```

alternatively, the following gives both process and file descriptor

```bash
ss -lp | grep 8000
```

List the file descriptors for this process (the fd above should match something pointing to a socket e.g 18 here):

```bash
ls -la /proc/1635/fd
```

We can also list open file descriptors for our process with the following:

```bash
lsof -i -a -p 1635
```

Here the "Device" column maps to the file descriptor "18" "socket:[22485]"

For curiosity sake, lets try sending something to the stdout of this process:

```bash
echo "Hi from $$" > 1
```

In our running server terminal, we should see this output.

Lets try this with the socket itself:

```bash
echo "Questionable request" > 18
```

the above error shows up because sockets require the use of syscalls such as open(), send() etc... hence they are a bit of a special use case.

Also many of you probably noticed these files are all links/symbolic links, to confirm this, we can run:

```bash
file 18
18: symbolic link to socket:[19440]
```

here 19440 is the inode number for the socket.

We can try something a little different however, using the NC (Netcat) tool:

first establish a simple server that responds with 200 ok:

```bash
echo "HTTP/1.1 200 OK \n\n test" | nc -lk  8000
```

Next confirm we can access it:

```bash
curl localhost:8000 -v
```

Next lets find this process:

```bash
netstat -lp | grep 8000
```

list out the process dir:

```bash
ls -la /proc/2102/fd
```

We can see this is also creating an underlying socket file descriptor.

We can also see that a pipe file is created, this represents the piping of our echo command into the nc command above.

Up until this point we have been dealing with "internet sockets" which map to an ip + port combination. We can also use UNIX Domain sockets, which are for IPC/Local communication via file descriptors.

First establish a listener for a socket file using nc

```bash
nc -Ulk mysocket.sock
```

Check its file type:

In a separate terminal, first inspect the file type:

```bash
ls -la mysocket.sock
file mysocket.sock
```

This illustrates it is indeed a socket.

Now create a client connection to it.

```bash
nc -U mysocket.sock
```

Once you have this running, try entering some text and hitting enter in either terminal - you should see it turn up on either end.

While this is still running - lets inspect the file processes

```bash
lsof | grep mysock
ps -aux | grep mysock
```

Inspect the file descriptors:

```bash
ls -la /proc/2122/fd
```

try closing the client and then relist the files

```bash
ls -la /proc/2122/fd
```

We can see one of the socket files goes away.

Another example to show how redirection impacts things

Redirect stdout:

```bash
nc -Ulk mysocket.sock > server.txt
```

and the client:

```bash
nc -U mysocket.sock > client.txt
```

Find the processes:

```bash
top -bc -n 1 | grep mysocket
```

check the server fds:

```bash
ls -la /proc/2526/fd
```

We can see here that our stdout is redirected to a named file.

note socket:[26062] is the listening socket and socket:[26063] exists when a connection is present

And lets also check the client fds:

```bash
ls -la /proc/2527/fd
```

Sockets and pipes get a little bit murky, but ultimately they represent files that can be interacted with via sys calls such as open, send etc....
