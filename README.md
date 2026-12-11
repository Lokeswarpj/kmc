# The Brain That Lies: When Attention, Vision and Action Diverge

**Symposium 3D Companion** — An offline, projector-first static 3D web application built for a 10-minute General Medicine / Neurology symposium presentation.

## Screens (in Deck Order)
1. **1. Opening (1 min) — Attention Without Awareness:** Healthy-observer inattentional blindness vs. full attention baseline (`[1]`).
2. **2. Neglect (2 min) — Hemispatial Neglect:** Right-hemisphere VAN/DAN lesion vs. homonymous hemianopia comparator, linked two-way with a 3D plate/cancellation simulation (`[2]`).
3. **3. Blindsight (2 min) — Vision Without Awareness:** Primary visual cortex (V1) lesion with spared LGN → hMT+ pathway cutaway and 3D forced-choice simulation (`[3, 4]`).
4. **4. Alien Hand (2 min) — Alien Hand Syndrome:** Callosal (intermanual conflict), frontal (forced grasping), and posterior (limb levitation) variants (`[5]`).
5. **5. Synthesis (3 min) — Clinical Synthesis:** Side-by-side healthy vs. syndrome 3D brains, bedside tests/investigations, and audience matching reveal.

## Keyboard Shortcuts
- `1` – `5`: Switch between symposium screens
- `Space`: Play / Pause simulation
- `Left` / `Right` Arrow: Scrub Perception–Action Cycle timeline

## Running Offline
1. Build the static bundle: `npm run build`
2. Serve `dist/` from any local static server (`npm run preview`) or copy `dist/` onto a USB stick (`base: './'` is configured).

## Verification Scripts
- `npm run check:meshes`: Verifies all 3D region mesh IDs exist in `public/models/manifest.json`.
- `npm run validate:neuro`: Evaluates all simulated conditions against clinical expectations and writes `docs/neuro-validation.html`.

## Replacing Simulated Data with Real Recordings
Replace `src/data/referenceCurves.json` and `evaluateSimulation` in `src/engine/clipBuilder.ts` with recorded eye-tracking, perimetry, or kinematic time-series normalized to `[0, 1]` over the cycle, and remove the `"Simulated"` badge in `SimulationCanvas.tsx` and `TraceStrip`.
