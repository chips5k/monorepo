# Portfolio

My portfolio site, live at [chips5k.github.io/monorepo](https://chips5k.github.io/monorepo/). React + Vite, deployed to GitHub Pages by the root workflow `pages.yml`.

## Running it

```bash
moon run portfolio:dev    # regenerate the catalog, start the Vite dev server
moon run portfolio:build # regenerate the catalog, build dist/
```

Both regenerate `src/generated/catalog.json` first. To regenerate it on its own:

```bash
node scripts/generate-catalog.mjs
```

## The catalog

The site lists projects from `src/generated/catalog.json` (generated, committed). `scripts/generate-catalog.mjs` builds it by scanning the whole monorepo for `showcase.json` files, with `featured` entries sorted first.

## Listing a project

Drop a `showcase.json` in the project folder:

```json
{
  "id": "my-project",
  "title": "My Project",
  "summary": "Short one-line description.",
  "stack": ["TypeScript", "React"],
  "demoUrl": "/demos/my-project/",
  "featured": false,
  "repoPath": "repos/my-category/my-project"
}
```

- `repoPath` is the project folder path from the repo root.
- The site section/category is derived from the folder (`repos/<category>/<project>/`); there is no per-project category field.
- `demoUrl` is optional. When set, `scripts/assemble-pages.mjs` looks for a `dist/`, `build/`, `react-client/build/`, or `index.html` in that folder and copies it to `_site/demos/<slug>/` at deploy time, so the demo is live on the Pages site.

## Deployment

On every push to `main`, `pages.yml` runs `moon run portfolio:assemble`, which builds the portfolio plus every catalogued demo with a build task, merges them into `_site/`, and publishes it to GitHub Pages. Adding a demo? Give the project a `build` moon task and list it in the `assemble` deps (see `moon.yml`).
