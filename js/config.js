/**
 * THE ARCHITECT'S SEAL: QUADRA
 * Centralized Data-Driven Configuration (GAME_CONFIG)
 * ---------------------------------------------------
 * All stage definitions, narrative scripts, DepEd Grade 9 standards,
 * puzzle parameters, node-graph coordinates, and theme tokens live here
 * to enable rapid, bug-free iterative revisions.
 */

window.Quadra = window.Quadra || {};

window.Quadra.GAME_CONFIG = {
  meta: {
    title: "THE ARCHITECT'S SEAL",
    subtitle: "QUADRA // 2D CONSTRAINT & TAXONOMY ENGINE",
    version: "1.1.0",
    standards: ["G9-Q2-MG-06", "G9-Q2-MG-07", "G9-Q2-MG-08", "G9-Q2-MG-10", "G9-Q2-MG-11"],
    numericTolerance: 0.12
  },

  /**
   * Title Screen Assets & Copy (Data-Driven for Easy Revisions)
   */
  titleScreen: {
    bgImage: "assets/title-bg.jpg",
    logoImage: "assets/title-logo.png",
    quoteLine1: "“Every arch, truss, and keystone in Quadra rests upon four vertices.",
    quoteLine2: "Break the constraint, and the stone forgets its shape.”",
    playLabel: "PLAY",
    settingsLabel: "SETTINGS"
  },

  /**
   * Character Dialogue Frame Registry (User-Provided Artwork)
   * Text safe-area percentages measured programmatically from 2986x1280 PNG templates.
   */
  characterDialogueFrames: {
    VERO: {
      name: "Master Vero",
      image: "Story/Characters/Master Vero/Master Vero - Dialogue.png",
      aspectRatio: "2986 / 1280",
      textBounds: { left: "35.5%", right: "6.5%", top: "59%", bottom: "10%" }
    },
    REN: {
      name: "Ren",
      image: "Story/Characters/Ren/Ren - Dialogue.png",
      aspectRatio: "2986 / 1280",
      textBounds: { left: "46.8%", right: "8.2%", top: "47.5%", bottom: "14%" }
    },
    LYRA: {
      name: "Lyra",
      image: "Story/Characters/Lyra/Lyra - Dialogue.png",
      aspectRatio: "2986 / 1280",
      textBounds: { left: "34.5%", right: "8%", top: "48%", bottom: "14%" }
    },
    BRAM: {
      name: "Bram",
      image: "Story/Characters/Bram/Bram - Dialogue.png",
      aspectRatio: "2986 / 1280",
      textBounds: { left: "36.8%", right: "8%", top: "46%", bottom: "14%" }
    },
    VEX: {
      name: "Vex",
      image: "Story/Characters/Vex/Vex - Dialogue.png",
      aspectRatio: "2986 / 1280",
      textBounds: { left: "33.5%", right: "6.8%", top: "46%", bottom: "12%" }
    },
    KAELEN: {
      name: "Kaelen",
      image: "Story/Characters/Kaelen/Kaelen - Dialogue.png",
      aspectRatio: "2986 / 1280",
      textBounds: { left: "50.5%", right: "7.5%", top: "48%", bottom: "12%" }
    }
  },

  /**
   * Intro Cutscene Script (Follows Story/Intro - Cutscene.txt Verbatim)
   * Voice-over MP3 clips mapped 1:1 to Story/Characters/.../Voice Lines/
   */
  introCutscene: {
    voiceOverEnabled: true,
    totalScenes: 5,
    fadeToBlackMs: 850,
    holdBlackMs: 280,
    fadeInMs: 900,
    beats: [
      {
        id: "scene1_1",
        sceneNumber: 1,
        sceneLabel: "QUADRA CITY // THE GOLDEN AGE",
        sceneTitleFont: "assets/ui/fonts/scene-title-01.svg",
        image: "assets/cutscene/scene1-quadra-panorama.jpg",
        motion: "ken-burns-golden",
        vfx: "golden-motes",
        sfx: "scene1",
        speakerType: "NARRATOR",
        speakerLabel: "NARRATOR",
        tone: "warm",
        text: "High above the endless sea of clouds once floated a paradise of brass, stone, and sky—a marvel previously known as Quadra City. For centuries, it stood untouchable, held aloft not by magic, but by pure geometric precision.",
        voiceClip: "Story/Characters/Narrator/Voice Lines/Narrator - 1st line.mp3"
      },
      {
        id: "scene2_1",
        sceneNumber: 2,
        sceneLabel: "THE SKEW // SKY-QUAKE",
        sceneTitleFont: "assets/ui/fonts/scene-title-02.svg",
        image: "assets/cutscene/scene2-the-skew.jpg",
        motion: "ken-burns-skew",
        vfx: "violet-storm",
        sfx: "scene2",
        entryEffect: "skew-impact",
        speakerType: "NARRATOR",
        speakerLabel: "NARRATOR",
        tone: "tense",
        text: "Everything went down the day a mysterious sky-quake tore through the horizon—an event the citizens named The Skew.",
        voiceClip: "Story/Characters/Narrator/Voice Lines/Narrator - 2nd line.mp3"
      },
      {
        id: "scene2_2",
        sceneNumber: 2,
        sceneLabel: "THE SKEW // SKY-QUAKE",
        sceneTitleFont: "assets/ui/fonts/scene-title-02.svg",
        image: "assets/cutscene/scene2-the-skew.jpg",
        keepVisual: true,
        vfx: "violet-storm",
        sfx: "scene2b",
        speakerType: "NARRATOR",
        speakerLabel: "NARRATOR",
        tone: "tense",
        text: "At first, everyone believed it was just a natural disaster. No towers crumbled. Not a single citizen was injured. Everyone breathed a sigh of relief... but little did they know, the damage was far greater than they had imagined.",
        voiceClip: "Story/Characters/Narrator/Voice Lines/Narrator - 3rd line.mp3"
      },
      {
        id: "scene3_1",
        sceneNumber: 3,
        sceneLabel: "THE MASTER SEAL // SHATTERED",
        sceneTitleFont: "assets/ui/fonts/scene-title-03.svg",
        image: "assets/cutscene/scene3-master-seal-shatter.jpg",
        motion: "ken-burns-dive",
        vfx: "sigil-shatter",
        sfx: "scene3",
        entryEffect: "dark-dive",
        speakerType: "NARRATOR",
        speakerLabel: "NARRATOR",
        tone: "ominous",
        text: "Right at the heart of the city lies a towering crystalline tree holding the entire mechanism of Quadra together—known as the Master Seal.",
        voiceClip: "Story/Characters/Narrator/Voice Lines/Narrator - 4th line.mp3"
      },
      {
        id: "scene3_2",
        sceneNumber: 3,
        sceneLabel: "THE MASTER SEAL // SHATTERED",
        sceneTitleFont: "assets/ui/fonts/scene-title-03.svg",
        image: "assets/cutscene/scene3-master-seal-shatter.jpg",
        keepVisual: true,
        vfx: "sigil-shatter-dim",
        speakerType: "NARRATOR",
        speakerLabel: "NARRATOR",
        tone: "ominous",
        text: "The Skew did not strike at random. The Master Seal was the target. With its laws shattered, right angles slumped, bridges began to warp, and Quadra City started to sink into the clouds.",
        voiceClip: "Story/Characters/Narrator/Voice Lines/Narrator - 5th line.mp3"
      },
      {
        id: "scene4_1",
        sceneNumber: 4,
        sceneLabel: "THE ARCHITECTS' GUILD // CALL TO DUTY",
        sceneTitleFont: "assets/ui/fonts/scene-title-04.svg",
        flashImage: "assets/cutscene/scene4a-kaelen-silhouette.jpg",
        flashDurationMs: 1100,
        image: "assets/cutscene/scene4b-guild-blueprint.jpg",
        motion: "ken-burns-blueprint",
        vfx: "holo-blueprint",
        sfx: "scene4",
        entryEffect: "silhouette-to-blueprint",
        speakerType: "NARRATOR",
        speakerLabel: "NARRATOR",
        tone: "inspiring",
        text: "Now, with the senior engineers trapped, the fate of the sky-city rests on a new Apprentice Architect. Alongside Master Vero, Lyra, Bram, and Vex, your mission is clear: repair the failing districts, restore the Master Seal, and uncover the hidden truth behind who—or what—truly triggered The Skew.",
        voiceClip: "Story/Characters/Narrator/Voice Lines/Narrator - 6th line.mp3"
      },
      {
        id: "scene5_1",
        sceneNumber: 5,
        sceneLabel: "GUILD TERMINAL // CREDENTIAL LOCK",
        sceneTitleFont: "assets/ui/fonts/scene-title-05.svg",
        image: "assets/cutscene/scene5-guild-terminal.jpg",
        motion: "ken-burns-terminal",
        vfx: "terminal-wireframe",
        sfx: "scene5",
        entryEffect: "holo-lock",
        speakerType: "CHARACTER",
        characterKey: "VERO",
        speakerLabel: "MASTER VERO",
        tone: "direct",
        text: "Time is running out, Apprentice. Step up to the terminal and register your credentials. Quadra is counting on you.",
        voiceClip: "Story/Characters/Master Vero/Voice Lines/Master Vero - 1st line.mp3"
      }
    ]
  },

  theme: {
    bg: "#121418",
    bgPanel: "#181B22",
    bgElevated: "#1F242E",
    gridMinor: "#171A21",
    gridMajor: "#1E222A",
    gridAxis: "#282E3A",
    cyan: "#38BDF8",
    cyanSoft: "rgba(56, 189, 248, 0.16)",
    gold: "#F59E0B",
    goldSoft: "rgba(245, 158, 11, 0.18)",
    emerald: "#10B981",
    emeraldSoft: "rgba(16, 185, 129, 0.18)",
    crimson: "#EF4444",
    crimsonSoft: "rgba(239, 68, 68, 0.18)",
    violet: "#A78BFA",
    slateText: "#E2E8F0",
    slateMuted: "#94A3B8",
    border: "#2A303C",
    anglePalette: {
      A: "#38BDF8",
      B: "#F59E0B",
      C: "#A78BFA",
      D: "#34D399"
    }
  },

  /**
   * All 8 Parametric Constraint States
   */
  states: {
    FREE_QUAD: {
      id: "FREE_QUAD",
      code: "STATE 0",
      name: "Unconstrained Quadrilateral",
      shortName: "Quadrilateral",
      depedCode: "G9-Q2-MG-06",
      summary: "Four vertices joined by four edges. Interior angles always sum to 360°, but no sides or angles are locked."
    },
    TRAPEZOID: {
      id: "TRAPEZOID",
      code: "STATE 1",
      name: "Trapezoid (Exclusive)",
      shortName: "Trapezoid",
      depedCode: "G9-Q2-MG-10",
      summary: "Exactly ONE pair of opposite sides is parallel (AB ∥ DC, AD ∦ BC)."
    },
    ISO_TRAPEZOID: {
      id: "ISO_TRAPEZOID",
      code: "STATE 2",
      name: "Isosceles Trapezoid",
      shortName: "Isosceles Trapezoid",
      depedCode: "G9-Q2-MG-10",
      summary: "Exclusive trapezoid with congruent non-parallel legs (AD = BC), congruent base angles, and midsegment MN = (AB + DC) / 2."
    },
    PARALLELOGRAM: {
      id: "PARALLELOGRAM",
      code: "STATE 3",
      name: "Parallelogram",
      shortName: "Parallelogram",
      depedCode: "G9-Q2-MG-06",
      summary: "Two pairs of parallel opposite sides. Enforces all 5 Core Properties of parallelograms."
    },
    RECTANGLE: {
      id: "RECTANGLE",
      code: "STATE 4",
      name: "Rectangle",
      shortName: "Rectangle",
      depedCode: "G9-Q2-MG-07",
      summary: "A parallelogram with four 90° right angles and congruent diagonals (AC = BD)."
    },
    RHOMBUS: {
      id: "RHOMBUS",
      code: "STATE 5",
      name: "Rhombus",
      shortName: "Rhombus",
      depedCode: "G9-Q2-MG-07",
      summary: "A parallelogram with four congruent sides, perpendicular diagonals (AC ⊥ BD), and diagonals that bisect opposite angles."
    },
    SQUARE: {
      id: "SQUARE",
      code: "STATE 6",
      name: "Square",
      shortName: "Square",
      depedCode: "G9-Q2-MG-08",
      summary: "Both a rectangle and a rhombus — inherits all 10 quadrilateral properties simultaneously."
    },
    KITE: {
      id: "KITE",
      code: "STATE 7",
      name: "Kite",
      shortName: "Kite",
      depedCode: "G9-Q2-MG-10",
      summary: "Two distinct pairs of congruent adjacent sides (AB = AD, CB = CD), perpendicular diagonals (AC ⊥ BD), and only the short diagonal BD bisected."
    }
  },

  /**
   * Hardware Toggle Definitions for Left Dock
   */
  switches: [
    { id: "onePairParallel", label: "Lock 1 Pair Parallel", sub: "AB ∥ DC (Trapezoid)", icon: "∥1" },
    { id: "equalLegs", label: "Lock Equal Legs", sub: "AD = BC & Midsegment MN", icon: "⏢" },
    { id: "twoPairsParallel", label: "Lock 2 Pairs Parallel", sub: "AB ∥ DC & AD ∥ BC", icon: "∥2" },
    { id: "rightAngles", label: "Lock 90° Corners", sub: "∠A = ∠B = ∠C = ∠D = 90°", icon: "∟" },
    { id: "fourEqualSides", label: "Lock 4 Equal Sides", sub: "AB = BC = CD = DA", icon: "◇" },
    { id: "adjacentEqual", label: "Lock 2 Pairs Adjacent Equal", sub: "AB = AD & CB = CD (Kite)", icon: "◈" },
    { id: "showDiagonals", label: "Show Diagonals & Center E", sub: "Inspect AC, BD & E", icon: "╳" }
  ],

  /**
   * Property Codex Reference Entries (Unlocked progressively)
   */
  codexEntries: [
    {
      id: "QUAD_SUM",
      title: "Quadrilateral Angle Sum",
      standard: "G9-Q2-MG-06",
      stageUnlock: "PROLOGUE",
      formula: "m∠A + m∠B + m∠C + m∠D = 360°",
      desc: "Every simple four-sided polygon has interior angles summing to 360°."
    },
    {
      id: "PARA_5",
      title: "5 Core Properties of a Parallelogram",
      standard: "G9-Q2-MG-06",
      stageUnlock: "STAGE_1_PARALLELOGRAM",
      formula: "AB ∥ DC, AB = DC, ∠A = ∠C, ∠A + ∠B = 180°, AE = EC & BE = ED",
      desc: "Opposite sides are parallel and congruent; opposite angles are congruent; consecutive angles are supplementary; diagonals bisect each other."
    },
    {
      id: "RECT_PROPS",
      title: "Rectangle Theorems",
      standard: "G9-Q2-MG-07",
      stageUnlock: "STAGE_2_RECTANGLE",
      formula: "∠A = ∠B = ∠C = ∠D = 90°  |  AC = BD  |  AE = BE = CE = DE",
      desc: "Inherits all 5 Parallelogram properties plus four right angles and congruent diagonals."
    },
    {
      id: "RHOM_PROPS",
      title: "Rhombus Theorems",
      standard: "G9-Q2-MG-07",
      stageUnlock: "STAGE_3_RHOMBUS",
      formula: "AB = BC = CD = DA  |  AC ⊥ BD (m∠AEB = 90°)  |  AC bisects ∠A & ∠C",
      desc: "Inherits all 5 Parallelogram properties plus four equal sides, perpendicular diagonals, and corner angle bisectors."
    },
    {
      id: "SQUARE_PROPS",
      title: "Square Convergence",
      standard: "G9-Q2-MG-08",
      stageUnlock: "STAGE_4_SQUARE",
      formula: "Perimeter = 4s  |  d = s√2  |  AC = BD  &  AC ⊥ BD",
      desc: "A Square is simultaneously a Parallelogram, Rectangle, and Rhombus — enforcing all 10 properties."
    },
    {
      id: "TRAP_PROPS",
      title: "Exclusive Trapezoid & Midsegment Theorem",
      standard: "G9-Q2-MG-10",
      stageUnlock: "STAGE_5A_ISO_TRAPEZOID",
      formula: "MN ∥ AB ∥ DC  |  MN = (AB + DC) / 2  |  ∠A = ∠B & ∠A + ∠D = 180°",
      desc: "DepEd Exclusive Definition: exactly one pair of parallel sides. In an Isosceles Trapezoid, legs are equal, base angles match, and the midsegment equals the average of the bases."
    },
    {
      id: "KITE_PROPS",
      title: "Kite Symmetry Theorems",
      standard: "G9-Q2-MG-10",
      stageUnlock: "STAGE_5B_KITE",
      formula: "AB = AD, CB = CD  |  AC ⊥ BD  |  BE = ED (only BD bisected)",
      desc: "Two pairs of distinct congruent adjacent sides. The main symmetry diagonal AC is the perpendicular bisector of short diagonal BD."
    },
    {
      id: "TAXONOMY",
      title: "Lineage & Logical Quantifiers",
      standard: "G9-Q2-MG-11",
      stageUnlock: "FINALE_NODE_TREE",
      formula: "Square ⇒ Rhombus (Always) | Rectangle ⇒ Square (Sometimes) | Parallelogram ⇒ Trapezoid (Never)",
      desc: "Child nodes inherit every theorem of their parent nodes. Under the exclusive definition, Trapezoids and Parallelograms are disjoint branches."
    }
  ],

  /**
   * Chapter Select & Progress Order
   */
  chapterOrder: [
    { id: "PROLOGUE", badge: "PROLOGUE", title: "The Unbound Linkage", subtitle: "Unconstrained Quadrilateral" },
    { id: "STAGE_1_PARALLELOGRAM", badge: "ACT I", title: "The Aqueduct Gate", subtitle: "Parallelogram & 5 Core Properties" },
    { id: "STAGE_2_RECTANGLE", badge: "ACT II", title: "The Clocktower Frame", subtitle: "Rectangle & Congruent Diagonals" },
    { id: "STAGE_3_RHOMBUS", badge: "ACT III", title: "The Tension Truss", subtitle: "Rhombus & Perpendicular Bisectors" },
    { id: "STAGE_4_SQUARE", badge: "ACT IV", title: "The Keystone Core", subtitle: "Square Convergence (10 Properties)" },
    { id: "STAGE_5A_ISO_TRAPEZOID", badge: "ACT V-A", title: "The Viaduct Span", subtitle: "Trapezoid & Midsegment Theorem" },
    { id: "STAGE_5B_KITE", badge: "ACT V-B", title: "The Wind-Vane Outpost", subtitle: "Kite Axis & Reflection Symmetry" },
    { id: "FINALE_NODE_TREE", badge: "FINALE", title: "The Tree of Lineage", subtitle: "Taxonomy & Minimal Constraints" }
  ],

  /**
   * Stage-by-Stage Content Configuration
   */
  stages: {
    PROLOGUE: {
      id: "PROLOGUE",
      pipIndex: 0,
      badge: "PROLOGUE // UNBOUND LINKAGE",
      pillar: null,
      initialState: "FREE_QUAD",
      dialogue: "A four-bar frame without geometric rules collapses under load. Grab any vertex handle (A, B, C, D) and test its instability.",
      completeDialogue: "Notice how lengths and angles warp unpredictably — yet their sum always clings to 360°. Quadra needs constraints. Let us restore Act I.",
      hint: "Drag two different vertex handles (A, B, C, or D) around the drafting grid for at least 3 seconds to observe structural instability."
    },

    STAGE_1_PARALLELOGRAM: {
      id: "STAGE_1_PARALLELOGRAM",
      pipIndex: 1,
      badge: "ACT I // PARALLELOGRAM PLATE",
      pillar: "parallelogram",
      initialState: "FREE_QUAD",
      targetState: "PARALLELOGRAM",
      sigilName: "Parallelogram Sigil",
      sigilId: "PARALLELOGRAM",
      allowedSwitches: ["twoPairsParallel", "showDiagonals"],
      initialSwitches: { twoPairsParallel: false, showDiagonals: true },
      requiredSwitches: ["twoPairsParallel", "showDiagonals"],
      discoveryDialogue: "The Aqueduct Gate has sheared loose! Engage [Lock 2 Pairs Parallel] and drag vertices A, B, or D to discover the 5 Core Invariants of a Parallelogram.",
      calibrationDialogue: "All 5 Parallelogram invariants locked! Now calibrate the gate plate: compute the missing side, angles, and full diagonal from the frozen blueprint.",
      hint: "In a Parallelogram: opposite sides are equal (CD = AB), opposite angles are equal (∠C = ∠A), consecutive angles sum to 180° (∠B = 180° − ∠A), and diagonals bisect each other (AC = 2 × AE).",
      invariantsToObserve: [
        { id: "oppSides", label: "AB = DC & AD = BC", desc: "Opposite sides congruent" },
        { id: "oppAngles", label: "m∠A = m∠C & m∠B = m∠D", desc: "Opposite angles congruent" },
        { id: "consecAngles", label: "m∠A + m∠B = 180.0°", desc: "Consecutive angles supplementary" },
        { id: "diagBisect", label: "AE = EC & BE = ED", desc: "Diagonals bisect each other" }
      ],
      calibration: {
        schematicNote: "BLUEPRINT SCHEMATIC // LOCKED VALUES",
        meshPreset: {
          // Clean parallelogram tilted at ~68° for visual clarity
          A: { x: -165, y: 85 },
          B: { x: 115, y: 85 },
          D: { x: -95, y: -90 }
        },
        givenLabels: {
          AB: "14",
          angleA: "68°",
          AE: "6.5"
        },
        questionMarks: ["CD", "angleC", "angleB", "AC"],
        givens: [
          { label: "Side AB", value: "14" },
          { label: "Angle m∠A", value: "68°" },
          { label: "Half-Diagonal AE", value: "6.5" }
        ],
        inputs: [
          { id: "CD", label: "Side CD", unit: "u", answer: 14, hint: "Opposite sides of a parallelogram are congruent: CD = AB." },
          { id: "angleC", label: "Angle m∠C", unit: "°", answer: 68, hint: "Opposite angles are congruent: m∠C = m∠A." },
          { id: "angleB", label: "Angle m∠B", unit: "°", answer: 112, hint: "Consecutive angles are supplementary: 180° − 68°." },
          { id: "AC", label: "Full Diagonal AC", unit: "u", answer: 13, hint: "Diagonals bisect each other: AC = 2 × AE." }
        ]
      }
    },

    STAGE_2_RECTANGLE: {
      id: "STAGE_2_RECTANGLE",
      pipIndex: 2,
      badge: "ACT II // RECTANGLE FRAME",
      pillar: "special",
      initialState: "PARALLELOGRAM",
      targetState: "RECTANGLE",
      sigilName: "Rectangle Sigil",
      sigilId: "RECTANGLE",
      allowedSwitches: ["twoPairsParallel", "rightAngles", "showDiagonals"],
      initialSwitches: { twoPairsParallel: true, rightAngles: false, showDiagonals: true },
      requiredSwitches: ["twoPairsParallel", "rightAngles", "showDiagonals"],
      discoveryDialogue: "The Clocktower Frame starts as a Parallelogram. Engage [Lock 90° Corners] and drag handle D to watch how the diagonals react.",
      calibrationDialogue: "Magnificent — 90° corners force both diagonals to become strictly congruent! Calibrate the clocktower cross-braces below.",
      hint: "A Rectangle's diagonals are congruent (BD = AC) and bisect each other at E, so every half-diagonal equals half of AC (BE = BD / 2).",
      invariantsToObserve: [
        { id: "rightCorners", label: "m∠A = m∠B = m∠C = m∠D = 90.0°", desc: "Four right angles locked" },
        { id: "equalDiags", label: "AC = BD", desc: "Diagonals strictly congruent" },
        { id: "halfDiags", label: "AE = BE = CE = DE", desc: "All 4 half-diagonals congruent" }
      ],
      calibration: {
        schematicNote: "EXACT SCALE // 24 × 10 RECTANGLE",
        meshPreset: {
          A: { x: -168, y: 70 },
          B: { x: 168, y: 70 },
          D: { x: -168, y: -70 }
        },
        givenLabels: {
          AC: "26"
        },
        questionMarks: ["BD", "BE"],
        givens: [
          { label: "Constraint", value: "Parallelogram + 90°" },
          { label: "Diagonal AC", value: "26" }
        ],
        inputs: [
          { id: "BD", label: "Diagonal BD", unit: "u", answer: 26, hint: "Diagonals of a rectangle are congruent: BD = AC." },
          { id: "BE", label: "Half-Diagonal BE", unit: "u", answer: 13, hint: "Diagonals bisect each other: BE = BD / 2." }
        ]
      }
    },

    STAGE_3_RHOMBUS: {
      id: "STAGE_3_RHOMBUS",
      pipIndex: 3,
      badge: "ACT III // RHOMBUS TRUSS",
      pillar: "special",
      initialState: "PARALLELOGRAM",
      targetState: "RHOMBUS",
      sigilName: "Rhombus Sigil",
      sigilId: "RHOMBUS",
      allowedSwitches: ["twoPairsParallel", "fourEqualSides", "showDiagonals"],
      initialSwitches: { twoPairsParallel: true, fourEqualSides: false, showDiagonals: true },
      requiredSwitches: ["twoPairsParallel", "fourEqualSides", "showDiagonals"],
      discoveryDialogue: "Resetting to Parallelogram. Engage [Lock 4 Equal Sides] to forge a Rhombus, then sweep handle D along the compass arc to inspect center E and the corner angles.",
      calibrationDialogue: "Look at center E: equal sides snap the diagonals to 90° and split every corner angle cleanly in half! Complete the truss calibration.",
      hint: "In a Rhombus, diagonals are perpendicular (m∠AEB = 90°) and bisect the vertex angles, so m∠BAD = 2 × m∠BAC.",
      invariantsToObserve: [
        { id: "allSidesEq", label: "AB = BC = CD = DA", desc: "All 4 sides congruent" },
        { id: "perpDiags", label: "AC ⊥ BD (m∠AEB = 90.0°)", desc: "Diagonals intersect at 90°" },
        { id: "bisectAngles", label: "m∠BAC = m∠CAD", desc: "Diagonals bisect vertex angles" }
      ],
      calibration: {
        schematicNote: "EXACT SCALE // ∠A = 64° RHOMBUS",
        meshPreset: {
          // Side length 180, angle A = 64°
          A: { x: -135, y: 80 },
          B: { x: 45, y: 80 },
          D: { x: -135 + 180 * Math.cos(64 * Math.PI / 180), y: 80 - 180 * Math.sin(64 * Math.PI / 180) }
        },
        givenLabels: {
          angleBAC: "32°"
        },
        questionMarks: ["angleAEB", "angleBAD"],
        givens: [
          { label: "Constraint", value: "Parallelogram + 4 Equal Sides" },
          { label: "Half-Corner m∠BAC", value: "32°" }
        ],
        inputs: [
          { id: "angleAEB", label: "Center Angle m∠AEB", unit: "°", answer: 90, hint: "Diagonals of a rhombus are always perpendicular (90°)." },
          { id: "angleBAD", label: "Full Corner m∠BAD", unit: "°", answer: 64, hint: "Diagonal AC bisects ∠BAD: m∠BAD = 2 × 32°." }
        ]
      }
    },

    STAGE_4_SQUARE: {
      id: "STAGE_4_SQUARE",
      pipIndex: 4,
      badge: "ACT IV // SQUARE KEYSTONE",
      pillar: "special",
      initialState: "PARALLELOGRAM",
      targetState: "SQUARE",
      sigilName: "Square Sigil",
      sigilId: "SQUARE",
      allowedSwitches: ["twoPairsParallel", "rightAngles", "fourEqualSides", "showDiagonals"],
      initialSwitches: { twoPairsParallel: true, rightAngles: false, fourEqualSides: false, showDiagonals: true },
      requiredSwitches: ["twoPairsParallel", "rightAngles", "fourEqualSides", "showDiagonals"],
      discoveryDialogue: "The Keystone Core demands absolute symmetry. Engage BOTH [Lock 90° Corners] AND [Lock 4 Equal Sides] to unite Rectangle and Rhombus into a Square!",
      calibrationDialogue: "All 10 quadrilateral properties are harmonized in one rigid figure. Verify the Square Keystone's perimeter and diagonal intersection.",
      hint: "A Square has 4 equal sides (Perimeter = 4 × AB) and inherits the Rhombus's perpendicular diagonals (m∠AEB = 90°).",
      invariantsToObserve: [
        { id: "allTenSides", label: "AB = BC = CD = DA & 90° Corners", desc: "Equal sides + right angles" },
        { id: "eqPerpDiags", label: "AC = BD  &  AC ⊥ BD (90.0°)", desc: "Congruent & perpendicular diagonals" },
        { id: "halfCorner45", label: "m∠BAC = 45.0°", desc: "Diagonals split 90° into 45°" }
      ],
      calibration: {
        schematicNote: "EXACT SCALE // s = 10 SQUARE",
        meshPreset: {
          A: { x: -100, y: 100 },
          B: { x: 100, y: 100 },
          D: { x: -100, y: -100 }
        },
        givenLabels: {
          AB: "10",
          AE: "7.07"
        },
        questionMarks: ["perimeter", "angleAEB"],
        givens: [
          { label: "Side AB", value: "10" },
          { label: "Half-Diagonal AE", value: "7.07" }
        ],
        inputs: [
          { id: "perimeter", label: "Perimeter (AB+BC+CD+DA)", unit: "u", answer: 40, hint: "All four sides equal 10: Perimeter = 4 × 10." },
          { id: "angleAEB", label: "Center Angle m∠AEB", unit: "°", answer: 90, hint: "Because every Square is a Rhombus, its diagonals intersect at 90°." }
        ]
      }
    },

    STAGE_5A_ISO_TRAPEZOID: {
      id: "STAGE_5A_ISO_TRAPEZOID",
      pipIndex: 5,
      badge: "ACT V-A // VIADUCT TRAPEZOID",
      pillar: "trapkite",
      initialState: "FREE_QUAD",
      targetState: "ISO_TRAPEZOID",
      sigilName: "Trapezoid & Isosceles Trapezoid Sigils",
      sigilId: "ISO_TRAPEZOID",
      extraSigilId: "TRAPEZOID",
      allowedSwitches: ["onePairParallel", "equalLegs", "showDiagonals"],
      initialSwitches: { onePairParallel: false, equalLegs: false, showDiagonals: false },
      requiredSwitches: ["onePairParallel", "equalLegs"],
      discoveryDialogue: "Beyond the parallelogram guild stand the Outposts. Engage [Lock 1 Pair Parallel] for an exclusive Trapezoid, then [Lock Equal Legs] to expose the Midsegment MN.",
      calibrationDialogue: "Midsegment MN always averages the two parallel bases! Solve the viaduct's midsegment length and base angle to forge both Trapezoid Sigils.",
      hint: "Midsegment MN = (AB + DC) / 2. Since AB ∥ DC, consecutive leg angles sum to 180° (m∠A = 180° − 115° = 65°), and base angles match (m∠B = m∠A).",
      invariantsToObserve: [
        { id: "oneParallel", label: "AB ∥ DC  &  AD ∦ BC", desc: "Exactly one pair parallel (DepEd exclusive)" },
        { id: "equalLegs", label: "AD = BC  &  m∠A = m∠B", desc: "Equal legs & congruent base angles" },
        { id: "midsegment", label: "MN = (AB + DC) / 2", desc: "Midsegment averages both bases" }
      ],
      calibration: {
        schematicNote: "EXACT SCALE // AB = 18, DC = 10, ∠D = 115°",
        meshPreset: {
          // AB = 18 units (scale 20px/u => 360px), DC = 10 units (200px), offset = 80px each side, angle A = 65° => height = 80 * tan(65°) ≈ 171.56
          A: { x: -180, y: 86 },
          B: { x: 180, y: 86 },
          D: { x: -100, y: -86 },
          C: { x: 100, y: -86 }
        },
        givenLabels: {
          AB: "18",
          DC: "10",
          angleD: "115°"
        },
        questionMarks: ["MN", "angleB"],
        givens: [
          { label: "Bottom Base AB", value: "18" },
          { label: "Top Base DC", value: "10" },
          { label: "Top-Left Angle m∠D", value: "115°" }
        ],
        inputs: [
          { id: "MN", label: "Midsegment MN", unit: "u", answer: 14, hint: "Average the two bases: (18 + 10) / 2." },
          { id: "angleB", label: "Bottom-Right m∠B", unit: "°", answer: 65, hint: "m∠A = 180° − 115° = 65°, and base angles are congruent: m∠B = m∠A." }
        ]
      }
    },

    STAGE_5B_KITE: {
      id: "STAGE_5B_KITE",
      pipIndex: 6,
      badge: "ACT V-B // WIND-VANE KITE",
      pillar: "trapkite",
      initialState: "FREE_QUAD",
      targetState: "KITE",
      sigilName: "Kite Sigil",
      sigilId: "KITE",
      allowedSwitches: ["adjacentEqual", "showDiagonals"],
      initialSwitches: { adjacentEqual: false, showDiagonals: true },
      requiredSwitches: ["adjacentEqual", "showDiagonals"],
      discoveryDialogue: "Final Outpost: the Wind-Vane Kite. Engage [Lock 2 Pairs Adjacent Equal] and drag vertex B to observe its mirror reflection D across symmetry axis AC.",
      calibrationDialogue: "Notice the asymmetry: diagonals cross at 90°, yet ONLY the short diagonal BD is bisected! Calibrate the Kite frame to complete your 7 Sigils.",
      hint: "Adjacent pair AB = AD; diagonal BD is bisected at E so BE = BD / 2; and a Kite's diagonals are always perpendicular (m∠AEB = 90°).",
      invariantsToObserve: [
        { id: "adjPairs", label: "AB = AD  &  CB = CD", desc: "Two pairs of congruent adjacent sides" },
        { id: "kitePerp", label: "AC ⊥ BD (m∠AEB = 90.0°)", desc: "Diagonals intersect at 90°" },
        { id: "singleBisect", label: "BE = ED  (AE ≠ EC)", desc: "Only short diagonal BD bisected" }
      ],
      calibration: {
        schematicNote: "EXACT SCALE // AB=7, BC=12, BD=10",
        meshPreset: {
          // Scale 18px/u: E at (0, -25). BE=ED=5*18=90. AE=sqrt(24)*18=88.18. EC=sqrt(119)*18=196.36.
          // Center vertically: A=(0, -142), C=(0, 142), E=(0, -54), B=(90, -54), D=(-90, -54)
          A: { x: 0, y: -142 },
          C: { x: 0, y: 142 },
          B: { x: 90, y: -54 },
          D: { x: -90, y: -54 }
        },
        givenLabels: {
          AB: "7",
          BC: "12",
          BD: "10"
        },
        questionMarks: ["AD", "BE", "angleAEB"],
        givens: [
          { label: "Side AB", value: "7" },
          { label: "Side BC", value: "12" },
          { label: "Short Diagonal BD", value: "10" }
        ],
        inputs: [
          { id: "AD", label: "Side AD", unit: "u", answer: 7, hint: "Reflection symmetry across AC guarantees AD = AB." },
          { id: "BE", label: "Half-Diagonal BE", unit: "u", answer: 5, hint: "Axis AC bisects short diagonal BD: BE = BD / 2." },
          { id: "angleAEB", label: "Center Angle m∠AEB", unit: "°", answer: 90, hint: "The diagonals of any kite are perpendicular (90°)." }
        ]
      }
    }
  },

  /**
   * Finale: Blender Geometry-Nodes Style Lineage Tree
   */
  finale: {
    badge: "FINALE // THE TREE OF LINEAGE",
    pillar: "taxonomy",
    // Normalized coordinates (0..1) inside the node-graph viewport
    nodes: [
      { id: "QUADRILATERAL", label: "QUADRILATERAL", sub: "4 Sides • ∠ Sum = 360°", x: 0.50, y: 0.12, locked: true, color: "#38BDF8" },
      { id: "TRAPEZOID", label: "TRAPEZOID", sub: "Exactly 1 Pair ∥ (Exclusive)", x: 0.17, y: 0.38, locked: false, color: "#F59E0B" },
      { id: "ISO_TRAPEZOID", label: "ISOSCELES TRAPEZOID", sub: "1 Pair ∥ + Equal Legs", x: 0.17, y: 0.67, locked: false, color: "#F59E0B" },
      { id: "PARALLELOGRAM", label: "PARALLELOGRAM", sub: "2 Pairs ∥ • 5 Core Props", x: 0.50, y: 0.38, locked: false, color: "#38BDF8" },
      { id: "RECTANGLE", label: "RECTANGLE", sub: "Parallelogram + 90° Corners", x: 0.39, y: 0.65, locked: false, color: "#10B981" },
      { id: "RHOMBUS", label: "RHOMBUS", sub: "Parallelogram + 4 Equal Sides", x: 0.61, y: 0.65, locked: false, color: "#A78BFA" },
      { id: "SQUARE", label: "SQUARE", sub: "Rectangle ∩ Rhombus (10 Props)", x: 0.50, y: 0.89, locked: false, color: "#F59E0B" },
      { id: "KITE", label: "KITE", sub: "2 Pairs Adjacent = • AC ⊥ BD", x: 0.83, y: 0.38, locked: false, color: "#EC4899" }
    ],
    edges: [
      { from: "QUADRILATERAL", to: "TRAPEZOID", type: "lineage" },
      { from: "TRAPEZOID", to: "ISO_TRAPEZOID", type: "lineage" },
      { from: "QUADRILATERAL", to: "PARALLELOGRAM", type: "lineage" },
      { from: "PARALLELOGRAM", to: "RECTANGLE", type: "inherit" },
      { from: "PARALLELOGRAM", to: "RHOMBUS", type: "inherit" },
      { from: "RECTANGLE", to: "SQUARE", type: "inherit" },
      { from: "RHOMBUS", to: "SQUARE", type: "inherit" },
      { from: "QUADRILATERAL", to: "KITE", type: "lineage" }
    ],
    sigils: [
      { id: "TRAPEZOID", name: "Trapezoid", glyph: "⏢", hint: "Left branch: exactly 1 pair parallel" },
      { id: "ISO_TRAPEZOID", name: "Isosceles Trap.", glyph: "⏥", hint: "Child of Trapezoid with equal legs" },
      { id: "PARALLELOGRAM", name: "Parallelogram", glyph: "▱", hint: "Center trunk: 2 pairs parallel" },
      { id: "RECTANGLE", name: "Rectangle", glyph: "▭", hint: "Fork under Parallelogram: 90° corners" },
      { id: "RHOMBUS", name: "Rhombus", glyph: "◇", hint: "Fork under Parallelogram: 4 equal sides" },
      { id: "SQUARE", name: "Square", glyph: "□", hint: "Convergence of Rectangle & Rhombus" },
      { id: "KITE", name: "Kite", glyph: "◈", hint: "Right branch: 2 pairs adjacent equal" }
    ],
    trial1Dialogue: "TRIAL 1 — SIGIL ASSEMBLY: Drag each forged Sigil from the dock below into its rightful socket on the Tree of Lineage, then press [ENERGIZE LINEAGE].",
    trial2Dialogue: "TRIAL 2 — LOGIC CONDUITS: Set each 3-way switch (ALWAYS / SOMETIMES / NEVER) directly on the lineage wires, then click [TEST CONDUITS].",
    trial3Dialogue: "TRIAL 3 — MYSTERY BLUEPRINTS: Inspect the minimal tick marks in the CAD Preview and click the MOST SPECIFIC guaranteed node on the tree.",
    conduits: [
      {
        id: "conduit_sq_rh",
        from: "SQUARE",
        to: "RHOMBUS",
        statement: "A Square is a Rhombus.",
        answer: "ALWAYS",
        x: 0.67,
        y: 0.78,
        explanation: "Every Square has 4 equal sides and 2 pairs of parallel sides, so it ALWAYS satisfies the definition of a Rhombus."
      },
      {
        id: "conduit_re_sq",
        from: "RECTANGLE",
        to: "SQUARE",
        statement: "A Rectangle is a Square.",
        answer: "SOMETIMES",
        x: 0.33,
        y: 0.78,
        explanation: "A Rectangle is ONLY a Square when its adjacent sides are also equal — hence SOMETIMES."
      },
      {
        id: "conduit_pa_tr",
        from: "PARALLELOGRAM",
        to: "TRAPEZOID",
        statement: "A Parallelogram is a Trapezoid (exclusive).",
        answer: "NEVER",
        x: 0.335,
        y: 0.36,
        explanation: "Under the DepEd exclusive definition, a Trapezoid has EXACTLY 1 pair of parallel sides, while a Parallelogram has 2 pairs — NEVER."
      }
    ],
    mysteries: [
      {
        id: "mystery_1",
        title: "BLUEPRINT #01",
        caption: "4 right-angle corners marked. Side lengths are NOT marked.",
        answer: "RECTANGLE",
        preset: "MYSTERY_RECT",
        wrongHint: "Careful! Equal side lengths are unproven here — do not over-classify. What is the most specific shape guaranteed by four 90° corners alone?"
      },
      {
        id: "mystery_2",
        title: "BLUEPRINT #02",
        caption: "Only ONE pair of adjacent equal sides marked. No parallel arrows.",
        answer: "QUADRILATERAL",
        preset: "MYSTERY_QUAD_TRAP",
        wrongHint: "Watch the trap! A Kite requires TWO distinct pairs of congruent adjacent sides. With only one pair marked, we can only guarantee the root node!"
      },
      {
        id: "mystery_3",
        title: "BLUEPRINT #03",
        caption: "4 equal sides marked + 1 right-angle corner marked.",
        answer: "SQUARE",
        preset: "MYSTERY_SQUARE",
        wrongHint: "4 equal sides guarantee a Rhombus (hence a Parallelogram). Adding just ONE 90° corner forces all 4 corners to 90° — uniting into which node?"
      }
    ]
  }
};
