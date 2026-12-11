# Product Specification — The Brain That Lies: When Attention, Vision and Action Diverge

## Users & Operating Context
- **Presenters:** Neurology / General Medicine symposium speakers delivering a 10-minute talk (+ 5-minute discussion).
- **Audience:** Medical students, residents, and faculty seated 5–20 m from a lecture-hall projector (`1920×1080` or `1366×768`).
- **Environment:** Offline static web app (`dist/` with `./` relative base) runnable from a local server, USB stick, or static host. Zero runtime network calls.

## Purpose
Demonstrate live, in 3D, how spatial attention, conscious visual experience, and voluntary motor control can dissociate across three neurological syndromes—**Hemispatial Neglect**, **Blindsight**, and **Alien Hand Syndrome**—following a conceptual opening on **Inattentional Blindness** and concluding with a **Clinical Synthesis**.

## Core Principles
1. **The deck leads, the app demonstrates:** Screen order (1–5), terminology, and timing follow the symposium abstract.
2. **Two-way specimen ↔ simulation link:** Selecting an anatomical region highlights it in 3D and triggers its clinical behaviour; selecting a syndrome or variant highlights the implicated lesion and spared pathways.
3. **Honest content:** Every procedural simulation (cancellation task, forced-choice blindsight, bimanual conflict, perception–action curves) is explicitly badged **Simulated** on screen.
4. **Approved references only:** Only the 5 references in the symposium abstract are cited in-app and in `SourcesModal`.
