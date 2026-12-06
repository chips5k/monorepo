## Containers - exploration

Lets take a look at a sample i've already setup (browse and view the site-express dir)

```bash
ls -la /site-express
cat /site-express Dockerfile
docker run -it -p 3000:3000 site-express
```

In another terminal

```bash
curl localhost:3000
```

Fairly straight forward, looking at the docker file you can see i've specified multiple steps, including an initial copy of package.json followed by an install.

Many of you probably know the reason, but for those that don't

- each of these commands results in an intermediate docker layer being created.
- when building the image, its possible to reuse existing layers if nothing has changed - cache.
- if anything changes in the fs that affects a layer, its cache and all the following layers are broken and rebuilt.
- Likewise if the dockerfile is modified, the whole cache is wiped

Reading about it is one thing, but seeing it is even more interesting... lets take a look:

First lets ensure we have an up to date build/tag:

```bash
docker build -t site-express:latest .
```

Next lets export the docker image and explore what it contains:

```bash
docker save -o image-extract.tar site-express:latest
mkdir image-extract
tar -xvf image-extract.tar -C image-extract/
for file in `find -name layer.tar`; do
       dname=$(dirname "${file}")
       echo $dname
       mkdir -p "${dname}/extract" && tar xvf "${file}" -C "${dname}/extract"
done
```

Now that we've extracted everything, lets explore it:

- Use vscode ssh session to work through directories and explain whats going on.

Looking at this output, its not terribly useful since each layer is just a delta.

lets grab the final product by exporting from a container:

```bash
docker run -d site-express
docker export 260ff > container-extract.tar
docker stop 7f94
mkdir container-extract
tar -xvf container-extract.tar -C container-extract/
```

Next lets try emulating a container with chroot

```bash
sudo chroot container-extract/ /bin/bash
cd /app
ls
npm start
```

in another terminal:

```bash
curl localhost:3000
```

Yay fake pretend containers!

As mentioned before this doesnt achieve any kind of isolation aside a very basic filesystem level.
