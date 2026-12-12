import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const TMP_OUT = path.join(ROOT, 'node_modules/.cache/test-simulations-bundle.mjs');

async function main() {
  fs.mkdirSync(path.dirname(TMP_OUT), { recursive: true });
  await build({
    stdin: {
      contents: `
        export { evaluateSimulation } from './src/engine/clipBuilder.ts';
        export { CONDITIONS } from './src/data/conditions.ts';
        export { BRAIN_REGIONS } from './src/data/regions.ts';
      `,
      resolveDir: ROOT,
      loader: 'ts',
    },
    outfile: TMP_OUT,
    bundle: true,
    platform: 'node',
    format: 'esm',
  });

  const { evaluateSimulation, CONDITIONS, BRAIN_REGIONS } = await import(
    pathToFileURL(TMP_OUT).href
  );
  const manifest = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'public/models/manifest.json'), 'utf8'),
  );
  const validMeshes = new Set(manifest.nodes.map((n) => n.name));

  let passed = 0;
  function assert(cond, msg) {
    if (!cond) {
      throw new Error(`FAIL: ${msg}`);
    }
    passed++;
    console.log(`[PASS] ${msg}`);
  }

  // 1. Condition mappings & brain region integrity
  assert(
    CONDITIONS['healthy-baseline'].affectedRegions.length === 0,
    'Normal Brain has zero affected regions',
  );
  for (const condId of [
    'parietal-disengagement',
    'hemispatial-neglect',
    'homonymous-hemianopia',
    'blindsight',
    'alien-hand-callosal',
    'alien-hand-frontal',
    'alien-hand-posterior',
  ]) {
    const cond = CONDITIONS[condId];
    assert(cond.affectedRegions.length > 0, `${condId} maps to >= 1 affected region`);
    for (const rId of [...cond.affectedRegions, ...cond.sparedRegions]) {
      const reg = BRAIN_REGIONS[rId];
      assert(Boolean(reg), `${condId} references valid region ${rId}`);
      for (const m of reg.meshNames) {
        assert(validMeshes.has(m), `${rId} mesh "${m}" exists in manifest.json`);
      }
    }
  }

  // 2. Deterministic frame generation
  const pA = evaluateSimulation('parietal-disengagement', 0.4, 0);
  const pB = evaluateSimulation('parietal-disengagement', 0.4, 0);
  assert(JSON.stringify(pA) === JSON.stringify(pB), 'evaluateSimulation is deterministic');

  // 3. Section 01: Attention shift timing (Normal shifts promptly at t=0.35 (s=2.8); Lesion still waiting on right)
  const attNormalAt28 = evaluateSimulation('healthy-baseline', 2.8 / 8).attention;
  const attLesionAt28 = evaluateSimulation('parietal-disengagement', 2.8 / 8).attention;
  assert(!attNormalAt28.isWaiting, '01 Normal Brain shifts promptly after left cue (s=2.8)');
  assert(attLesionAt28.isWaiting && attLesionAt28.outputLabel === 'DELAYED', '01 Brain Lesion delays disengagement at s=2.8');

  // 4. Section 02: Neglect vs Normal vs Hemianopia
  const negNormalEnd = evaluateSimulation('healthy-baseline', 0.92).neglect16;
  const negLesionEnd = evaluateSimulation('hemispatial-neglect', 0.92).neglect16;
  const hemianopiaEnd = evaluateSimulation('homonymous-hemianopia', 0.92).neglect16;
  assert(negNormalEnd.markedCount === 16 && negNormalEnd.missedRevealOpacity === 0, '02 Normal Brain marks 16/16 targets with no omissions');
  assert(negLesionEnd.markedCount === 8 && negLesionEnd.missedRevealOpacity > 0.8, '02 Hemispatial Neglect marks 8/16 and reveals omitted left targets');
  assert(hemianopiaEnd.showHemianopiaField && hemianopiaEnd.markedCount === 16, '02 Hemianopia shows left field cut yet compensates to mark 16/16');

  // 5. Section 03: Blindsight vs Normal
  const bsNormalMid = evaluateSimulation('healthy-baseline', 2.4 / 7, 0).blindsightMotion;
  const bsLesionMid = evaluateSimulation('blindsight', 2.4 / 7, 0).blindsightMotion;
  const bsLesionResp = evaluateSimulation('blindsight', 5.2 / 7, 1).blindsightMotion;
  assert(!bsNormalMid.mainRouteBroken && bsNormalMid.pulse1Progress > 0.6, '03 Normal Brain primary LGN->V1 route is intact');
  assert(bsLesionMid.mainRouteBroken && bsLesionMid.pulse1Progress <= 0.57 && bsLesionMid.pulse2Progress > 0.6, '03 Blindsight interrupts V1 route while LGN->hMT+ bypass pulse completes');
  assert(bsLesionResp.awarenessText === 'Not reported' && bsLesionResp.responseText.includes('Direction guessed'), '03 Blindsight reports no awareness with forced direction guess');

  // 6. Section 04: Alien Hand Normal vs Callosal vs Frontal vs Posterior
  const ahNormFastened = evaluateSimulation('healthy-baseline', 2.0 / 8).motorAction;
  const ahNormEnd = evaluateSimulation('healthy-baseline', 6.0 / 8).motorAction;
  assert(ahNormFastened.buttonClosed > 0.4 && ahNormEnd.buttonClosed === 1, '04 Normal Brain fastens button and keeps it fastened');

  const ahCalFastened = evaluateSimulation('alien-hand-callosal', 2.5 / 8).motorAction;
  const ahCalUndone = evaluateSimulation('alien-hand-callosal', 5.2 / 8).motorAction;
  assert(ahCalFastened.buttonClosed > 0.9, '04 Callosal variant fastens button first (t=2.5s)');
  assert(ahCalUndone.buttonClosed < 0.05 && ahCalUndone.leftLabel === 'Unfastening' || ahCalUndone.leftLabel === 'Releasing', '04 Callosal variant reverses button back to open (t=5.2s)');

  const ahFrontal = evaluateSimulation('alien-hand-frontal', 3.0 / 8).motorAction;
  const ahPosterior = evaluateSimulation('alien-hand-posterior', 3.5 / 8).motorAction;
  assert(ahFrontal.variant === 'frontal' && ahFrontal.graspHeld, '04 Frontal variant exhibits forced grasp hold');
  assert(ahPosterior.variant === 'posterior' && ahPosterior.levitationOffsetY > 40, '04 Posterior variant exhibits limb levitation');

  console.log(`\nAll ${passed} simulation assertions PASSED.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
