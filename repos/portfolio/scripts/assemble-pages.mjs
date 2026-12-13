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
