# Assets & Licenses

| Asset | Source | License | Usage in App |
|---|---|---|---|
| `brain.glb` & `manifest.json` | [itayinbarr/brainproject](https://github.com/itayinbarr/brainproject) (derived from Z-Anatomy / BodyParts3D) | CC BY-SA 4.0 | Segmented 3D human brain anatomy for cortical, subcortical, and callosal region highlighting |
| Three.js Draco Decoders (`public/draco/`) | `three` (`examples/jsm/libs/draco/gltf/`) | Apache-2.0 | Offline Draco mesh decompression for `brain.glb` |
| `Space Grotesk` (600, 700) | `@fontsource/space-grotesk` | SIL OFL 1.1 | Display headings and large numeric readouts |
| `Inter` (400, 600, 700) | `@fontsource/inter` | SIL OFL 1.1 | Body copy, labels, and tables |
| Procedural 3D Simulations (Plate/Cancellation, Forced-Choice Visual Field, Bimanual Buttoning/Grasping/Levitation) | Built in-app via Three.js (`src/engine/clipBuilder.ts`) | MIT (Project Code) | Explicitly labelled **Simulated** on screen; illustrates clinical phenomena |
