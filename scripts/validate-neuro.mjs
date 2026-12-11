import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const TMP_OUT = path.join(ROOT, 'node_modules/.cache/validate-kinematics.mjs');

async function main() {
  fs.mkdirSync(path.dirname(TMP_OUT), { recursive: true });
  await build({
    entryPoints: [path.join(ROOT, 'src/engine/kinematics.ts')],
    outfile: TMP_OUT,
    bundle: true,
    platform: 'node',
    format: 'esm',
  });

  const { measureConditionCycle } = await import(pathToFileURL(TMP_OUT).href);

  const checks = [];
  const assert = (name, pass, detail) => {
    checks.push({ name, pass, detail });
    const icon = pass ? 'PASS' : 'FAIL';
    console.log(`[${icon}] ${name} — ${detail}`);
  };

  const healthy = measureConditionCycle('healthy-baseline');
  assert(
    'Healthy baseline matches reference curves >= 90%',
    healthy.baselineMatchPct >= 90,
    `match=${healthy.baselineMatchPct}%`,
  );

  const inattentional = measureConditionCycle('inattentional-blindness');
  assert(
    'Inattentional blindness suppresses awareness while preserving sensory drive',
    inattentional.maxAwareness < 0.35 && inattentional.maxSensory > 0.85,
    `maxAwareness=${inattentional.maxAwareness.toFixed(2)}, maxSensory=${inattentional.maxSensory.toFixed(2)}`,
  );

  const neglect = measureConditionCycle('hemispatial-neglect');
  assert(
    'Hemispatial neglect biases scan rightward and omits left targets',
    neglect.minScanAngleRad > 0 && neglect.leftCancelledAtEnd === 0 && neglect.rightCancelledAtEnd === 3,
    `minScan=${neglect.minScanAngleRad.toFixed(2)}, left=${neglect.leftCancelledAtEnd}/3, right=${neglect.rightCancelledAtEnd}/3`,
  );

  const hemianopia = measureConditionCycle('homonymous-hemianopia');
  assert(
    'Homonymous hemianopia compensates by scanning leftward',
    hemianopia.minScanAngleRad < -0.45 && hemianopia.leftCancelledAtEnd === 3,
    `minScan=${hemianopia.minScanAngleRad.toFixed(2)}, left=${hemianopia.leftCancelledAtEnd}/3`,
  );

  const blindsight = measureConditionCycle('blindsight');
  assert(
    'Blindsight dissociates forced-choice accuracy (>75%) from awareness (<12%)',
    blindsight.forcedChoiceAccuracy > 0.75 && blindsight.maxAwareness < 0.12,
    `forcedChoice=${(blindsight.forcedChoiceAccuracy * 100).toFixed(0)}%, maxAwareness=${(blindsight.maxAwareness * 100).toFixed(0)}%`,
  );

  const callosal = measureConditionCycle('alien-hand-callosal');
  assert(
    'Callosal alien hand produces high intermanual conflict',
    callosal.maxConflictScore > 0.8 && callosal.maxAgency < 0.35,
    `conflict=${callosal.maxConflictScore.toFixed(2)}, maxAgency=${callosal.maxAgency.toFixed(2)}`,
  );

  const frontal = measureConditionCycle('alien-hand-frontal');
  assert(
    'Frontal alien hand locks into forced grasp',
    frontal.maxRightHandCurl > 0.9 && frontal.maxAgency < 0.4,
    `curl=${frontal.maxRightHandCurl.toFixed(2)}, maxAgency=${frontal.maxAgency.toFixed(2)}`,
  );

  const posterior = measureConditionCycle('alien-hand-posterior');
  assert(
    'Posterior alien hand exhibits involuntary limb levitation',
    posterior.maxLeftHandY > 0.5 && posterior.maxAgency < 0.4,
    `maxLeftY=${posterior.maxLeftHandY.toFixed(2)}, maxAgency=${posterior.maxAgency.toFixed(2)}`,
  );

  const failed = checks.filter((c) => !c.pass);
  const html = `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><title>Neuro Simulation Validation Report</title>
<style>body{font-family:system-ui,sans-serif;max-width:860px;margin:2rem auto;padding:0 1rem;background:#f4f1ea;color:#16181d}
table{width:100%;border-collapse:collapse;background:#fff;border-radius:8px;overflow:hidden}
th,td{padding:12px 14px;border-bottom:1px solid #e8e3d8;text-align:left}
.pass{color:#0f766e;font-weight:700}.fail{color:#d92d20;font-weight:700}</style>
</head>
<body>
<h1>Symposium 3D Validation Report — The Brain That Lies</h1>
<p>Passed: ${checks.length - failed.length} / ${checks.length}</p>
<table>
<thead><tr><th>Status</th><th>Check</th><th>Measured Output</th></tr></thead>
<tbody>
${checks.map((c) => `<tr><td class="${c.pass ? 'pass' : 'fail'}">${c.pass ? 'PASS' : 'FAIL'}</td><td>${c.name}</td><td>${c.detail}</td></tr>`).join('\n')}
</tbody>
</table>
</body>
</html>`;

  fs.mkdirSync(path.join(ROOT, 'docs'), { recursive: true });
  fs.writeFileSync(path.join(ROOT, 'docs/neuro-validation.html'), html);
  console.log('Wrote docs/neuro-validation.html');

  if (failed.length > 0) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
