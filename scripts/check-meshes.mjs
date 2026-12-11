import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const manifest = JSON.parse(
  fs.readFileSync(path.join(ROOT, 'public/models/manifest.json'), 'utf8'),
);
const validNames = new Set(manifest.nodes.map((n) => n.name));

const regionsSrc = fs.readFileSync(path.join(ROOT, 'src/data/regions.ts'), 'utf8');
const meshArrayMatches = [...regionsSrc.matchAll(/meshNames:\s*\[([^\]]+)\]/g)];

const referenced = [];
for (const m of meshArrayMatches) {
  const strings = [...m[1].matchAll(/'([^']+)'/g)].map((s) => s[1]);
  referenced.push(...strings);
}

const missing = referenced.filter((name) => !validNames.has(name));
console.log(`Checked ${referenced.length} mesh references against ${validNames.size} manifest nodes.`);
if (missing.length > 0) {
  console.error('MISSING MESHES:', missing);
  process.exit(1);
}
console.log('OK: 0 missing mesh references.');
