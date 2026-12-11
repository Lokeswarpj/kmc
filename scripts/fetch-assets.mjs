import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const ASSETS = [
  {
    name: 'brain.glb',
    url: 'https://raw.githubusercontent.com/itayinbarr/brainproject/main/brain-atlas/models/brain.glb',
    dest: 'public/models/brain.glb',
    type: 'glb',
    minBytes: 500_000,
    license: 'CC BY-SA 4.0 (Z-Anatomy / itayinbarr/brainproject)',
  },
  {
    name: 'brain-manifest.json',
    url: 'https://raw.githubusercontent.com/itayinbarr/brainproject/main/brain-atlas/models/manifest.json',
    dest: 'public/models/manifest.json',
    type: 'json',
    minBytes: 1_000,
    license: 'CC BY-SA 4.0 (Z-Anatomy / itayinbarr/brainproject)',
  },
  {
    name: 'Manrope-500.woff2',
    url: 'https://cdn.jsdelivr.net/npm/@fontsource/manrope@5.1.0/files/manrope-latin-500-normal.woff2',
    dest: 'public/fonts/manrope-500.woff2',
    type: 'font',
    minBytes: 5_000,
    license: 'SIL Open Font License 1.1',
  },
  {
    name: 'Manrope-600.woff2',
    url: 'https://cdn.jsdelivr.net/npm/@fontsource/manrope@5.1.0/files/manrope-latin-600-normal.woff2',
    dest: 'public/fonts/manrope-600.woff2',
    type: 'font',
    minBytes: 5_000,
    license: 'SIL Open Font License 1.1',
  },
  {
    name: 'Manrope-700.woff2',
    url: 'https://cdn.jsdelivr.net/npm/@fontsource/manrope@5.1.0/files/manrope-latin-700-normal.woff2',
    dest: 'public/fonts/manrope-700.woff2',
    type: 'font',
    minBytes: 5_000,
    license: 'SIL Open Font License 1.1',
  },
  {
    name: 'IBMPlexMono-400.woff2',
    url: 'https://cdn.jsdelivr.net/npm/@fontsource/ibm-plex-mono@5.1.0/files/ibm-plex-mono-latin-400-normal.woff2',
    dest: 'public/fonts/ibm-plex-mono-400.woff2',
    type: 'font',
    minBytes: 5_000,
    license: 'SIL Open Font License 1.1',
  },
  {
    name: 'IBMPlexMono-600.woff2',
    url: 'https://cdn.jsdelivr.net/npm/@fontsource/ibm-plex-mono@5.1.0/files/ibm-plex-mono-latin-600-normal.woff2',
    dest: 'public/fonts/ibm-plex-mono-600.woff2',
    type: 'font',
    minBytes: 5_000,
    license: 'SIL Open Font License 1.1',
  },
  {
    name: 'Inter-400.woff2',
    url: 'https://cdn.jsdelivr.net/npm/@fontsource/inter@5.1.0/files/inter-latin-400-normal.woff2',
    dest: 'public/fonts/inter-400.woff2',
    type: 'font',
    minBytes: 5_000,
    license: 'SIL Open Font License 1.1',
  },
  {
    name: 'Inter-600.woff2',
    url: 'https://cdn.jsdelivr.net/npm/@fontsource/inter@5.1.0/files/inter-latin-600-normal.woff2',
    dest: 'public/fonts/inter-600.woff2',
    type: 'font',
    minBytes: 5_000,
    license: 'SIL Open Font License 1.1',
  },
  {
    name: 'Inter-700.woff2',
    url: 'https://cdn.jsdelivr.net/npm/@fontsource/inter@5.1.0/files/inter-latin-700-normal.woff2',
    dest: 'public/fonts/inter-700.woff2',
    type: 'font',
    minBytes: 5_000,
    license: 'SIL Open Font License 1.1',
  },
];

function isValidAsset(filePath, asset) {
  if (!fs.existsSync(filePath)) return false;
  const stat = fs.statSync(filePath);
  if (stat.size < asset.minBytes) return false;
  const buf = fs.readFileSync(filePath);
  if (asset.type === 'glb') {
    return buf.subarray(0, 4).toString('ascii') === 'glTF';
  }
  if (asset.type === 'json') {
    try {
      JSON.parse(buf.toString('utf8'));
      return true;
    } catch {
      return false;
    }
  }
  return true;
}

async function fetchOne(asset) {
  const destPath = path.join(ROOT, asset.dest);
  fs.mkdirSync(path.dirname(destPath), { recursive: true });

  if (isValidAsset(destPath, asset)) {
    const kb = (fs.statSync(destPath).size / 1024).toFixed(1);
    console.log(`[skip] ${asset.name} (${kb} KB) — ${asset.license}`);
    return;
  }

  console.log(`[fetch] ${asset.name} <- ${asset.url}`);
  const res = await fetch(asset.url);
  if (!res.ok) {
    throw new Error(`Failed to fetch ${asset.name}: HTTP ${res.status}`);
  }
  const ab = await res.arrayBuffer();
  const buf = Buffer.from(ab);
  if (buf.length < asset.minBytes) {
    throw new Error(`${asset.name} too small (${buf.length} < ${asset.minBytes} bytes)`);
  }
  if (asset.type === 'glb' && buf.subarray(0, 4).toString('ascii') !== 'glTF') {
    throw new Error(`${asset.name} is not a valid GLB (missing glTF magic bytes)`);
  }
  if (asset.type === 'json') {
    JSON.parse(buf.toString('utf8'));
  }

  fs.writeFileSync(destPath, buf);
  const kb = (buf.length / 1024).toFixed(1);
  console.log(`[ok]   ${asset.name} (${kb} KB) — ${asset.license}`);
}

function copyDraco() {
  const srcDir = path.join(ROOT, 'node_modules/three/examples/jsm/libs/draco/gltf');
  const destDir = path.join(ROOT, 'public/draco');
  if (!fs.existsSync(srcDir)) {
    throw new Error(`Draco source directory not found: ${srcDir}. Run npm install first.`);
  }
  fs.mkdirSync(destDir, { recursive: true });
  for (const file of ['draco_decoder.js', 'draco_decoder.wasm', 'draco_wasm_wrapper.js']) {
    const src = path.join(srcDir, file);
    const dst = path.join(destDir, file);
    fs.copyFileSync(src, dst);
    console.log(`[draco] copied ${file}`);
  }
}

async function main() {
  for (const asset of ASSETS) {
    await fetchOne(asset);
  }
  copyDraco();
  console.log('All assets and Draco decoders ready.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
