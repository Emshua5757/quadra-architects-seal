# THE ARCHITECT'S SEAL: QUADRA

An interactive 2D geometry game and parametric CAD drafting experience built for **my brother's Grade 9 Geometry activity** (aligned with Philippine DepEd Grade 9 Mathematics competencies: `G9-Q2-MG-06`, `07`, `08`, `10`, and `11`).

> *"Every arch, truss, and keystone in Quadra rests upon four vertices. Break the constraint, and the stone forgets its shape."*

---

## Play Now

- **Play Online (GitHub Pages):** https://emshua5757.github.io/quadra-architects-seal/
- **Play Offline:** Download or clone this repository and double-click `index.html` in any modern web browser (Chrome, Edge, Firefox, or Safari) — no installation or build step required.

---

## Activity Overview & Stages

In **Quadra**, you step into the role of an apprentice in the Grand Drafting Guild guided by **Master Artificer Vero** to restore the fractured Master Seal through hands-on geometric constraints, live measurement inspection, and calibration puzzles:

1. **Prologue — The Unbound Linkage:** Explore an unconstrained quadrilateral (`FREE_QUAD`) and observe structural instability while the interior angle sum stays locked at `360°`.
2. **Act I — The Aqueduct Gate (Parallelogram):** Discover and verify the **5 Core Properties** of a parallelogram.
3. **Act II — The Clocktower Frame (Rectangle):** Lock `90°` corners and prove diagonal congruence (`AC = BD`).
4. **Act III — The Tension Truss (Rhombus):** Lock 4 congruent sides and inspect perpendicular diagonals (`AC ⊥ BD`) and corner angle bisectors.
5. **Act IV — The Keystone Core (Square):** Combine right angles and equal sides to activate all 10 quadrilateral properties.
6. **Act V-A — The Viaduct Span (Trapezoid & Isosceles Trapezoid):** Apply the exclusive DepEd trapezoid definition and verify the **Midsegment Theorem** (`MN = (AB + DC) / 2`).
7. **Act V-B — The Wind-Vane Outpost (Kite):** Inspect reflection symmetry across axis `AC`, perpendicular diagonals, and single-diagonal bisection.
8. **Finale — The Tree of Lineage:** Assemble all 7 forged sigils on a node-graph hierarchy, solve *Always / Sometimes / Never* logic conduits, and classify minimal-constraint mystery blueprints.
9. **Free-Draw CAD Sandbox:** Experiment freely with all 8 parametric constraint states.

---

## Controls & Features

- **Drag Vertices (`A`, `B`, `C`, `D`):** Click/tap and drag handles directly on the 2D CAD canvas (supports both mouse and touch).
- **Fullscreen Toggle:** Click the `⛶` icon (bottom-right of Title Screen or top-right HUD), toggle it inside **Settings**, or press **`F`** on your keyboard.
- **Chapter Select:** Open **Settings** on the Title Screen (or click `☰` in the top-left HUD) to jump directly to any Act, the Finale, or the Free-Draw Sandbox.
- **Property Codex:** Click **PROPERTY CODEX** in the top-right HUD anytime to review unlocked DepEd Grade 9 theorems and formulas.

---

## Project Structure

```text
├── index.html          # Main single-page application
├── styles.css          # Dark-mode CAD & ornate Title Screen styling
├── assets/
│   ├── title-bg.jpg    # Layered clockwork sky-city background artwork
│   └── title-logo.png  # Standalone transparent QUADRA title emblem
└── js/
    ├── config.js       # Centralized stage, dialogue, puzzle & taxonomy config
    ├── mathSolver.js   # Deterministic 8-state parametric 2D constraint engine
    ├── canvasRenderer.js # 60 FPS CAD grid, geometric notations & dust motes
    ├── nodeGraph.js    # Blender-style Bezier lineage tree for the Finale
    ├── audio.js        # Procedural Web Audio API sound synthesizer
    └── app.js          # UI state machine, telemetry & fullscreen controller
```
