---
theme: clinical-editorial-light-stage-dark
tokens:
  ground: "#F4F1EA"
  ground-deep: "#E8E3D8"
  ground-soft: "#FAF8F4"
  paper: "#FFFFFF"
  ink: "#16181D"
  ink-2: "#4A4F5A"
  stage: "#11141A"
  stage-2: "#181D26"
  stage-3: "#222936"
  primary: "#1B365D"
  secondary: "#0F766E"
  secondary-ink: "#5EEAD4"
  accent: "#D92D20"
  accent-glow: "#FF5A4E"
  accent-ink: "#B42318"
  tissue-cortex: "#D9B4A6"
  tissue-white-matter: "#E8DDD5"
  tissue-subcortical: "#C89587"
  tissue-callosum: "#DFC8BA"
  tissue-vessel: "#9E3B3B"
fonts:
  display: "Space Grotesk, system-ui, sans-serif"
  body: "Inter, system-ui, sans-serif"
radii:
  stage: 16
  control: 12
  tag: 10
  band: 6
  pill: 99
spacing:
  row: 18
  column: 22
  gutter: 28
---

# Design System — The Brain That Lies

## Visual Principles
1. **Projector-first clarity:** Light warm editorial ground (`#F4F1EA`) for controls and typography; deep dark stage (`#11141A`) for 3D neurology specimens and simulations.
2. **Flat colour fields:** No gradients, glassmorphism, blur, or glowing chrome. Only the 3D WebGL scene is lit (warm key light + cool rim light).
3. **Semantic colour discipline:**
   - **Accent red (`#D92D20` / `#FF5A4E`) means "affected / lesioned" and nothing else.**
   - **Secondary teal (`#0F766E` / `#5EEAD4`) means "connected / spared pathway / compensating".**
   - Every affected or spared state always carries a second signal (text label, icon, or legend), never colour alone.
4. **Typography:**
   - Display face for one heading per screen (`clamp(40px, 3.3vw, 76px)`) and large numerals only.
   - Body face for all prose (`clamp(18px, 0.72vw + 8px, 22px)`), minimum 18 px at 1366 px wide; labels 16–18 px bold.
   - Tabular numerals (`font-variant-numeric: tabular-nums`) on all readouts and trace percentages.
5. **Zero page scroll on desktop:** Layout fills `100dvh` cleanly at `1920×1080` and `1366×768`. Below `1100px`, collapses to a single column with `62vh` stage and horizontally scrollable tabs.
6. **Focus visibility:** `3px solid` primary outline (`#1B365D` on light, `#5EEAD4` on dark) with `3px` offset.
