import fs from 'node:fs';
import path from 'node:path';

const rootDir = path.resolve(import.meta.dirname, '..');
const outFile = path.join(rootDir, 'repos/portfolio/src/generated/catalog.json');
const SKIP_DIRS = new Set(['.git', 'node_modules', 'dist', 'build', '_site', '.moon']);

function findShowcaseFiles(dir, results = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP_DIRS.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      findShowcaseFiles(full, results);
    } else if (entry.name === 'showcase.json') {
      results.push(full);
    }
  }
  return results;
}

const files = findShowcaseFiles(rootDir).sort();
const items = files.map((file) => JSON.parse(fs.readFileSync(file, 'utf8')));

items.sort(
  (a, b) =>
    Number(Boolean(b.featured)) - Number(Boolean(a.featured)) || a.title.localeCompare(b.title),
);

fs.mkdirSync(path.dirname(outFile), { recursive: true });
fs.writeFileSync(outFile, JSON.stringify(items, null, 2) + '\n');
console.log(`Generated ${outFile} with ${items.length} projects.`);
