import fs from 'node:fs';
import path from 'node:path';

const rootDir = path.resolve(import.meta.dirname, '../../..');
const siteDir = path.join(rootDir, '_site');
const portfolioDist = path.join(rootDir, 'repos/portfolio/dist');
const catalogFile = path.join(rootDir, 'repos/portfolio/src/generated/catalog.json');

fs.rmSync(siteDir, { recursive: true, force: true });
fs.mkdirSync(siteDir, { recursive: true });

if (fs.existsSync(portfolioDist)) {
  fs.cpSync(portfolioDist, siteDir, { recursive: true });
} else {
  throw new Error('repos/portfolio/dist not found. Run portfolio build first.');
}

fs.writeFileSync(path.join(siteDir, '.nojekyll'), '');

// GitHub Pages serves this for any 404 under the site. Demo sub-routes
// (e.g. imagene-web's client-side routes) get bounced back into their demo's
// index.html, where the demo's own ghspa.js replays the path; anything else
// falls back to the site root.
const NOT_FOUND_HTML = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>Redirecting...</title>
    <script>
      (function (l) {
        // Root host (bare domain): first path segment is the demo mount.
        // Project host (/repo-name/): first segment is the repo prefix.
        var seg = l.pathname.split('/')[1];
        var repo = seg === 'demos' ? '' : '/' + seg;
        var demo = l.pathname.match(new RegExp('^' + repo + '/demos/([^/]+)/'));
        if (!demo) {
          l.replace(l.protocol + '//' + l.hostname + (l.port ? ':' + l.port : '') + repo + '/');
          return;
        }
        l.replace(
          l.protocol +
            '//' +
            l.hostname +
            (l.port ? ':' + l.port : '') +
            repo +
            '/demos/' +
            demo[1] +
            '/?p=' +
            l.pathname.replace(/&/g, '~and~').replace(repo, '') +
            (l.search ? '&q=' + l.search.slice(1).replace(/&/g, '~and~') : '') +
            l.hash
        );
      })(window.location);
    </script>
  </head>
  <body></body>
</html>
`;
fs.writeFileSync(path.join(siteDir, '404.html'), NOT_FOUND_HTML);

const catalog = JSON.parse(fs.readFileSync(catalogFile, 'utf8'));
for (const item of catalog) {
  if (!item.demoUrl) continue;
  const projectRoot = path.join(rootDir, item.repoPath);
  const demoSlug = item.demoUrl.replace(/^\/demos\/|\/$/g, '');
  const dest = path.join(siteDir, 'demos', demoSlug);

  const outDir = ['dist', 'build', 'react-client/build']
    .map((d) => path.join(projectRoot, d))
    .find((d) => fs.existsSync(d));

  if (outDir) {
    fs.mkdirSync(dest, { recursive: true });
    fs.cpSync(outDir, dest, { recursive: true });
    console.log(`Copied demo ${item.id} -> _site/demos/${demoSlug}`);
  } else if (fs.existsSync(path.join(projectRoot, 'index.html'))) {
    fs.mkdirSync(dest, { recursive: true });
    fs.cpSync(path.join(projectRoot, 'index.html'), path.join(dest, 'index.html'));
    console.log(`Copied static demo ${item.id} -> _site/demos/${demoSlug}`);
  }
}
