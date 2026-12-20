/**
 * THE ARCHITECT'S SEAL: QUADRA
 * Full Story Campaign Interludes + Step-by-Step Live Guided Lab Metadata
 * ----------------------------------------------------------------------
 * - Religiously follows Story/Story - Quadra.txt
 * - Assigns distinct, location-matched artwork per dramatic scene beat
 * - Strictly segments EVERY character dialogue line to <= 105 characters
 *   so text NEVER overflows any character's official Dialogue PNG frame
 * - Pairs every Act with progressive, step-by-step Live Guided Lab cues
 *   (replacing static wall-of-text lesson screens)
 */

window.Quadra = window.Quadra || {};

window.Quadra.STORY_CAMPAIGN = {
  storyVoiceEnabled: false,

  /**
   * District environmental backdrops for the live 2D CAD Workstation
   * so students feel Ren's CAD Gauntlet projecting directly onto each Quadra location.
   */
  workstationBackdrops: {
    PROLOGUE: {
      image: "assets/cutscene/scene5-guild-terminal.jpg",
      pos: "center center",
      district: "GUILD OBSERVATORY"
    },
    STAGE_1_PARALLELOGRAM: {
      image: "Story/Characters/Lyra/Character Design/Lyra - 2.jpeg",
      pos: "center 28%",
      district: "THE AQUEDUCT GATE"
    },
    STAGE_2_RECTANGLE: {
      image: "Story/Characters/Lyra/Character Design/Lyra - 1.jpeg",
      pos: "center 25%",
      district: "AQUEDUCT FLOODGATE"
    },
    STAGE_3_RHOMBUS: {
      image: "assets/cutscene/scene3-master-seal-shatter.jpg",
      pos: "center center",
      district: "UPPER TENSION TRUSS"
    },
    STAGE_4_SQUARE: {
      image: "assets/cutscene/scene4b-guild-blueprint.jpg",
      pos: "center 40%",
      district: "THE KEYSTONE CORE"
    },
    STAGE_5A_ISO_TRAPEZOID: {
      image: "Story/Characters/Bram/Character Design/Bram - 2.jpeg",
      pos: "center 25%",
      district: "THE IRON VIADUCT"
    },
    STAGE_5B_KITE: {
      image: "Story/Characters/Vex/Character Design/Vex - 2.jpeg",
      pos: "center 25%",
      district: "UPPER WIND-GATES"
    },
    SANDBOX: {
      image: "assets/cutscene/scene1-quadra-panorama.jpg",
      pos: "center center",
      district: "QUADRA FREE-DRAW SANDBOX"
    }
  },

  chapters: {
    PROLOGUE: {
      id: "PROLOGUE_INTRO",
      chapterTag: "PROLOGUE // THE GUILD OBSERVATORY",
      titleFont: "assets/ui/fonts/ch-prologue.svg",
      backdrop: "Story/Characters/Master Vero/Character Design/Master Vero - 2.jpeg",
      bgPos: "center 22%",
      vfx: "terminal-wireframe",
      sfx: "scene5",
      beats: [
        {
          id: "ch0_1",
          image: "Story/Characters/Master Vero/Character Design/Master Vero - 2.jpeg",
          bgPos: "center 22%",
          speakerType: "CHARACTER",
          characterKey: "VERO",
          text: "Apprentice! Wake up!",
          voiceClip: "Story/Characters/Master Vero/Voice Lines/Master Vero - 2nd line.mp3"
        },
        {
          id: "ch0_2",
          image: "Story/Characters/Ren/Character Design/Ren - 1.jpeg",
          bgPos: "center 22%",
          speakerType: "NARRATOR",
          tone: "tense",
          text: "Ren stumbled out of the workshop as Master Vero thrust a heavy brass-and-glass gauntlet into their hands. Blue gridlines flickered across Ren's knuckles.",
          voiceClip: "Story/Characters/Narrator/Voice Lines/Narrator - ch0_2.mp3"
        },
        {
          id: "ch0_3",
          speakerType: "CHARACTER",
          characterKey: "REN",
          text: "Master Vero, what just happened? Was that an earthquake?",
          voiceClip: "Story/Characters/Ren/Voice Lines/Ren - 1st line.mp3"
        },
        {
          id: "ch0_4",
          image: "Story/Characters/Master Vero/Character Design/Master Vero - 1.jpeg",
          bgPos: "center 22%",
          speakerType: "CHARACTER",
          characterKey: "VERO",
          text: "A sky-quake, they're calling it. The senior engineers are trapped in the upper spires.",
          voiceClip: "Story/Characters/Master Vero/Voice Lines/Master Vero - 3a.mp3"
        },
        {
          id: "ch0_5",
          speakerType: "CHARACTER",
          characterKey: "VERO",
          text: "The Master Seal is offline, and Quadra's geometry is unraveling. Only you can wear the CAD Gauntlet.",
          voiceClip: "Story/Characters/Master Vero/Voice Lines/Master Vero - 3b.mp3"
        },
        {
          id: "ch0_6",
          image: "Story/Characters/Ren/Character Design/Ren - 1.jpeg",
          bgPos: "center 22%",
          speakerType: "CHARACTER",
          characterKey: "REN",
          text: "Me? I haven't even passed my final certification!",
          voiceClip: "Story/Characters/Ren/Voice Lines/Ren - 2nd line.mp3"
        },
        {
          id: "ch0_7",
          image: "Story/Characters/Master Vero/Character Design/Master Vero - 1.jpeg",
          bgPos: "center 22%",
          speakerType: "CHARACTER",
          characterKey: "VERO",
          text: "Then consider this your final exam. Take the Property Codex and test the Unbound Linkage first.",
          voiceClip: "Story/Characters/Master Vero/Voice Lines/Master Vero - 4a.mp3"
        },
        {
          id: "ch0_8",
          speakerType: "CHARACTER",
          characterKey: "VERO",
          text: "See why unconstrained stone collapses—then race to the Aqueduct Gate where Lyra needs you!",
          voiceClip: "Story/Characters/Master Vero/Voice Lines/Master Vero - 4b.mp3"
        }
      ],
      guidedLab: {
        purpose: "Observe why unconstrained stone warps while its 4 interior angles stay locked at 360°.",
        step1: {
          badge: "STEP 1 / 3 · TEST INSTABILITY",
          cue: "Grab any glowing corner (A, B, C, or D) on the canvas and drag it around.",
          detail: "Notice how every side length and corner angle changes freely when no rules are locked."
        },
        step2: {
          badge: "STEP 2 / 3 · SPOT THE 360° INVARIANT",
          cue: "Now drag a second corner and watch the live Angle Sum readout below.",
          detail: "Even without constraints, m∠A + m∠B + m∠C + m∠D ALWAYS sums to exactly 360°!"
        },
        check: {
          badge: "STEP 3 / 3 · QUICK CONCEPT CHECK",
          question: "Try it on the canvas! If three angles of a quadrilateral are 85°, 95°, and 110°, what must the fourth angle be?",
          options: ["60°", "70°", "90°"],
          correctIndex: 1,
          explanation: "Correct! 360° − (85° + 95° + 110°) = 70°. Ready to race to the Aqueduct Gate!"
        }
      }
    },

    STAGE_1_PARALLELOGRAM: {
      id: "ACT1_INTRO",
      chapterTag: "ACT I // THE AQUEDUCT GATE",
      titleFont: "assets/ui/fonts/ch-act1.svg",
      backdrop: "Story/Characters/Lyra/Character Design/Lyra - 2.jpeg",
      bgPos: "center 22%",
      vfx: "aqueduct-mist",
      sfx: "scene2b",
      beats: [
        {
          id: "ch1_1",
          image: "Story/Characters/Lyra/Character Design/Lyra - 2.jpeg",
          bgPos: "center 22%",
          speakerType: "NARRATOR",
          tone: "tense",
          text: "Ren sprinted down the slanted streets toward roaring water. At the Aqueduct Gate, stone channels leaned sideways over the brass gears below.",
          voiceClip: "Story/Characters/Narrator/Voice Lines/Narrator - ch1_1.mp3"
        },
        {
          id: "ch1_2",
          image: "Story/Characters/Lyra/Character Design/Lyra - 1.jpeg",
          bgPos: "center 22%",
          speakerType: "NARRATOR",
          tone: "warm",
          text: "A girl in a teal cloak and aviator goggles skated down a sky-rail and skidded to a halt. Lyra was soaked, clutching a soggy blueprint.",
          voiceClip: "Story/Characters/Narrator/Voice Lines/Narrator - ch1_2.mp3"
        },
        {
          id: "ch1_3",
          speakerType: "CHARACTER",
          characterKey: "LYRA",
          text: "Finally! Tell me Vero sent someone who actually knows how to lock a frame!",
          voiceClip: "Story/Characters/Lyra/Voice Lines/Lyra - 1st line.mp3"
        },
        {
          id: "ch1_4",
          image: "Story/Characters/Ren/Character Design/Ren - 2.jpeg",
          bgPos: "center 22%",
          speakerType: "CHARACTER",
          characterKey: "REN",
          text: "I'm Ren! Opposite sides are parallel, but the gate is slanting into a flat parallelogram!",
          voiceClip: "Story/Characters/Ren/Voice Lines/Ren - 3rd line.mp3"
        },
        {
          id: "ch1_5",
          image: "Story/Characters/Lyra/Character Design/Lyra - 1.jpeg",
          bgPos: "center 22%",
          speakerType: "CHARACTER",
          characterKey: "LYRA",
          text: "I don't care what it's called—it's flooding the lower district! Lock the parallel frame first!",
          voiceClip: "Story/Characters/Lyra/Voice Lines/Lyra - 2nd line.mp3"
        }
      ],
      guidedLab: {
        purpose: "Lock 2 pairs of parallel sides to discover the 5 Core Properties of a Parallelogram (G9-Q2-MG-06).",
        targetSwitch: "twoPairsParallel",
        step1: {
          badge: "STEP 1 / 4 · ENGAGE THE CONSTRAINT",
          cue: "Click [Lock 2 Pairs Parallel] on the Left Dock (highlighted in gold).",
          detail: "This locks AB ∥ DC and AD ∥ BC so the leaning Aqueduct walls move in sync."
        },
        step2: {
          badge: "STEP 2 / 4 · EXPLORE LIVE INVARIANTS",
          cue: "Drag corner A, B, or D on the canvas and watch the Right Dock numbers!",
          detail: "Watch 5 rules lock: AB = DC, ∠A = ∠C, ∠A + ∠B = 180°, and diagonals bisect at E (AE = EC)."
        },
        check: {
          badge: "STEP 3 / 4 · VERIFY WHAT YOU SAW",
          question: "Test it live! In a parallelogram, if m∠A = 70° and half-diagonal AE = 8, what are m∠B and full AC?",
          options: ["∠B = 70°, AC = 8", "∠B = 110°, AC = 16", "∠B = 90°, AC = 16"],
          correctIndex: 1,
          explanation: "Spot on! Consecutive angles sum to 180° (110°), and diagonals bisect each other (AC = 2 × 8 = 16)."
        },
        step4: {
          badge: "STEP 4 / 4 · CALIBRATE BLUEPRINT",
          cue: "Click [PROCEED TO CALIBRATION] on the Right Dock and enter the missing values to mint your Sigil!",
          detail: "Use the exact 5 Parallelogram properties you just verified."
        }
      }
    },

    STAGE_2_RECTANGLE: {
      id: "ACT2_INTRO",
      chapterTag: "ACT II // LOCKING THE RIGHT ANGLES",
      titleFont: "assets/ui/fonts/ch-act2.svg",
      backdrop: "Story/Characters/Ren/Character Design/Ren - 2.jpeg",
      bgPos: "center 22%",
      vfx: "aqueduct-mist",
      sfx: "scene4",
      beats: [
        {
          id: "ch2_1",
          image: "Story/Characters/Lyra/Character Design/Lyra - 2.jpeg",
          bgPos: "center 22%",
          speakerType: "NARRATOR",
          tone: "tense",
          text: "Opposite sides equal. Opposite angles equal. The Aqueduct Gate stopped wobbling, yet the water pressure still pushed the stone sideways.",
          voiceClip: "Story/Characters/Narrator/Voice Lines/Narrator - ch2_1.mp3"
        },
        {
          id: "ch2_2",
          image: "Story/Characters/Ren/Character Design/Ren - 2.jpeg",
          bgPos: "center 22%",
          speakerType: "CHARACTER",
          characterKey: "REN",
          text: "It's not enough! A regular parallelogram can still lean under this water pressure!",
          voiceClip: "Story/Characters/Ren/Voice Lines/Ren - 4a.mp3"
        },
        {
          id: "ch2_3",
          speakerType: "CHARACTER",
          characterKey: "REN",
          text: "We must lock the corners to ninety degrees—a rectangle—so the diagonals are equal and can't skew!",
          voiceClip: "Story/Characters/Ren/Voice Lines/Ren - 4b.mp3"
        },
        {
          id: "ch2_4",
          image: "Story/Characters/Lyra/Character Design/Lyra - 1.jpeg",
          bgPos: "center 22%",
          speakerType: "CHARACTER",
          characterKey: "LYRA",
          text: "Ninety-degree corners and equal cross-braces! Twist that gauntlet before the lower gears drown!",
          voiceClip: "Story/Characters/Lyra/Voice Lines/Lyra - 3rd line.mp3"
        }
      ],
      guidedLab: {
        purpose: "Upgrade the Parallelogram into a rigid Rectangle by locking 90° corners (G9-Q2-MG-07).",
        targetSwitch: "rightAngles",
        step1: {
          badge: "STEP 1 / 4 · LOCK 90° CORNERS",
          cue: "Click [Lock 90° Corners] on the Left Dock (highlighted in gold).",
          detail: "Watch how locking right angles immediately stops the parallelogram from leaning sideways."
        },
        step2: {
          badge: "STEP 2 / 4 · INSPECT THE DIAGONALS",
          cue: "Drag corner D on the canvas and compare diagonal AC vs. BD in the Right Dock!",
          detail: "Notice AC = BD is permanently locked, and all 4 half-diagonals (AE, BE, CE, DE) are equal!"
        },
        check: {
          badge: "STEP 3 / 4 · VERIFY WHAT YOU SAW",
          question: "In rectangular gate ABCD, full diagonal AC = 24 m. What is half-diagonal BE?",
          options: ["6 m", "12 m", "24 m"],
          correctIndex: 1,
          explanation: "Exact! Diagonals of a rectangle are congruent (BD = 24 m) and bisect each other (BE = 12 m)."
        },
        step4: {
          badge: "STEP 4 / 4 · CALIBRATE THE GATE",
          cue: "Click [PROCEED TO CALIBRATION] on the Right Dock and compute BD and BE to lock the floodgate!",
          detail: "Solve both values within ±0.1 to mint the Rectangle Sigil."
        }
      }
    },

    STAGE_3_RHOMBUS: {
      id: "ACT3_INTRO",
      chapterTag: "ACT III // THE VIOLET SHARD & TENSION TRUSS",
      titleFont: "assets/ui/fonts/ch-act3.svg",
      backdrop: "Story/Characters/Lyra/Character Design/Lyra - 1.jpeg",
      bgPos: "center 22%",
      vfx: "violet-storm",
      sfx: "scene3",
      beats: [
        {
          id: "ch3_1",
          image: "Story/Characters/Lyra/Character Design/Lyra - 1.jpeg",
          bgPos: "center 22%",
          speakerType: "NARRATOR",
          tone: "warm",
          text: "With a sharp twist of the gauntlet, Ren snapped the corners into right angles. The stone locked solid, and water surged neatly back into its channel.",
          voiceClip: "Story/Characters/Narrator/Voice Lines/Narrator - ch3_1.mp3"
        },
        {
          id: "ch3_2",
          image: "assets/cutscene/scene2-the-skew.jpg",
          bgPos: "center center",
          speakerType: "NARRATOR",
          tone: "ominous",
          text: "Lyra knelt by the base of the gate and pried out a jagged shard of dark engineered metal—humming with faint violet static.",
          voiceClip: "Story/Characters/Narrator/Voice Lines/Narrator - ch3_2.mp3"
        },
        {
          id: "ch3_3",
          image: "Story/Characters/Lyra/Character Design/Lyra - 1.jpeg",
          bgPos: "center 22%",
          speakerType: "CHARACTER",
          characterKey: "LYRA",
          text: "Hey, Ren... Natural sky-quakes don't leave engineered metal behind.",
          voiceClip: "Story/Characters/Lyra/Voice Lines/Lyra - 4th line.mp3"
        },
        {
          id: "ch3_4",
          image: "Story/Characters/Master Vero/Character Design/Master Vero - 2.jpeg",
          bgPos: "center 22%",
          speakerType: "CHARACTER",
          characterKey: "VERO",
          text: "Keep that shard safe! Bring it to Bram—but first, stabilize the upper Tension Truss!",
          voiceClip: "Story/Characters/Master Vero/Voice Lines/Master Vero - 5a.mp3"
        },
        {
          id: "ch3_5",
          speakerType: "CHARACTER",
          characterKey: "VERO",
          text: "Lock all four sides equal to forge the Rhombus Sigil and inspect its center diagonals!",
          voiceClip: "Story/Characters/Master Vero/Voice Lines/Master Vero - 5b.mp3"
        }
      ],
      guidedLab: {
        purpose: "Lock 4 equal sides to forge a Rhombus and discover perpendicular angle-bisecting diagonals (G9-Q2-MG-07).",
        targetSwitch: "fourEqualSides",
        step1: {
          badge: "STEP 1 / 4 · LOCK 4 EQUAL SIDES",
          cue: "Click [Lock 4 Equal Sides] on the Left Dock (highlighted in gold).",
          detail: "All four truss beams snap to equal length (AB = BC = CD = DA), forming a Rhombus."
        },
        step2: {
          badge: "STEP 2 / 4 · SWEEP HANDLE D",
          cue: "Drag corner D along the arc and watch center angle ∠AEB and the split corners!",
          detail: "Notice diagonals ALWAYS cross at 90° (AC ⊥ BD) and split each corner angle cleanly in half!"
        },
        check: {
          badge: "STEP 3 / 4 · VERIFY WHAT YOU SAW",
          question: "In rhombus ABCD, half-corner m∠BAC = 35°. What are center ∠AEB and full corner ∠BAD?",
          options: ["∠AEB = 90°, ∠BAD = 70°", "∠AEB = 70°, ∠BAD = 90°", "∠AEB = 90°, ∠BAD = 35°"],
          correctIndex: 0,
          explanation: "Precisely! Diagonals of a rhombus always cross at 90°, and AC bisects ∠BAD (2 × 35° = 70°)."
        },
        step4: {
          badge: "STEP 4 / 4 · CALIBRATE THE TRUSS",
          cue: "Click [PROCEED TO CALIBRATION] on the Right Dock to forge the Rhombus Sigil!",
          detail: "Apply perpendicular diagonals and corner bisection."
        }
      }
    },

    STAGE_4_SQUARE: {
      id: "ACT4_INTRO",
      chapterTag: "ACT IV // THE KEYSTONE CORE",
      titleFont: "assets/ui/fonts/ch-act4.svg",
      backdrop: "assets/cutscene/scene4b-guild-blueprint.jpg",
      bgPos: "center 40%",
      vfx: "holo-blueprint",
      sfx: "scene4",
      beats: [
        {
          id: "ch4_1",
          image: "Story/Characters/Master Vero/Character Design/Master Vero - 1.jpeg",
          bgPos: "center 22%",
          speakerType: "CHARACTER",
          characterKey: "VERO",
          text: "Excellent work! You mastered the Rectangle's right angles and the Rhombus's equal sides.",
          voiceClip: "Story/Characters/Master Vero/Voice Lines/Master Vero - 6a.mp3"
        },
        {
          id: "ch4_2",
          image: "assets/cutscene/scene5-guild-terminal.jpg",
          bgPos: "center center",
          speakerType: "CHARACTER",
          characterKey: "VERO",
          text: "Now unite BOTH laws at the Keystone Core—only a Square activates all ten properties at once!",
          voiceClip: "Story/Characters/Master Vero/Voice Lines/Master Vero - 6b.mp3"
        },
        {
          id: "ch4_3",
          image: "Story/Characters/Ren/Character Design/Ren - 1.jpeg",
          bgPos: "center 22%",
          speakerType: "CHARACTER",
          characterKey: "REN",
          text: "Ninety-degree corners AND four equal sides united in one frame. Let's forge the Square Sigil!",
          voiceClip: "Story/Characters/Ren/Voice Lines/Ren - 5th line.mp3"
        }
      ],
      guidedLab: {
        purpose: "Unite Rectangle + Rhombus constraints to forge a Square with all 10 properties (G9-Q2-MG-08).",
        targetSwitch: "rightAngles",
        step1: {
          badge: "STEP 1 / 4 · UNITE BOTH CONSTRAINTS",
          cue: "Engage BOTH [Lock 90° Corners] AND [Lock 4 Equal Sides] on the Left Dock!",
          detail: "Combining both transforms the Parallelogram into a Square (Rectangle ∩ Rhombus)."
        },
        step2: {
          badge: "STEP 2 / 4 · INSPECT ALL 10 PROPERTIES",
          cue: "Drag any corner to scale the Square and check the Right Dock!",
          detail: "Diagonals are BOTH equal (AC = BD) AND perpendicular (90°), splitting corners into 45°."
        },
        check: {
          badge: "STEP 3 / 4 · VERIFY WHAT YOU SAW",
          question: "Which is TRUE about the diagonals of EVERY Square?",
          options: [
            "Perpendicular, but NOT equal",
            "Equal, perpendicular (90°), and split corners into 45°",
            "They never bisect each other"
          ],
          correctIndex: 1,
          explanation: "Yes! A Square inherits congruent diagonals from Rectangle and perpendicular bisectors from Rhombus."
        },
        step4: {
          badge: "STEP 4 / 4 · FORGE KEYSTONE SIGIL",
          cue: "Click [PROCEED TO CALIBRATION] on the Right Dock to compute perimeter and center angle!",
          detail: "Perimeter = 4 × side, and center angle ∠AEB = 90°."
        }
      }
    },

    STAGE_5A_ISO_TRAPEZOID: {
      id: "ACT5A_INTRO",
      chapterTag: "ACT V-A // THE IRON VIADUCT",
      titleFont: "assets/ui/fonts/ch-act5a.svg",
      backdrop: "Story/Characters/Bram/Character Design/Bram - 1.jpeg",
      bgPos: "center 22%",
      vfx: "forge-embers",
      sfx: "scene3",
      beats: [
        {
          id: "ch5a_1",
          image: "Story/Characters/Bram/Character Design/Bram - 2.jpeg",
          bgPos: "center 22%",
          speakerType: "NARRATOR",
          tone: "tense",
          text: "A booming horn echoed from the eastern bridge. Ren and Lyra raced to the Iron Viaduct, where a massive suspension span sagged like a tired hammock.",
          voiceClip: "Story/Characters/Narrator/Voice Lines/Narrator - ch5a_1.mp3"
        },
        {
          id: "ch5a_2",
          image: "Story/Characters/Bram/Character Design/Bram - 1.jpeg",
          bgPos: "center 22%",
          speakerType: "NARRATOR",
          tone: "warm",
          text: "At the edge stood Bram, a broad-shouldered smith with soot on his cheeks and a massive brass clockwork hammer resting on his shoulder.",
          voiceClip: "Story/Characters/Narrator/Voice Lines/Narrator - ch5a_2.mp3"
        },
        {
          id: "ch5a_3",
          speakerType: "CHARACTER",
          characterKey: "BRAM",
          text: "Careful where you step, kids. The top and bottom beams are parallel, so we've got a trapezoid.",
          voiceClip: "Story/Characters/Bram/Voice Lines/Bram - 1a.mp3"
        },
        {
          id: "ch5a_4",
          speakerType: "CHARACTER",
          characterKey: "BRAM",
          text: "Only one pair of sides is parallel—and the center support bar snapped clean in half!",
          voiceClip: "Story/Characters/Bram/Voice Lines/Bram - 1b.mp3"
        },
        {
          id: "ch5a_5",
          image: "Story/Characters/Lyra/Character Design/Lyra - 1.jpeg",
          bgPos: "center 22%",
          speakerType: "CHARACTER",
          characterKey: "LYRA",
          text: "Can't you just forge a new bar and weld it in?",
          voiceClip: "Story/Characters/Lyra/Voice Lines/Lyra - 5th line.mp3"
        },
        {
          id: "ch5a_6",
          image: "Story/Characters/Bram/Character Design/Bram - 2.jpeg",
          bgPos: "center 22%",
          speakerType: "CHARACTER",
          characterKey: "BRAM",
          text: "An inch off and the bridge tears apart! I need the exact midsegment—the average of both bases.",
          voiceClip: "Story/Characters/Bram/Voice Lines/Bram - 2nd line.mp3"
        }
      ],
      guidedLab: {
        purpose: "Build an Isosceles Trapezoid and verify the Midsegment Theorem MN = (AB + DC) / 2 (G9-Q2-MG-10).",
        targetSwitch: "onePairParallel",
        step1: {
          badge: "STEP 1 / 4 · LOCK TRAPEZOID & EQUAL LEGS",
          cue: "Click [Lock 1 Pair Parallel], then click [Lock Equal Legs] on the Left Dock!",
          detail: "DepEd Exclusive Trapezoid: EXACTLY 1 pair parallel (AB ∥ DC). Equal legs reveal midsegment MN!"
        },
        step2: {
          badge: "STEP 2 / 4 · MEASURE MIDSEGMENT MN",
          cue: "Drag corner C or B on the canvas and watch MN in the Right Dock!",
          detail: "Notice MN ALWAYS equals (AB + DC) / 2, base angles match (∠A = ∠B), and ∠A + ∠D = 180°."
        },
        check: {
          badge: "STEP 3 / 4 · VERIFY WHAT YOU SAW",
          question: "If Bram's top beam DC = 12 m and bottom beam AB = 20 m, how long is center midsegment MN?",
          options: ["15 m", "16 m", "32 m"],
          correctIndex: 1,
          explanation: "Exact! By the Midsegment Theorem, MN = (12 + 20) / 2 = 16 m."
        },
        step4: {
          badge: "STEP 4 / 4 · CALIBRATE THE VIADUCT",
          cue: "Click [PROCEED TO CALIBRATION] on the Right Dock and give Bram the exact MN and ∠B!",
          detail: "This forges both the Trapezoid and Isosceles Trapezoid Sigils."
        }
      }
    },

    STAGE_5B_KITE: {
      id: "ACT5B_INTRO",
      chapterTag: "ACT V-B // THE ARCHITECT'S PACT & WIND-GATES",
      titleFont: "assets/ui/fonts/ch-act5b.svg",
      backdrop: "Story/Characters/Bram/Character Design/Bram - 1.jpeg",
      bgPos: "center 22%",
      vfx: "sky-wind",
      sfx: "scene4",
      beats: [
        {
          id: "ch5b_1",
          image: "Story/Characters/Bram/Character Design/Bram - 2.jpeg",
          bgPos: "center 22%",
          speakerType: "NARRATOR",
          tone: "warm",
          text: "CLANG! Bram swung his hammer against the lock. The viaduct snapped level. Then his eyes landed on the violet shard in Lyra's hand.",
          voiceClip: "Story/Characters/Narrator/Voice Lines/Narrator - ch5b_1.mp3"
        },
        {
          id: "ch5b_2",
          image: "Story/Characters/Bram/Character Design/Bram - 1.jpeg",
          bgPos: "center 22%",
          speakerType: "CHARACTER",
          characterKey: "BRAM",
          text: "That's resonance-forged alloy. Only one architect in Quadra's history ever knew how to make that.",
          voiceClip: "Story/Characters/Bram/Voice Lines/Bram - 3rd line.mp3"
        },
        {
          id: "ch5b_3",
          image: "Story/Characters/Kaelen/Character Design/Kaelen - 2.jpeg",
          bgPos: "center 20%",
          speakerType: "CHARACTER",
          characterKey: "VERO",
          text: "Kaelen.",
          voiceClip: "Story/Characters/Master Vero/Voice Lines/Master Vero - 7th line.mp3"
        },
        {
          id: "ch5b_4",
          image: "Story/Characters/Ren/Character Design/Ren - 1.jpeg",
          bgPos: "center 22%",
          speakerType: "CHARACTER",
          characterKey: "REN",
          text: "Wait—the Kaelen? Your old top apprentice? I thought he was exiled!",
          voiceClip: "Story/Characters/Ren/Voice Lines/Ren - 6th line.mp3"
        },
        {
          id: "ch5b_5",
          image: "Story/Characters/Master Vero/Character Design/Master Vero - 2.jpeg",
          bgPos: "center 22%",
          speakerType: "CHARACTER",
          characterKey: "VERO",
          text: "He wasn't exiled. He grew tired of Quadra's strict laws, so we offered him The Architect's Pact.",
          voiceClip: "Story/Characters/Master Vero/Voice Lines/Master Vero - 8a.mp3"
        },
        {
          id: "ch5b_6",
          speakerType: "CHARACTER",
          characterKey: "VERO",
          text: "We gave him free will to leave—under one oath: never lift a hand to harm a citizen of Quadra.",
          voiceClip: "Story/Characters/Master Vero/Voice Lines/Master Vero - 8b.mp3"
        },
        {
          id: "ch5b_7",
          image: "Story/Characters/Lyra/Character Design/Lyra - 1.jpeg",
          bgPos: "center 22%",
          speakerType: "CHARACTER",
          characterKey: "LYRA",
          text: "Well, he just broke his oath!",
          voiceClip: "Story/Characters/Lyra/Voice Lines/Lyra - 6th line.mp3"
        },
        {
          id: "ch5b_8",
          image: "Story/Characters/Bram/Character Design/Bram - 1.jpeg",
          bgPos: "center 22%",
          speakerType: "CHARACTER",
          characterKey: "BRAM",
          text: "Did he? Think about it. Not a single person got hurt in The Skew. Not one.",
          voiceClip: "Story/Characters/Bram/Voice Lines/Bram - 4th line.mp3"
        },
        {
          id: "ch5b_9",
          image: "Story/Characters/Vex/Character Design/Vex - 2.jpeg",
          bgPos: "center 22%",
          speakerType: "NARRATOR",
          tone: "tense",
          text: "High above, a sleek brass glider spiraled wildly out of control, skidding to a rough landing right in front of them!",
          voiceClip: "Story/Characters/Narrator/Voice Lines/Narrator - ch5b_8.mp3"
        },
        {
          id: "ch5b_10",
          image: "Story/Characters/Vex/Character Design/Vex - 1.jpeg",
          bgPos: "center 20%",
          speakerType: "CHARACTER",
          characterKey: "VEX",
          text: "Whoever messed with the upper wind-gates needs a reality check! My wings won't fly straight!",
          voiceClip: "Story/Characters/Vex/Voice Lines/Vex - 1st line.mp3"
        },
        {
          id: "ch5b_11",
          image: "Story/Characters/Ren/Character Design/Ren - 2.jpeg",
          bgPos: "center 22%",
          speakerType: "CHARACTER",
          characterKey: "REN",
          text: "The kite symmetry is broken! We need two pairs of adjacent equal sides and 90° diagonals!",
          voiceClip: "Story/Characters/Ren/Voice Lines/Ren - 7th line.mp3"
        }
      ],
      guidedLab: {
        purpose: "Restore Vex's Wind-Gates by locking Kite adjacent symmetry and perpendicular diagonals (G9-Q2-MG-10).",
        targetSwitch: "adjacentEqual",
        step1: {
          badge: "STEP 1 / 4 · LOCK KITE SYMMETRY",
          cue: "Click [Lock 2 Pairs Adjacent Equal] on the Left Dock (highlighted in gold).",
          detail: "Locks AB = AD and CB = CD across the central symmetry spine AC."
        },
        step2: {
          badge: "STEP 2 / 4 · TEST MIRROR REFLECTION",
          cue: "Drag wingtip B on the canvas and watch opposite wingtip D mirror it!",
          detail: "Notice AC ⊥ BD (90°) and ONLY short diagonal BD is bisected (BE = ED, while AE ≠ EC)."
        },
        check: {
          badge: "STEP 3 / 4 · VERIFY WHAT YOU SAW",
          question: "In kite wind-gate ABCD (axis AC), crossbar BD = 14 m and side AB = 9 m. What are BE and AD?",
          options: ["BE = 7 m, AD = 9 m", "BE = 14 m, AD = 9 m", "BE = 7 m, AD = 14 m"],
          correctIndex: 0,
          explanation: "Nailed it! Symmetry axis AC cuts BD in half (7 m) and mirrors side AB onto AD (9 m)."
        },
        step4: {
          badge: "STEP 4 / 4 · FORGE THE 7TH SIGIL",
          cue: "Click [PROCEED TO CALIBRATION] on the Right Dock to calm the winds and mint the Kite Sigil!",
          detail: "With all 7 Sigils forged, the path to the Tree of Lineage opens."
        }
      }
    },

    FINALE_NODE_TREE: {
      id: "FINALE_INTRO",
      chapterTag: "FINALE // CONFRONTATION AT THE TREE OF LINEAGE",
      titleFont: "assets/ui/fonts/ch-finale.svg",
      backdrop: "Story/Characters/Vex/Character Design/Vex - 1.jpeg",
      bgPos: "center 20%",
      vfx: "violet-storm",
      sfx: "scene2",
      beats: [
        {
          id: "chf_1",
          image: "Story/Characters/Vex/Character Design/Vex - 1.jpeg",
          bgPos: "center 20%",
          speakerType: "NARRATOR",
          tone: "tense",
          text: "The wind-gates calmed into a steady breeze as the final district Sigil snapped into place. Suddenly, Vex's radio erupted with violet static!",
          voiceClip: "Story/Characters/Narrator/Voice Lines/Narrator - chf_1.mp3"
        },
        {
          id: "chf_2",
          image: "assets/cutscene/scene4a-kaelen-silhouette.jpg",
          bgPos: "center center",
          speakerType: "CHARACTER",
          characterKey: "KAELEN",
          text: "Impressive work, Apprentice. Master Vero always did have an eye for talent.",
          voiceClip: "Story/Characters/Kaelen/Voice Lines/Kaelen - 1a.mp3"
        },
        {
          id: "chf_3",
          speakerType: "CHARACTER",
          characterKey: "KAELEN",
          text: "I'm waiting at the Tree of Lineage. Come see the truth for yourself.",
          voiceClip: "Story/Characters/Kaelen/Voice Lines/Kaelen - 1b.mp3"
        },
        {
          id: "chf_4",
          image: "assets/cutscene/scene3-master-seal-shatter.jpg",
          bgPos: "center center",
          speakerType: "NARRATOR",
          tone: "ominous",
          text: "Ren, Lyra, Bram, Vex, and Vero climbed to the heart of Quadra. Before the darkened Tree of Lineage stood Kaelen in a tattered cloak and cracked brass mask.",
          voiceClip: "Story/Characters/Narrator/Voice Lines/Narrator - chf_3.mp3"
        },
        {
          id: "chf_5",
          image: "Story/Characters/Master Vero/Character Design/Master Vero - 2.jpeg",
          bgPos: "center 22%",
          speakerType: "CHARACTER",
          characterKey: "VERO",
          text: "You broke the Pact, Kaelen! You attacked your own home!",
          voiceClip: "Story/Characters/Master Vero/Voice Lines/Master Vero - 9th line.mp3"
        },
        {
          id: "chf_6",
          image: "Story/Characters/Kaelen/Character Design/Kaelen - 1.jpeg",
          bgPos: "center 20%",
          speakerType: "CHARACTER",
          characterKey: "KAELEN",
          text: "Did I, Master? Check the infirmaries. Count the casualties. Zero. I kept my oath to the letter.",
          voiceClip: "Story/Characters/Kaelen/Voice Lines/Kaelen - 2nd line.mp3"
        },
        {
          id: "chf_7",
          image: "Story/Characters/Lyra/Character Design/Lyra - 1.jpeg",
          bgPos: "center 22%",
          speakerType: "CHARACTER",
          characterKey: "LYRA",
          text: "You're sinking the entire city!",
          voiceClip: "Story/Characters/Lyra/Voice Lines/Lyra - 7th line.mp3"
        },
        {
          id: "chf_8",
          image: "Story/Characters/Kaelen/Character Design/Kaelen - 1.jpeg",
          bgPos: "center 20%",
          speakerType: "CHARACTER",
          characterKey: "KAELEN",
          text: "I'm waking it up! You hid behind four-sided rules until nobody remembered WHY they worked!",
          voiceClip: "Story/Characters/Kaelen/Voice Lines/Kaelen - 3a.mp3"
        },
        {
          id: "chf_9",
          speakerType: "CHARACTER",
          characterKey: "KAELEN",
          text: "I didn't destroy Quadra. I simply removed the crutches... so you could learn to stand on your own.",
          voiceClip: "Story/Characters/Kaelen/Voice Lines/Kaelen - 3b.mp3"
        },
        {
          id: "chf_10",
          image: "assets/cutscene/scene3-master-seal-shatter.jpg",
          bgPos: "center center",
          speakerType: "CHARACTER",
          characterKey: "KAELEN",
          text: "You've forged the Sigils, Apprentice. Good. Now prove me wrong.",
          voiceClip: "Story/Characters/Kaelen/Voice Lines/Kaelen - 4a.mp3"
        },
        {
          id: "chf_11",
          speakerType: "CHARACTER",
          characterKey: "KAELEN",
          text: "Prove you know how these shapes connect—how every square is a rectangle, every rhombus a parallelogram!",
          voiceClip: "Story/Characters/Kaelen/Voice Lines/Kaelen - 4b.mp3"
        },
        {
          id: "chf_12",
          speakerType: "CHARACTER",
          characterKey: "KAELEN",
          text: "Restore the Tree of Lineage yourself. Otherwise... let the old rules fall.",
          voiceClip: "Story/Characters/Kaelen/Voice Lines/Kaelen - 4c.mp3"
        },
        {
          id: "chf_13",
          image: "Story/Characters/Ren/Character Design/Ren - 2.jpeg",
          bgPos: "center 22%",
          speakerType: "CHARACTER",
          characterKey: "REN",
          text: "You're wrong, Kaelen. These rules aren't crutches—and they aren't cages.",
          voiceClip: "Story/Characters/Ren/Voice Lines/Ren - 8a.mp3"
        },
        {
          id: "chf_14",
          speakerType: "CHARACTER",
          characterKey: "REN",
          text: "Geometry isn't what limits us. It's what lets us build high enough to touch the sky without falling!",
          voiceClip: "Story/Characters/Ren/Voice Lines/Ren - 8b.mp3"
        }
      ]
    },

    EPILOGUE: {
      id: "EPILOGUE",
      chapterTag: "EPILOGUE // QUADRA RISES",
      titleFont: "assets/ui/fonts/ch-epilogue.svg",
      backdrop: "assets/cutscene/scene1-quadra-panorama.jpg",
      bgPos: "center center",
      vfx: "golden-motes",
      sfx: "scene1",
      beats: [
        {
          id: "che_1",
          image: "assets/cutscene/scene1-quadra-panorama.jpg",
          bgPos: "center center",
          speakerType: "NARRATOR",
          tone: "inspiring",
          text: "A blinding wave of golden-cyan light burst from the Master Seal, dissolving Kaelen's violet static into harmless sparks.",
          voiceClip: "Story/Characters/Narrator/Voice Lines/Narrator - che_1.mp3"
        },
        {
          id: "che_2",
          speakerType: "NARRATOR",
          tone: "warm",
          text: "With a triumphant roar of spinning gears, Quadra City stopped sinking—and rose back into the golden sunlight as citizens cheered below.",
          voiceClip: "Story/Characters/Narrator/Voice Lines/Narrator - che_2.mp3"
        },
        {
          id: "che_3",
          image: "Story/Characters/Kaelen/Character Design/Kaelen - 2.jpeg",
          bgPos: "center 20%",
          speakerType: "NARRATOR",
          tone: "warm",
          text: "At the railing, Kaelen stared at the glowing, restored Tree of Lineage. Beneath his cracked brass mask, he let out a quiet, genuine laugh.",
          voiceClip: "Story/Characters/Narrator/Voice Lines/Narrator - che_3.mp3"
        },
        {
          id: "che_4",
          speakerType: "CHARACTER",
          characterKey: "KAELEN",
          text: "Not bad, Apprentice. Maybe Quadra's future is in better hands than I thought.",
          voiceClip: "Story/Characters/Kaelen/Voice Lines/Kaelen - 5th line.mp3"
        },
        {
          id: "che_5",
          image: "assets/cutscene/scene1-quadra-panorama.jpg",
          bgPos: "center center",
          speakerType: "NARRATOR",
          tone: "warm",
          text: "With a salute to Master Vero, Kaelen stepped backward off the ledge, deploying his dark glider as he vanished into the high clouds.",
          voiceClip: "Story/Characters/Narrator/Voice Lines/Narrator - che_5.mp3"
        },
        {
          id: "che_6",
          image: "Story/Characters/Master Vero/Character Design/Master Vero - 2.jpeg",
          bgPos: "center 22%",
          speakerType: "CHARACTER",
          characterKey: "VERO",
          text: "Welcome to the Guild, Architect. Your work is just beginning.",
          voiceClip: "Story/Characters/Master Vero/Voice Lines/Master Vero - 10th line.mp3"
        }
      ]
    }
  }
};
