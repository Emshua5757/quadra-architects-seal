/**
 * THE ARCHITECT'S SEAL: QUADRA
 * Main UI State Machine & Controller (GameApp)
 */

window.Quadra = window.Quadra || {};

window.Quadra.GameApp = class GameApp {
  constructor() {
    this.config = window.Quadra.GAME_CONFIG;
    this.audio = new window.Quadra.AudioSynth();
    this.solver = new window.Quadra.ParametricSolver();

    this.cadCanvas = document.getElementById("cad-canvas");
    this.cadRenderer = new window.Quadra.CADRenderer(this.cadCanvas, this.config);

    this.titleCanvas = document.getElementById("title-demo-canvas");
    this.titleRenderer = new window.Quadra.CADRenderer(this.titleCanvas, this.config);

    this.victoryCanvas = document.getElementById("victory-seal-canvas");
    this.victoryRenderer = new window.Quadra.CADRenderer(this.victoryCanvas, this.config);

    this.nodeGraph = new window.Quadra.NodeGraphEngine({
      config: this.config,
      audio: this.audio,
      onDialogue: (text) => this.typeDialogue("finale-dialogue-text", text),
      onMistake: (pillar) => this.recordMistake(pillar),
      onComplete: () => this.goToState("VICTORY")
    });

    // Core finite state machine
    this.currentScreen = "TITLE"; // TITLE | PROLOGUE | STAGE_1..5B | FINALE_NODE_TREE | VICTORY | SANDBOX
    this.completedStages = new Set();
    this.unlockedCodexStageIndex = 0;

    // Workstation state
    this.switches = {
      onePairParallel: false,
      equalLegs: false,
      twoPairsParallel: false,
      rightAngles: false,
      fourEqualSides: false,
      adjacentEqual: false,
      showDiagonals: true
    };
    this.snapGrid = false;
    this.calibrationMode = false;
    this.invariantsObserved = false;
    this.stageDragDistance = 0;
    this.hoveredVertex = null;
    this.draggingVertex = null;
    this._lastDragPt = null;

    // Prologue instability tracker
    this.prologueDragSeconds = 0;
    this.prologueDraggedHandles = new Set();
    this.prologueUnlocked = false;
    this._lastFrameTs = performance.now();

    // Telemetry
    this.startTimeMs = null;
    this.finishTimeMs = null;
    this.mistakes = {
      parallelogram: 0,
      special: 0,
      trapkite: 0,
      taxonomy: 0
    };

    // Typewriter handles & Title Parallax
    this._typeTimers = {};
    this._tooltipTimer = null;
    this.parallaxEnabled = true;

    this._initTitleScreen();
    this._initAvatars();
    this._bindEvents();
    this._buildChapterModal();
    this._resizeAll();
    window.addEventListener("resize", () => this._resizeAll());

    // Start 60 FPS loop
    requestAnimationFrame((ts) => this._loop(ts));
  }

  _initTitleScreen() {
    const ts = this.config.titleScreen;
    if (!ts) return;
    const bgImg = document.getElementById("title-bg-img");
    const logoImg = document.getElementById("title-logo-img");
    const quoteEl = document.getElementById("title-quote-text");
    const playLbl = document.getElementById("title-play-label");
    const settingsLbl = document.getElementById("title-settings-label");

    if (bgImg && ts.bgImage) bgImg.src = ts.bgImage;
    if (logoImg && ts.logoImage) logoImg.src = ts.logoImage;
    if (quoteEl) quoteEl.innerHTML = `${ts.quoteLine1}<br />${ts.quoteLine2}`;
    if (playLbl) playLbl.textContent = ts.playLabel;
    if (settingsLbl) settingsLbl.textContent = ts.settingsLabel;

    // Gentle pointer-driven parallax between separated background & title emblem
    const titleSection = document.getElementById("screen-title");
    const bgLayer = document.getElementById("title-bg-layer");
    const logoWrap = document.getElementById("title-logo-wrap");
    if (titleSection && bgLayer && logoWrap) {
      titleSection.addEventListener("pointermove", (e) => {
        if (!this.parallaxEnabled || this.currentScreen !== "TITLE") return;
        const nx = e.clientX / window.innerWidth - 0.5;
        const ny = e.clientY / window.innerHeight - 0.5;
        bgLayer.style.transform = `translate3d(${(-nx * 14).toFixed(1)}px, ${(-ny * 10).toFixed(1)}px, 0)`;
        logoWrap.style.transform = `translate3d(${(nx * 10).toFixed(1)}px, ${(ny * 7).toFixed(1)}px, 0)`;
      });
    }
  }

  _initAvatars() {
    const svg = `
      <svg viewBox="0 0 40 40" width="28" height="28">
        <polygon points="20,4 34,12 34,28 20,36 6,28 6,12" fill="rgba(56,189,248,0.12)" stroke="#38BDF8" stroke-width="1.6"/>
        <circle cx="15" cy="18" r="3" fill="none" stroke="#F59E0B" stroke-width="1.6"/>
        <circle cx="25" cy="18" r="2.2" fill="#38BDF8"/>
        <path d="M13 26 L20 29 L27 26" fill="none" stroke="#94A3B8" stroke-width="1.6" stroke-linecap="round"/>
      </svg>
    `;
    document.getElementById("hud-vero-avatar").innerHTML = svg;
    document.getElementById("finale-vero-avatar").innerHTML = svg;
  }

  _bindEvents() {
    // Title screen ornate buttons & Settings modal
    const startBtn = document.getElementById("btn-start-game");
    const settingsBtn = document.getElementById("btn-open-settings");

    startBtn.addEventListener("mouseenter", () => this.audio.playSnap());
    settingsBtn.addEventListener("mouseenter", () => this.audio.playSnap());

    startBtn.addEventListener("click", () => {
      this.audio.playInvariantLock();
      this.startTimeMs = Date.now();
      this.finishTimeMs = null;
      this.goToState("PROLOGUE");
    });

    settingsBtn.addEventListener("click", () => {
      this.audio.playClick(560);
      this.openSettingsModal();
    });

    document.getElementById("btn-close-settings").addEventListener("click", () => this.closeSettingsModal());
    document.getElementById("btn-done-settings").addEventListener("click", () => this.closeSettingsModal());
    document.getElementById("modal-settings").addEventListener("click", (e) => {
      if (e.target.id === "modal-settings") this.closeSettingsModal();
    });

    document.getElementById("btn-toggle-parallax").addEventListener("click", (e) => {
      this.parallaxEnabled = !this.parallaxEnabled;
      this.audio.playSwitch(this.parallaxEnabled);
      const btn = e.currentTarget;
      btn.classList.toggle("on", this.parallaxEnabled);
      document.getElementById("parallax-label").textContent = this.parallaxEnabled ? "PARALLAX: ON" : "PARALLAX: OFF";
      if (!this.parallaxEnabled) {
        document.getElementById("title-bg-layer").style.transform = "translate3d(0,0,0)";
        document.getElementById("title-logo-wrap").style.transform = "translate3d(0,0,0)";
      }
    });

    document.getElementById("btn-chapter-select").addEventListener("click", () => {
      this.audio.playClick();
      this.closeSettingsModal();
      this.openChapterModal();
    });

    document.getElementById("btn-settings-sandbox").addEventListener("click", () => {
      this.audio.playClick(640);
      this.closeSettingsModal();
      this.goToState("SANDBOX");
    });

    document.getElementById("btn-title-audio").addEventListener("click", () => this._toggleAudioUI());
    document.getElementById("btn-hud-audio").addEventListener("click", () => this._toggleAudioUI());
    document.getElementById("btn-finale-audio").addEventListener("click", () => this._toggleAudioUI());

    // Fullscreen triggers (Title corner, Settings modal, HUD, Finale, + 'F' shortcut)
    ["btn-title-fullscreen", "btn-settings-fullscreen", "btn-hud-fullscreen", "btn-finale-fullscreen"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener("click", () => this.toggleFullscreen());
    });
    document.addEventListener("fullscreenchange", () => this._syncFullscreenUI());
    document.addEventListener("webkitfullscreenchange", () => this._syncFullscreenUI());
    window.addEventListener("keydown", (e) => {
      if (e.key.toLowerCase() === "f" && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const tag = document.activeElement && document.activeElement.tagName;
        if (tag !== "INPUT" && tag !== "TEXTAREA") {
          this.toggleFullscreen();
        }
      }
    });

    // HUD & Modals
    document.getElementById("btn-hud-chapters").addEventListener("click", () => {
      this.audio.playClick();
      this.openChapterModal();
    });
    document.getElementById("btn-finale-chapters").addEventListener("click", () => {
      this.audio.playClick();
      this.openChapterModal();
    });
    document.getElementById("btn-close-chapters").addEventListener("click", () => this.closeChapterModal());
    document.getElementById("btn-jump-sandbox").addEventListener("click", () => {
      this.closeChapterModal();
      this.goToState("SANDBOX");
    });
    document.getElementById("btn-jump-title").addEventListener("click", () => {
      this.closeChapterModal();
      this.goToState("TITLE");
    });

    // Property Codex Drawer
    document.getElementById("btn-open-codex").addEventListener("click", () => this.openCodex());
    document.getElementById("btn-finale-codex").addEventListener("click", () => this.openCodex());
    document.getElementById("btn-close-codex").addEventListener("click", () => this.closeCodex());
    document.getElementById("codex-backdrop").addEventListener("click", () => this.closeCodex());

    // Hint button
    document.getElementById("btn-hud-hint").addEventListener("click", () => {
      this.audio.playClick(580);
      const stage = this.config.stages[this.currentScreen];
      if (stage && stage.hint) {
        this.typeDialogue("hud-dialogue-text", `HINT: ${stage.hint}`);
      } else if (this.currentScreen === "SANDBOX") {
        this.typeDialogue("hud-dialogue-text", "Toggle any constraint combination or pick one of the 8 quick presets on the left to inspect all quadrilateral invariants.");
      }
    });

    // Viewport controls
    document.getElementById("btn-snap-grid").addEventListener("click", (e) => {
      this.snapGrid = !this.snapGrid;
      this.audio.playSwitch(this.snapGrid);
      e.target.classList.toggle("active", this.snapGrid);
      e.target.textContent = `SNAP GRID: ${this.snapGrid ? "ON" : "OFF"}`;
    });

    document.getElementById("btn-reset-mesh").addEventListener("click", () => {
      if (this.calibrationMode) return;
      this.audio.playClick(460);
      this.solver.resetCurrentState();
    });

    // Prologue CTA
    document.getElementById("btn-enter-act1").addEventListener("click", () => {
      this.audio.playSuccess();
      this.completedStages.add("PROLOGUE");
      this.goToState("STAGE_1_PARALLELOGRAM");
    });

    // Discovery -> Calibration -> Next Stage
    document.getElementById("btn-to-calibration").addEventListener("click", () => {
      this.audio.playClick(680);
      this.enterCalibrationMode();
    });

    document.getElementById("btn-back-discovery").addEventListener("click", () => {
      this.audio.playClick(440);
      this.exitCalibrationMode();
    });

    document.getElementById("cal-form").addEventListener("submit", (e) => {
      e.preventDefault();
      this.verifyCalibration();
    });

    document.getElementById("btn-next-stage").addEventListener("click", () => {
      this.audio.playClick(700);
      this._advanceFromCurrentStage();
    });

    // Victory & Sandbox buttons
    document.getElementById("btn-unlock-sandbox").addEventListener("click", () => {
      this.audio.playClick(660);
      this.goToState("SANDBOX");
    });
    document.getElementById("btn-sandbox-to-victory").addEventListener("click", () => {
      this.audio.playClick();
      this.goToState("VICTORY");
    });
    document.getElementById("btn-replay-expedition").addEventListener("click", () => {
      this.audio.playClick(620);
      this.completedStages.clear();
      this.mistakes = { parallelogram: 0, special: 0, trapkite: 0, taxonomy: 0 };
      this.startTimeMs = Date.now();
      this.finishTimeMs = null;
      this.goToState("PROLOGUE");
    });

    // 2D CAD Canvas Pointer Events (Mouse + Touch)
    this.cadCanvas.addEventListener("pointerdown", (e) => this._onCanvasPointerDown(e));
    this.cadCanvas.addEventListener("pointermove", (e) => this._onCanvasPointerMove(e));
    this.cadCanvas.addEventListener("pointerup", (e) => this._onCanvasPointerUp(e));
    this.cadCanvas.addEventListener("pointercancel", (e) => this._onCanvasPointerUp(e));
  }

  _toggleAudioUI() {
    const on = this.audio.toggle();
    const titleBtn = document.getElementById("btn-title-audio");
    titleBtn.classList.toggle("on", on);
    document.getElementById("title-audio-label").textContent = on ? "AUDIO: ON" : "AUDIO: OFF";
    const icon = on ? "🔊" : "🔇";
    document.getElementById("btn-hud-audio").textContent = icon;
    document.getElementById("btn-finale-audio").textContent = icon;
  }

  toggleFullscreen() {
    const isFs = !!(document.fullscreenElement || document.webkitFullscreenElement);
    this.audio.playSwitch(!isFs);
    if (!isFs) {
      const root = document.documentElement;
      const req = root.requestFullscreen || root.webkitRequestFullscreen;
      if (req) Promise.resolve(req.call(root)).catch(() => {});
    } else {
      const exit = document.exitFullscreen || document.webkitExitFullscreen;
      if (exit) Promise.resolve(exit.call(document)).catch(() => {});
    }
  }

  _syncFullscreenUI() {
    const isFs = !!(document.fullscreenElement || document.webkitFullscreenElement);
    const icon = isFs ? "🗗" : "⛶";
    ["btn-title-fullscreen", "btn-hud-fullscreen", "btn-finale-fullscreen"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) {
        el.textContent = icon;
        el.classList.toggle("active", isFs);
        el.title = isFs ? "Exit Fullscreen (F / Esc)" : "Enter Fullscreen (F)";
      }
    });
    const settingsBtn = document.getElementById("btn-settings-fullscreen");
    const settingsLbl = document.getElementById("settings-fs-label");
    if (settingsBtn) settingsBtn.classList.toggle("on", isFs);
    if (settingsLbl) settingsLbl.textContent = isFs ? "FULLSCREEN: ON" : "FULLSCREEN: OFF";
    setTimeout(() => this._resizeAll(), 60);
  }

  _resizeAll() {
    this.titleRenderer.resize();
    this.cadRenderer.resize();
    this.solver.setBounds(this.cadRenderer.width, this.cadRenderer.height);
    this.victoryRenderer.resize();
    this.nodeGraph.resize();
  }

  // ==================== FINITE STATE MACHINE ====================

  goToState(stateId) {
    this.currentScreen = stateId;
    if (!this.startTimeMs && stateId !== "TITLE") {
      this.startTimeMs = Date.now();
    }

    // Track highest unlocked Codex index
    const chapterIdx = this.config.chapterOrder.findIndex((c) => c.id === stateId);
    if (chapterIdx > this.unlockedCodexStageIndex) {
      this.unlockedCodexStageIndex = chapterIdx;
    }
    if (stateId === "VICTORY" || stateId === "SANDBOX") {
      this.unlockedCodexStageIndex = this.config.chapterOrder.length;
    }

    // Switch visible screen section
    document.querySelectorAll(".screen").forEach((s) => s.classList.remove("active"));

    if (stateId === "TITLE") {
      document.getElementById("screen-title").classList.add("active");
      this._resizeAll();
      return;
    }

    if (stateId === "FINALE_NODE_TREE") {
      document.getElementById("screen-finale").classList.add("active");
      this._resizeAll();
      this.nodeGraph.init();
      return;
    }

    if (stateId === "VICTORY") {
      if (!this.finishTimeMs) this.finishTimeMs = Date.now();
      document.getElementById("screen-victory").classList.add("active");
      this._resizeAll();
      this._renderVictoryTelemetry();
      this.audio.playSuccess();
      return;
    }

    // PROLOGUE, STAGE_1..STAGE_5B, or SANDBOX -> Workstation screen
    document.getElementById("screen-workstation").classList.add("active");
    this.calibrationMode = false;
    this.invariantsObserved = false;
    this.stageDragDistance = 0;
    this.draggingVertex = null;
    this.hoveredVertex = null;

    const bodyEl = document.getElementById("workstation-body");
    const prologueHud = document.getElementById("prologue-hud");
    const sandboxBanner = document.getElementById("sandbox-banner");
    const sandboxPresets = document.getElementById("sandbox-presets");

    if (stateId === "PROLOGUE") {
      bodyEl.classList.add("prologue-mode");
      prologueHud.classList.remove("hidden");
      sandboxBanner.classList.add("hidden");
      sandboxPresets.classList.add("hidden");

      this.prologueDragSeconds = 0;
      this.prologueDraggedHandles.clear();
      this.prologueUnlocked = false;
      document.getElementById("btn-enter-act1").classList.add("hidden");
      document.getElementById("prologue-progress-note").classList.remove("hidden");
      document.getElementById("prologue-progress-note").textContent = "Drag 2 vertex handles or test instability for 3s…";

      this.switches = {
        onePairParallel: false,
        equalLegs: false,
        twoPairsParallel: false,
        rightAngles: false,
        fourEqualSides: false,
        adjacentEqual: false,
        showDiagonals: false
      };
      this.solver.setState("FREE_QUAD", true);
      document.getElementById("hud-stage-badge").textContent = this.config.stages.PROLOGUE.badge;
      this._renderProgressPips(0);
      this.typeDialogue("hud-dialogue-text", this.config.stages.PROLOGUE.dialogue);
      this._resizeAll();
      return;
    }

    // Standard Stage or Sandbox
    bodyEl.classList.remove("prologue-mode");
    prologueHud.classList.add("hidden");

    if (stateId === "SANDBOX") {
      sandboxBanner.classList.remove("hidden");
      sandboxPresets.classList.remove("hidden");
      document.getElementById("hud-stage-badge").textContent = "SANDBOX // FREE-DRAW CAD ENGINE";
      this._renderProgressPips(7);
      this.switches = {
        onePairParallel: false,
        equalLegs: false,
        twoPairsParallel: true,
        rightAngles: false,
        fourEqualSides: false,
        adjacentEqual: false,
        showDiagonals: true
      };
      this.solver.setState("PARALLELOGRAM", true);
      this._buildSandboxPresets();
      this._renderSwitches();
      this._showDiscoveryDock();
      document.getElementById("section-invariants").classList.add("hidden");
      document.getElementById("discovery-cta-box").classList.add("hidden");
      this.typeDialogue("hud-dialogue-text", "Welcome to the Free-Draw CAD Sandbox. Toggle any constraint switch or select any of the 8 parametric states freely.");
      this._resizeAll();
      return;
    }

    // Campaign Stage 1 - 5B
    sandboxBanner.classList.add("hidden");
    sandboxPresets.classList.add("hidden");
    document.getElementById("section-invariants").classList.remove("hidden");
    document.getElementById("discovery-cta-box").classList.remove("hidden");

    const stage = this.config.stages[stateId];
    document.getElementById("hud-stage-badge").textContent = stage.badge;
    this._renderProgressPips(stage.pipIndex);

    this.switches = {
      onePairParallel: false,
      equalLegs: false,
      twoPairsParallel: false,
      rightAngles: false,
      fourEqualSides: false,
      adjacentEqual: false,
      showDiagonals: false,
      ...stage.initialSwitches
    };
    this.solver.setState(stage.initialState, true);
    this._renderSwitches();
    this._showDiscoveryDock();
    this._renderInvariantsChecklist();
    this._updateSolverFooter();
    this.typeDialogue("hud-dialogue-text", stage.discoveryDialogue);
    this._resizeAll();
  }

  _advanceFromCurrentStage() {
    const order = [
      "PROLOGUE",
      "STAGE_1_PARALLELOGRAM",
      "STAGE_2_RECTANGLE",
      "STAGE_3_RHOMBUS",
      "STAGE_4_SQUARE",
      "STAGE_5A_ISO_TRAPEZOID",
      "STAGE_5B_KITE",
      "FINALE_NODE_TREE",
      "VICTORY"
    ];
    const idx = order.indexOf(this.currentScreen);
    if (idx >= 0 && idx + 1 < order.length) {
      this.goToState(order[idx + 1]);
    }
  }

  _renderProgressPips(activeIdx) {
    const el = document.getElementById("hud-progress-pips");
    el.innerHTML = "";
    for (let i = 0; i < 7; i++) {
      const pip = document.createElement("span");
      pip.className = "pip";
      if (i < activeIdx) pip.classList.add("done");
      else if (i === activeIdx) pip.classList.add("active");
      el.appendChild(pip);
    }
  }

  // ==================== LEFT DOCK SWITCHES ====================

  _buildSandboxPresets() {
    const wrap = document.getElementById("sandbox-presets");
    wrap.innerHTML = "";
    const presets = [
      { id: "FREE_QUAD", label: "Free Quad", sw: {} },
      { id: "TRAPEZOID", label: "Trapezoid", sw: { onePairParallel: true } },
      { id: "ISO_TRAPEZOID", label: "Iso Trap", sw: { onePairParallel: true, equalLegs: true } },
      { id: "PARALLELOGRAM", label: "Parallelogram", sw: { twoPairsParallel: true } },
      { id: "RECTANGLE", label: "Rectangle", sw: { twoPairsParallel: true, rightAngles: true } },
      { id: "RHOMBUS", label: "Rhombus", sw: { twoPairsParallel: true, fourEqualSides: true } },
      { id: "SQUARE", label: "Square", sw: { twoPairsParallel: true, rightAngles: true, fourEqualSides: true } },
      { id: "KITE", label: "Kite", sw: { adjacentEqual: true } }
    ];
    for (const p of presets) {
      const btn = document.createElement("button");
      btn.className = `preset-pill ${this.solver.state === p.id ? "active" : ""}`;
      btn.textContent = p.label;
      btn.addEventListener("click", () => {
        this.audio.playSwitch(true);
        const keepDiag = this.switches.showDiagonals;
        this.switches = {
          onePairParallel: false,
          equalLegs: false,
          twoPairsParallel: false,
          rightAngles: false,
          fourEqualSides: false,
          adjacentEqual: false,
          showDiagonals: keepDiag,
          ...p.sw
        };
        this.solver.setState(p.id, true);
        this._buildSandboxPresets();
        this._renderSwitches();
        this._updateSolverFooter();
      });
      wrap.appendChild(btn);
    }
  }

  _renderSwitches() {
    const list = document.getElementById("constraint-switches-list");
    list.innerHTML = "";
    const stage = this.config.stages[this.currentScreen];
    const isSandbox = this.currentScreen === "SANDBOX";

    for (const sw of this.config.switches) {
      const allowed = isSandbox || (stage && stage.allowedSwitches.includes(sw.id));
      const isOn = !!this.switches[sw.id];

      const row = document.createElement("div");
      row.className = `hw-switch ${isOn ? "active" : ""} ${!allowed || this.calibrationMode ? "locked" : ""}`;
      row.innerHTML = `
        <div class="hw-switch-left">
          <div class="hw-icon">${sw.icon}</div>
          <div class="hw-text">
            <div class="hw-label">${sw.label}</div>
            <div class="hw-sub">${sw.sub}</div>
          </div>
        </div>
        <div class="toggle-track"><div class="toggle-thumb"></div></div>
      `;

      row.addEventListener("click", () => {
        if (this.calibrationMode) {
          this._showCadTooltip("Mesh is frozen during Blueprint Calibration. Return to Discovery to toggle constraints.");
          return;
        }
        if (!allowed) {
          this._showCadTooltip(`Switch [${sw.label}] is not part of this Act's blueprint.`);
          return;
        }
        this._toggleSwitch(sw.id);
      });
      list.appendChild(row);
    }
    this._updateSolverFooter();
  }

  _toggleSwitch(id) {
    const nextVal = !this.switches[id];

    // Rule Enforcement & Conflict Checks
    if (id === "twoPairsParallel" && nextVal && (this.switches.onePairParallel || this.switches.adjacentEqual)) {
      this._showCadTooltip("Cannot lock 2 pairs parallel while 1-pair Trapezoid or Kite lock is active (DepEd Exclusive Definition).");
      return;
    }
    if (id === "onePairParallel" && nextVal && (this.switches.twoPairsParallel || this.switches.adjacentEqual)) {
      this._showCadTooltip("Cannot lock 1 pair parallel (exclusive Trapezoid) while 2-pair Parallelogram or Kite lock is active.");
      return;
    }
    if (id === "equalLegs" && nextVal && !this.switches.onePairParallel) {
      this._showCadTooltip("Engage [Lock 1 Pair Parallel] first to establish a Trapezoid before locking equal legs.");
      return;
    }
    if ((id === "rightAngles" || id === "fourEqualSides") && nextVal && !this.switches.twoPairsParallel) {
      this._showCadTooltip("Engage [Lock 2 Pairs Parallel] first to form a Parallelogram base before adding special locks.");
      return;
    }
    if (id === "adjacentEqual" && nextVal && (this.switches.onePairParallel || this.switches.twoPairsParallel)) {
      this._showCadTooltip("Cannot lock Kite adjacent symmetry while parallel-side locks are active.");
      return;
    }

    this.switches[id] = nextVal;

    // Cascade turn-off of dependent sub-locks
    if (id === "onePairParallel" && !nextVal) {
      this.switches.equalLegs = false;
    }
    if (id === "twoPairsParallel" && !nextVal) {
      this.switches.rightAngles = false;
      this.switches.fourEqualSides = false;
    }

    const resolvedState = this._resolveStateFromSwitches();
    const stateChanged = resolvedState !== this.solver.state;
    this.audio.playSwitch(nextVal);

    if (stateChanged) {
      this.solver.setState(resolvedState, false);
      this.cadRenderer.spawnBurst({ x: 0, y: 0 }, this.config.theme.cyan, 16);
    }

    this._renderSwitches();
    if (this.currentScreen === "SANDBOX") {
      this._buildSandboxPresets();
    }
    this._checkDiscoveryUnlock();
  }

  _resolveStateFromSwitches() {
    const s = this.switches;
    if (s.adjacentEqual) return "KITE";
    if (s.onePairParallel && s.equalLegs) return "ISO_TRAPEZOID";
    if (s.onePairParallel) return "TRAPEZOID";
    if (s.twoPairsParallel && s.rightAngles && s.fourEqualSides) return "SQUARE";
    if (s.twoPairsParallel && s.rightAngles) return "RECTANGLE";
    if (s.twoPairsParallel && s.fourEqualSides) return "RHOMBUS";
    if (s.twoPairsParallel) return "PARALLELOGRAM";
    return "FREE_QUAD";
  }

  _showCadTooltip(msg) {
    this.audio.playError();
    const el = document.getElementById("cad-tooltip");
    el.textContent = msg;
    el.classList.remove("hidden");
    clearTimeout(this._tooltipTimer);
    this._tooltipTimer = setTimeout(() => el.classList.add("hidden"), 3600);
  }

  _updateSolverFooter() {
    const info = this.config.states[this.solver.state];
    if (!info) return;
    document.getElementById("active-solver-name").textContent = `${info.code}: ${info.shortName.toUpperCase()}`;
    document.getElementById("active-solver-desc").textContent = info.summary;
  }

  // ==================== DISCOVERY & CALIBRATION DOCK ====================

  _showDiscoveryDock() {
    document.getElementById("inspector-discovery").classList.remove("hidden");
    document.getElementById("inspector-calibration").classList.add("hidden");
    document.getElementById("right-dock-title").textContent = "LIVE INSPECTOR";
    document.getElementById("right-dock-mode").textContent = "DISCOVERY";
  }

  _renderInvariantsChecklist() {
    const stage = this.config.stages[this.currentScreen];
    const list = document.getElementById("invariants-checklist");
    const cta = document.getElementById("btn-to-calibration");
    if (!stage || !stage.invariantsToObserve) return;

    list.innerHTML = "";
    for (const inv of stage.invariantsToObserve) {
      const card = document.createElement("div");
      card.className = `inv-item ${this.invariantsObserved ? "locked-inv" : ""}`;
      card.innerHTML = `
        <div class="inv-item-top">
          <span class="inv-formula">${inv.label}</span>
          <span class="inv-pill">${this.invariantsObserved ? "LOCKED INVARIANT" : "PENDING"}</span>
        </div>
        <div class="inv-desc">${inv.desc}</div>
      `;
      list.appendChild(card);
    }

    if (this.invariantsObserved) {
      cta.disabled = false;
      cta.textContent = "PROCEED TO CALIBRATION →";
      cta.classList.add("pulse-cta");
    } else {
      cta.disabled = true;
      cta.classList.remove("pulse-cta");
      cta.textContent =
        this.solver.state === stage.targetState
          ? "DRAG A VERTEX TO TEST INVARIANTS"
          : "ENGAGE CONSTRAINT TO OBSERVE";
    }
  }

  _checkDiscoveryUnlock() {
    const stage = this.config.stages[this.currentScreen];
    if (!stage || !stage.targetState || this.invariantsObserved) return;

    const reqMet =
      this.solver.state === stage.targetState &&
      (!stage.requiredSwitches.includes("showDiagonals") || this.switches.showDiagonals);

    if (reqMet && this.stageDragDistance >= 14) {
      this.invariantsObserved = true;
      this.audio.playInvariantLock();
      this.cadRenderer.spawnBurst({ x: 0, y: 0 }, this.config.theme.gold, 28);
      this.cadRenderer.triggerFlash(this.config.theme.gold);
      this._renderInvariantsChecklist();
      this.typeDialogue(
        "hud-dialogue-text",
        "All invariants confirmed! Even as you deform the mesh, those rules stay locked. Click [PROCEED TO CALIBRATION →]."
      );
    } else {
      this._renderInvariantsChecklist();
    }
  }

  enterCalibrationMode() {
    const stage = this.config.stages[this.currentScreen];
    if (!stage || !stage.calibration) return;

    this.calibrationMode = true;
    this.draggingVertex = null;
    this.hoveredVertex = null;

    // Ensure diagonals are visible for stages that reference E/AC/BD
    if (stage.requiredSwitches.includes("showDiagonals") || stage.targetState === "KITE") {
      this.switches.showDiagonals = true;
    }

    this.solver.setExactPreset(stage.targetState, stage.calibration.meshPreset);
    this._renderSwitches();

    document.getElementById("inspector-discovery").classList.add("hidden");
    document.getElementById("inspector-calibration").classList.remove("hidden");
    document.getElementById("right-dock-title").textContent = "CALIBRATION TERMINAL";
    document.getElementById("right-dock-mode").textContent = "PUZZLE";
    document.getElementById("cal-minted-box").classList.add("hidden");
    document.getElementById("cal-feedback").classList.add("hidden");
    document.getElementById("btn-verify-blueprint").disabled = false;

    // Populate givens
    const givensEl = document.getElementById("cal-givens-list");
    givensEl.innerHTML = stage.calibration.givens
      .map((g) => `<div class="cal-given-row"><span>${g.label}</span><strong>${g.value}</strong></div>`)
      .join("");

    // Populate numeric inputs
    const inputsEl = document.getElementById("cal-inputs-list");
    inputsEl.innerHTML = stage.calibration.inputs
      .map(
        (inp) => `
        <div class="cal-field">
          <label for="cal-in-${inp.id}"><span>${inp.label}</span><span>?</span></label>
          <div class="cal-input-wrap" id="cal-wrap-${inp.id}">
            <input id="cal-in-${inp.id}" data-input-id="${inp.id}" type="number" step="any" placeholder="Enter value…" required />
            <span class="cal-unit">${inp.unit}</span>
          </div>
        </div>
      `
      )
      .join("");

    this.typeDialogue("hud-dialogue-text", stage.calibrationDialogue);
    const firstInput = inputsEl.querySelector("input");
    if (firstInput) firstInput.focus();
  }

  exitCalibrationMode() {
    this.calibrationMode = false;
    this._showDiscoveryDock();
    this._renderSwitches();
    const stage = this.config.stages[this.currentScreen];
    if (stage) this.typeDialogue("hud-dialogue-text", stage.discoveryDialogue);
  }

  verifyCalibration() {
    const stage = this.config.stages[this.currentScreen];
    if (!stage || !stage.calibration) return;

    const tol = this.config.meta.numericTolerance;
    let allCorrect = true;
    let firstHint = "";

    for (const inp of stage.calibration.inputs) {
      const inputEl = document.getElementById(`cal-in-${inp.id}`);
      const wrapEl = document.getElementById(`cal-wrap-${inp.id}`);
      const val = parseFloat(inputEl.value);
      const isOk = !Number.isNaN(val) && Math.abs(val - inp.answer) <= tol;

      wrapEl.classList.remove("error", "correct");
      if (isOk) {
        wrapEl.classList.add("correct");
      } else {
        wrapEl.classList.add("error");
        allCorrect = false;
        if (!firstHint) firstHint = `${inp.label}: ${inp.hint}`;
      }
    }

    const fb = document.getElementById("cal-feedback");
    fb.classList.remove("hidden", "err", "ok");

    if (!allCorrect) {
      this.audio.playError();
      this.cadRenderer.triggerFlash(this.config.theme.crimson);
      this.recordMistake(stage.pillar);
      fb.classList.add("err");
      fb.textContent = `Calibration mismatch — ${firstHint}`;
      this.typeDialogue("hud-dialogue-text", `Check your math! ${firstHint}`);
      return;
    }

    // Success!
    this.audio.playSuccess();
    this.completedStages.add(stage.id);
    this.cadRenderer.spawnBurst({ x: 0, y: 0 }, this.config.theme.emerald, 36);
    this.cadRenderer.spawnBurst({ x: 0, y: 0 }, this.config.theme.gold, 24);
    this.cadRenderer.triggerFlash(this.config.theme.emerald);

    fb.classList.add("ok");
    fb.textContent = "BLUEPRINT VERIFIED — ALL TOLERANCES WITHIN SPEC!";
    document.getElementById("btn-verify-blueprint").disabled = true;

    const mintedBox = document.getElementById("cal-minted-box");
    mintedBox.classList.remove("hidden");
    document.getElementById("minted-sigil-title").textContent = `${stage.sigilName.toUpperCase()} MINTED!`;
    document.getElementById("minted-sigil-desc").textContent =
      stage.id === "STAGE_5B_KITE"
        ? "All 7 Lineage Sigils forged! The Tree of Lineage awaits."
        : "Sigil stored in your Guild Forge for the Tree of Lineage.";
    document.getElementById("btn-next-stage").textContent =
      stage.id === "STAGE_5B_KITE" ? "ENTER FINALE: TREE OF LINEAGE →" : "PROCEED TO NEXT ACT →";

    this.typeDialogue("hud-dialogue-text", `Blueprint locked and ${stage.sigilName} forged! Ready for the next structure.`);
  }

  // ==================== LIVE INSPECTOR RENDERING ====================

  _updateLiveInspector(metrics) {
    if (this.currentScreen === "PROLOGUE") {
      const s = metrics.sides;
      const a = metrics.angles;
      document.getElementById("prologue-live-stats").innerHTML = `
        <span class="pstat">AB: <strong>${s.AB.toFixed(1)}</strong></span>
        <span class="pstat">BC: <strong>${s.BC.toFixed(1)}</strong></span>
        <span class="pstat">CD: <strong>${s.CD.toFixed(1)}</strong></span>
        <span class="pstat">DA: <strong>${s.DA.toFixed(1)}</strong></span>
        <span class="pstat">∠A: <strong>${a.A.toFixed(0)}°</strong></span>
        <span class="pstat">∠B: <strong>${a.B.toFixed(0)}°</strong></span>
        <span class="pstat">∠C: <strong>${a.C.toFixed(0)}°</strong></span>
        <span class="pstat">∠D: <strong>${a.D.toFixed(0)}°</strong></span>
        <span class="pstat gold">Σ∠: <strong>${a.sum.toFixed(1)}°</strong></span>
      `;
      return;
    }

    if (this.calibrationMode) return;

    const s = metrics.sides;
    const a = metrics.angles;
    const d = metrics.diagonals;
    const inv = metrics.invariants;
    const st = this.solver.state;

    const sideGold =
      st === "PARALLELOGRAM" || st === "RECTANGLE" || st === "RHOMBUS" || st === "SQUARE" || st === "KITE";
    const legGold = st === "ISO_TRAPEZOID";

    document.getElementById("table-sides").innerHTML = `
      <div class="metric-row ${sideGold ? "invariant-gold" : ""}"><span class="metric-k">AB</span><span class="metric-v">${s.AB.toFixed(1)}</span></div>
      <div class="metric-row ${sideGold ? "invariant-gold" : ""}"><span class="metric-k">CD</span><span class="metric-v">${s.CD.toFixed(1)}</span></div>
      <div class="metric-row ${sideGold || legGold ? "invariant-gold" : ""}"><span class="metric-k">BC</span><span class="metric-v">${s.BC.toFixed(1)}</span></div>
      <div class="metric-row ${sideGold || legGold ? "invariant-gold" : ""}"><span class="metric-k">DA</span><span class="metric-v">${s.DA.toFixed(1)}</span></div>
      <div class="metric-row full"><span class="metric-k">Perimeter</span><span class="metric-v">${s.perimeter.toFixed(1)} u</span></div>
    `;

    const angOppGold = st === "PARALLELOGRAM" || st === "RECTANGLE" || st === "RHOMBUS" || st === "SQUARE";
    const baseAngGold = st === "ISO_TRAPEZOID";
    const consecText = `${(a.A + a.B).toFixed(1)}°`;

    document.getElementById("table-angles").innerHTML = `
      <div class="metric-row ${angOppGold || baseAngGold ? "invariant-gold" : ""}"><span class="metric-k">m∠A</span><span class="metric-v">${a.A.toFixed(1)}°</span></div>
      <div class="metric-row ${angOppGold || baseAngGold ? "invariant-gold" : ""}"><span class="metric-k">m∠B</span><span class="metric-v">${a.B.toFixed(1)}°</span></div>
      <div class="metric-row ${angOppGold || baseAngGold ? "invariant-gold" : ""}"><span class="metric-k">m∠C</span><span class="metric-v">${a.C.toFixed(1)}°</span></div>
      <div class="metric-row ${angOppGold || baseAngGold ? "invariant-gold" : ""}"><span class="metric-k">m∠D</span><span class="metric-v">${a.D.toFixed(1)}°</span></div>
      ${
        angOppGold
          ? `<div class="metric-row full invariant-gold"><span class="metric-k">m∠A + m∠B</span><span class="metric-v">${consecText}<span class="inv-badge">INVARIANT</span></span></div>`
          : `<div class="metric-row full invariant-gold"><span class="metric-k">Angle Sum</span><span class="metric-v">${a.sum.toFixed(1)}°<span class="inv-badge">360°</span></span></div>`
      }
    `;

    const diagSection = document.getElementById("section-diagonals");
    if (this.switches.showDiagonals || st === "KITE") {
      diagSection.classList.remove("hidden");
      const diagEqGold = st === "RECTANGLE" || st === "SQUARE";
      const bisectGold = st === "PARALLELOGRAM" || st === "RECTANGLE" || st === "RHOMBUS" || st === "SQUARE";
      const perpGold = st === "RHOMBUS" || st === "SQUARE" || st === "KITE";

      document.getElementById("table-diagonals").innerHTML = `
        <div class="metric-row ${diagEqGold ? "invariant-gold" : ""}"><span class="metric-k">AC</span><span class="metric-v">${d.AC.toFixed(1)}</span></div>
        <div class="metric-row ${diagEqGold ? "invariant-gold" : ""}"><span class="metric-k">BD</span><span class="metric-v">${d.BD.toFixed(1)}</span></div>
        <div class="metric-row ${bisectGold ? "invariant-gold" : ""}"><span class="metric-k">AE / EC</span><span class="metric-v">${d.AE.toFixed(1)} / ${d.EC.toFixed(1)}</span></div>
        <div class="metric-row ${bisectGold || st === "KITE" ? "invariant-gold" : ""}"><span class="metric-k">BE / ED</span><span class="metric-v">${d.BE.toFixed(1)} / ${d.ED.toFixed(1)}</span></div>
        <div class="metric-row full ${perpGold ? "invariant-gold" : ""}"><span class="metric-k">m∠AEB (Center)</span><span class="metric-v">${a.AEB.toFixed(1)}°${perpGold ? '<span class="inv-badge">90° PERP</span>' : ""}</span></div>
        ${
          st === "RHOMBUS" || st === "SQUARE"
            ? `<div class="metric-row full invariant-gold"><span class="metric-k">∠BAC / ∠CAD</span><span class="metric-v">${a.BAC.toFixed(1)}° / ${a.CAD.toFixed(1)}°<span class="inv-badge">BISECTED</span></span></div>`
            : ""
        }
      `;
    } else {
      diagSection.classList.add("hidden");
    }

    // Midsegment section for Trapezoid / Isosceles Trapezoid
    const midSec = document.getElementById("section-midsegment");
    if (st === "TRAPEZOID" || st === "ISO_TRAPEZOID") {
      midSec.classList.remove("hidden");
      const avg = (s.AB + s.CD) / 2;
      document.getElementById("table-midsegment").innerHTML = `
        <div class="metric-row full invariant-gold"><span class="metric-k">Midsegment MN</span><span class="metric-v">${metrics.midsegment.MN.toFixed(1)} u<span class="inv-badge">INVARIANT</span></span></div>
        <div class="metric-row full"><span class="metric-k">(AB + DC) / 2</span><span class="metric-v">(${s.AB.toFixed(1)} + ${s.CD.toFixed(1)}) / 2 = ${avg.toFixed(1)}</span></div>
      `;
    } else {
      midSec.classList.add("hidden");
    }
  }

  // ==================== CANVAS POINTER INTERACTION ====================

  _getPointerWorld(e) {
    const rect = this.cadCanvas.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    return this.cadRenderer.screenToWorld(sx, sy);
  }

  _hitTestVertex(worldPt) {
    let bestKey = null;
    let bestDist = 26;
    for (const k of ["A", "B", "C", "D"]) {
      const v = this.solver.displayVertices[k];
      const d = Math.hypot(worldPt.x - v.x, worldPt.y - v.y);
      if (d < bestDist) {
        bestDist = d;
        bestKey = k;
      }
    }
    return bestKey;
  }

  _onCanvasPointerDown(e) {
    if (this.calibrationMode) return;
    const worldPt = this._getPointerWorld(e);
    const hit = this._hitTestVertex(worldPt);
    if (hit) {
      this.draggingVertex = hit;
      this._lastDragPt = worldPt;
      this.cadCanvas.setPointerCapture(e.pointerId);
      this.cadCanvas.style.cursor = "grabbing";
      this.audio.playSnap();
    }
  }

  _onCanvasPointerMove(e) {
    if (this.calibrationMode) {
      this.cadCanvas.style.cursor = "default";
      return;
    }
    const worldPt = this._getPointerWorld(e);

    if (this.draggingVertex) {
      const moved = this.solver.dragVertex(this.draggingVertex, worldPt.x, worldPt.y, this.snapGrid);
      if (moved && this._lastDragPt) {
        const delta = Math.hypot(worldPt.x - this._lastDragPt.x, worldPt.y - this._lastDragPt.y);
        if (this.currentScreen === "PROLOGUE") {
          this.prologueDraggedHandles.add(this.draggingVertex);
        } else {
          const stage = this.config.stages[this.currentScreen];
          if (stage && this.solver.state === stage.targetState) {
            this.stageDragDistance += delta;
            this._checkDiscoveryUnlock();
          }
        }
        if (this.snapGrid && delta > 12) this.audio.playSnap();
      }
      this._lastDragPt = worldPt;
      return;
    }

    const hit = this._hitTestVertex(worldPt);
    this.hoveredVertex = hit;
    this.cadCanvas.style.cursor = hit ? "grab" : "crosshair";
  }

  _onCanvasPointerUp(e) {
    if (this.draggingVertex) {
      this.draggingVertex = null;
      this._lastDragPt = null;
      try {
        this.cadCanvas.releasePointerCapture(e.pointerId);
      } catch (_) {}
      this.cadCanvas.style.cursor = "crosshair";
    }
  }

  // ==================== DIALOGUE, MODALS & TELEMETRY ====================

  typeDialogue(elId, fullText) {
    const el = document.getElementById(elId);
    if (!el) return;
    clearInterval(this._typeTimers[elId]);
    el.title = fullText;
    el.textContent = "";
    let i = 0;
    this._typeTimers[elId] = setInterval(() => {
      i += 2;
      el.textContent = fullText.slice(0, i);
      if (i % 6 === 0) this.audio.playTypeBlip();
      if (i >= fullText.length) {
        el.textContent = fullText;
        clearInterval(this._typeTimers[elId]);
      }
    }, 16);
  }

  _buildChapterModal() {
    const grid = document.getElementById("chapter-list");
    grid.innerHTML = "";
    for (const ch of this.config.chapterOrder) {
      const btn = document.createElement("button");
      btn.className = "chapter-btn";
      btn.innerHTML = `
        <div class="chapter-btn-badge">${ch.badge}</div>
        <div class="chapter-btn-title">${ch.title}</div>
        <div class="chapter-btn-sub">${ch.subtitle}</div>
      `;
      btn.addEventListener("click", () => {
        this.audio.playClick(600);
        this.closeChapterModal();
        this.goToState(ch.id);
      });
      grid.appendChild(btn);
    }
  }

  openSettingsModal() {
    document.getElementById("modal-settings").classList.remove("hidden");
  }

  closeSettingsModal() {
    document.getElementById("modal-settings").classList.add("hidden");
  }

  openChapterModal() {
    document.getElementById("modal-chapters").classList.remove("hidden");
  }

  closeChapterModal() {
    document.getElementById("modal-chapters").classList.add("hidden");
  }

  openCodex() {
    this.audio.playClick(540);
    const list = document.getElementById("codex-list");
    list.innerHTML = "";

    const stageOrder = this.config.chapterOrder.map((c) => c.id);
    for (const entry of this.config.codexEntries) {
      const reqIdx = stageOrder.indexOf(entry.stageUnlock);
      const isUnlocked = reqIdx <= this.unlockedCodexStageIndex || this.currentScreen === "SANDBOX";
      const card = document.createElement("div");
      card.className = `codex-card ${isUnlocked ? "unlocked" : "locked"}`;
      card.innerHTML = `
        <div class="codex-card-head">
          <span class="codex-card-title">${isUnlocked ? entry.title : "🔒 CLASSIFIED THEOREM"}</span>
          <span class="codex-std">${entry.standard}</span>
        </div>
        <div class="codex-formula">${isUnlocked ? entry.formula : "Progress through the Guild Acts to unlock."}</div>
        <div class="codex-desc">${isUnlocked ? entry.desc : ""}</div>
      `;
      list.appendChild(card);
    }

    document.getElementById("codex-backdrop").classList.remove("hidden");
    document.getElementById("codex-drawer").classList.remove("hidden");
  }

  closeCodex() {
    document.getElementById("codex-backdrop").classList.add("hidden");
    document.getElementById("codex-drawer").classList.add("hidden");
  }

  recordMistake(pillar) {
    if (pillar && Object.prototype.hasOwnProperty.call(this.mistakes, pillar)) {
      this.mistakes[pillar]++;
    }
  }

  _renderVictoryTelemetry() {
    const score = (m) => Math.max(60, 100 - m * 8);
    const pillars = [
      { label: "Parallelogram Invariants (G9-Q2-MG-06)", val: score(this.mistakes.parallelogram) },
      { label: "Special Parallelograms (G9-Q2-MG-07/08)", val: score(this.mistakes.special) },
      { label: "Trapezoids & Kites (G9-Q2-MG-10)", val: score(this.mistakes.trapkite) },
      { label: "Taxonomy & Inheritance (G9-Q2-MG-11)", val: score(this.mistakes.taxonomy) }
    ];

    const wrap = document.getElementById("victory-pillars");
    wrap.innerHTML = pillars
      .map(
        (p) => `
        <div class="pillar-row">
          <div class="pillar-head"><span>${p.label}</span><strong style="color:#10B981">${p.val}%</strong></div>
          <div class="pillar-bar"><div class="pillar-fill" style="width:${p.val}%"></div></div>
        </div>
      `
      )
      .join("");

    const avg = Math.round(pillars.reduce((acc, p) => acc + p.val, 0) / pillars.length);
    document.getElementById("stat-overall").textContent = `${avg}%`;

    const elapsedSec = Math.max(1, Math.round(((this.finishTimeMs || Date.now()) - (this.startTimeMs || Date.now())) / 1000));
    const mins = String(Math.floor(elapsedSec / 60)).padStart(2, "0");
    const secs = String(elapsedSec % 60).padStart(2, "0");
    document.getElementById("stat-time").textContent = `${mins}:${secs}`;
  }

  // ==================== 60 FPS MASTER LOOP ====================

  _loop(ts) {
    const dt = Math.min(0.05, (ts - this._lastFrameTs) / 1000);
    this._lastFrameTs = ts;
    const tSec = ts / 1000;

    if (this.currentScreen === "TITLE") {
      this.titleRenderer.renderTitleDemo(tSec);
    } else if (this.currentScreen === "FINALE_NODE_TREE") {
      this.nodeGraph.renderFrame(tSec);
    } else if (this.currentScreen === "VICTORY") {
      this.victoryRenderer.renderVictorySeal(tSec);
    } else {
      // PROLOGUE, STAGE_1..5B, SANDBOX
      if (this.currentScreen === "PROLOGUE" && this.draggingVertex && !this.prologueUnlocked) {
        this.prologueDragSeconds += dt;
        const pct = Math.min(100, Math.round((this.prologueDragSeconds / 3.0) * 100));
        document.getElementById("prologue-progress-note").textContent =
          `Testing instability… ${pct}% (Handles tested: ${this.prologueDraggedHandles.size}/2)`;

        if (this.prologueDragSeconds >= 3.0 || this.prologueDraggedHandles.size >= 2) {
          this.prologueUnlocked = true;
          this.audio.playInvariantLock();
          document.getElementById("prologue-progress-note").classList.add("hidden");
          const cta = document.getElementById("btn-enter-act1");
          cta.classList.remove("hidden");
          cta.classList.add("pulse-cta");
          this.typeDialogue("hud-dialogue-text", this.config.stages.PROLOGUE.completeDialogue);
        }
      }

      this.solver.stepInterpolation(!!this.draggingVertex);
      const metrics = this.solver.computeMetrics(true);
      const stage = this.config.stages[this.currentScreen];

      this.cadRenderer.renderWorkstation({
        solver: this.solver,
        metrics,
        showDiagonals: this.switches.showDiagonals,
        hoveredVertex: this.hoveredVertex,
        draggingVertex: this.draggingVertex,
        calibrationMode: this.calibrationMode,
        calibrationConfig: stage ? stage.calibration : null,
        snapGrid: this.snapGrid
      });

      this._updateLiveInspector(metrics);
    }

    requestAnimationFrame((nextTs) => this._loop(nextTs));
  }
};

// Boot once DOM is ready
window.addEventListener("DOMContentLoaded", () => {
  window.quadraApp = new window.Quadra.GameApp();
});
