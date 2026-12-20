/**
 * THE ARCHITECT'S SEAL: QUADRA
 * Blender Geometry-Nodes Style Lineage Tree Engine (FINALE_NODE_TREE)
 * -------------------------------------------------------------------
 * Renders Bezier noodles + golden inheritance energy pulses on Canvas,
 * paired with interactive pointer-driven Sigil sockets, 3-way Logic
 * Conduit Switches, and Minimal-Constraint Mystery Blueprints.
 */

window.Quadra = window.Quadra || {};

window.Quadra.NodeGraphEngine = class NodeGraphEngine {
  constructor(opts) {
    this.config = opts.config;
    this.audio = opts.audio;
    this.onDialogue = opts.onDialogue;
    this.onMistake = opts.onMistake;
    this.onComplete = opts.onComplete;

    this.stageEl = document.getElementById("finale-graph-stage");
    this.wireCanvas = document.getElementById("finale-wire-canvas");
    this.wireCtx = this.wireCanvas.getContext("2d");
    this.nodesLayer = document.getElementById("finale-nodes-layer");
    this.conduitsLayer = document.getElementById("finale-conduits-layer");
    this.sigilDock = document.getElementById("finale-sigil-dock");
    this.actionBar = document.getElementById("finale-action-bar");
    this.mysteryPanel = document.getElementById("finale-mystery-panel");
    this.mysteryCanvas = document.getElementById("mystery-cad-canvas");
    this.mysteryRenderer = new window.Quadra.CADRenderer(this.mysteryCanvas, this.config);

    this.trial = 1; // 1 = Sigils, 2 = Conduits, 3 = Mysteries
    this.placements = {}; // nodeId -> sigilId
    this.selectedSigil = null;
    this.conduitValues = {}; // conduitId -> "ALWAYS" | "SOMETIMES" | "NEVER"
    this.mysteryIndex = 0;
    this.energized = false;
    this.activeBranchLens = "all"; // all | parallelogram | trapezoid | kite
    this.guideDismissed = false;
    this.mysteryDismissed = false;

    this.pulses = [];
    this.width = 900;
    this.height = 520;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    // Drag ghost state
    this.dragState = null;
    this._boundPointerMove = this._onPointerMove.bind(this);
    this._boundPointerUp = this._onPointerUp.bind(this);
    this._bindBranchLensButtons();
    this._bindDismissButtons();
  }

  _bindDismissButtons() {
    const btnHideGuide = document.getElementById("btn-hide-finale-guide");
    const btnShowGuide = document.getElementById("btn-show-finale-guide");
    const btnHideMystery = document.getElementById("btn-hide-mystery-panel");
    const btnShowMystery = document.getElementById("btn-show-mystery-panel");

    if (btnHideGuide) {
      btnHideGuide.addEventListener("click", () => {
        this.audio.playClick(440);
        this.guideDismissed = true;
        this._syncFinaleOverlayVisibility();
      });
    }
    if (btnShowGuide) {
      btnShowGuide.addEventListener("click", () => {
        this.audio.playClick(600);
        this.guideDismissed = false;
        this._syncFinaleOverlayVisibility();
      });
    }
    if (btnHideMystery) {
      btnHideMystery.addEventListener("click", () => {
        this.audio.playClick(440);
        this.mysteryDismissed = true;
        this._syncFinaleOverlayVisibility();
      });
    }
    if (btnShowMystery) {
      btnShowMystery.addEventListener("click", () => {
        this.audio.playClick(600);
        this.mysteryDismissed = false;
        this._syncFinaleOverlayVisibility();
      });
    }
  }

  _syncFinaleOverlayVisibility() {
    const topOverlay = document.getElementById("finale-top-overlay");
    const showGuideBtn = document.getElementById("btn-show-finale-guide");
    const showMysteryBtn = document.getElementById("btn-show-mystery-panel");
    const showMysteryLbl = document.getElementById("reopen-mystery-label");

    if (topOverlay) topOverlay.classList.toggle("hidden", this.guideDismissed);
    if (showGuideBtn) showGuideBtn.classList.toggle("hidden", !this.guideDismissed);

    const mysteryActive = this.trial === 3 && this.mysteryIndex < this.config.finale.mysteries.length;
    if (this.mysteryPanel) {
      this.mysteryPanel.style.display = mysteryActive && !this.mysteryDismissed ? "flex" : "none";
    }
    if (showMysteryBtn) {
      showMysteryBtn.classList.toggle("hidden", !(mysteryActive && this.mysteryDismissed));
    }
    if (showMysteryLbl && mysteryActive) {
      showMysteryLbl.textContent = `SHOW BLUEPRINT (${this.mysteryIndex + 1}/3)`;
    }
    if (mysteryActive && !this.mysteryDismissed) {
      requestAnimationFrame(() => {
        this.mysteryRenderer.resize();
        this._renderMysteryPreview();
      });
    }
  }

  _bindBranchLensButtons() {
    const bar = document.getElementById("finale-lens-bar");
    if (!bar) return;
    bar.querySelectorAll("[data-branch-lens]").forEach((btn) => {
      btn.addEventListener("click", () => {
        this.audio.playSnap();
        this.setBranchLens(btn.dataset.branchLens || "all");
      });
    });
  }

  setBranchLens(lens) {
    this.activeBranchLens = lens || "all";
    const bar = document.getElementById("finale-lens-bar");
    if (bar) {
      bar.querySelectorAll("[data-branch-lens]").forEach((btn) => {
        btn.classList.toggle("active", btn.dataset.branchLens === this.activeBranchLens);
      });
    }
    this._applyBranchLensToNodes();
  }

  _getBranchNodeSet(lens) {
    if (lens === "parallelogram") return new Set(["QUADRILATERAL", "PARALLELOGRAM", "RECTANGLE", "RHOMBUS", "SQUARE"]);
    if (lens === "trapezoid") return new Set(["QUADRILATERAL", "TRAPEZOID", "ISO_TRAPEZOID"]);
    if (lens === "kite") return new Set(["QUADRILATERAL", "KITE"]);
    return null;
  }

  _applyBranchLensToNodes() {
    const allowed = this._getBranchNodeSet(this.activeBranchLens);
    if (!this.nodesLayer) return;
    this.nodesLayer.querySelectorAll(".node-card").forEach((card) => {
      const id = card.dataset.nodeId;
      if (!allowed) {
        card.classList.remove("branch-dimmed", "branch-highlighted");
      } else if (allowed.has(id)) {
        card.classList.remove("branch-dimmed");
        card.classList.add("branch-highlighted");
      } else {
        card.classList.remove("branch-highlighted");
        card.classList.add("branch-dimmed");
      }
    });
  }

  init() {
    this.trial = 1;
    this.placements = {};
    this.selectedSigil = null;
    this.conduitValues = {};
    this.mysteryIndex = 0;
    this.energized = false;
    this.guideDismissed = false;
    this.mysteryDismissed = false;
    this.pulses = [];

    this.resize();
    this._renderAll();
    this._syncFinaleTreeVisuals();
    this._syncFinaleOverlayVisibility();
    this.onDialogue(this.config.finale.trial1Dialogue);
  }

  _syncFinaleTreeVisuals() {
    const bgEl = document.getElementById("finale-tree-bg");
    if (bgEl) {
      bgEl.classList.toggle("is-energized", !!this.energized);
      bgEl.classList.toggle("is-trial3", this.trial === 3);
    }
    const cueEl = document.getElementById("finale-step-cue");
    if (cueEl) {
      if (this.trial === 1) {
        const placed = Object.keys(this.placements).length;
        cueEl.innerHTML = `<strong>STEP 1 / 3 &middot; RESTORE THE TREE BRANCHES (${placed}/7)</strong> — Drag each glowing Sigil from the dock below onto its matching crystal socket on the Tree of Lineage.`;
      } else if (this.trial === 2) {
        cueEl.innerHTML = `<strong>STEP 2 / 3 &middot; TEST LINEAGE CONDUITS</strong> — Click each switch along the Tree branches to choose <em>ALWAYS</em>, <em>SOMETIMES</em>, or <em>NEVER</em>, then click <em>TEST CONDUITS</em>.`;
      } else {
        cueEl.innerHTML = `<strong>STEP 3 / 3 &middot; CLASSIFY MYSTERY BLUEPRINTS (${this.mysteryIndex + 1}/3)</strong> — Inspect the tick marks on the right and click the matching branch socket on the Tree!`;
      }
    }
  }

  resize() {
    if (!this.stageEl || !this.wireCanvas) return;
    const rect = this.stageEl.getBoundingClientRect();
    if (rect.width < 20 || rect.height < 20) return;
    this.width = rect.width;
    this.height = rect.height;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.wireCanvas.width = Math.round(this.width * this.dpr);
    this.wireCanvas.height = Math.round(this.height * this.dpr);
    this._positionNodes();
    this._positionConduits();
    if (this.trial === 3) {
      this.mysteryRenderer.resize();
      this._renderMysteryPreview();
    }
  }

  _getNodePixelPos(nodeDef) {
    // Responsive horizontal & vertical padding so all 3 tree columns stay clear on phones & PCs
    const isNarrow = this.width < 640;
    const padX = isNarrow ? Math.max(54, this.width * 0.145) : Math.min(95, this.width * 0.11);
    const padTop = isNarrow ? 74 : 68;
    const padBottom = isNarrow ? 34 : 44;
    return {
      x: padX + (this.width - padX * 2) * ((nodeDef.x - 0.12) / 0.76),
      y: padTop + (this.height - padTop - padBottom) * ((nodeDef.y - 0.08) / 0.85)
    };
  }

  _renderAll() {
    this._buildNodeCards();
    this._applyBranchLensToNodes();
    this._buildSigilDock();
    this._buildConduits();
    this._buildActionBar();
    this._updateTrialVisibility();
    this._syncFinaleTreeVisuals();
  }

  _buildNodeCards() {
    this.nodesLayer.innerHTML = "";
    const finale = this.config.finale;

    for (const node of finale.nodes) {
      const card = document.createElement("div");
      card.className = "node-card";
      card.dataset.nodeId = node.id;

      if (node.locked) {
        card.classList.add("node-root", "node-filled");
        card.innerHTML = `
          <div class="node-header" style="border-left: 3px solid ${node.color}">
            <span class="node-dot" style="background:${node.color}"></span>
            <span class="node-title">${node.label}</span>
          </div>
          <div class="node-sub">${node.sub}</div>
          <div class="node-port port-out"></div>
        `;
      } else {
        const placedId = this.placements[node.id];
        const placedSigil = placedId ? finale.sigils.find((s) => s.id === placedId) : null;
        if (placedSigil) card.classList.add("node-filled");
        if (this.energized) card.classList.add("node-energized");
        if (this.trial === 3) card.classList.add("node-clickable");

        card.innerHTML = `
          <div class="node-port port-in"></div>
          <div class="node-header" style="border-left: 3px solid ${placedSigil ? node.color : "#475569"}">
            <span class="node-dot" style="background:${placedSigil ? node.color : "#475569"}"></span>
            <span class="node-title">${placedSigil ? placedSigil.name.toUpperCase() : "EMPTY SOCKET"}</span>
          </div>
          <div class="node-sub">${placedSigil && this.energized ? node.sub : placedSigil ? "Sigil Socketed (Click to remove)" : "Drop Sigil Here"}</div>
          ${node.id !== "SQUARE" && node.id !== "ISO_TRAPEZOID" && node.id !== "KITE" ? '<div class="node-port port-out"></div>' : ""}
        `;
      }

      card.addEventListener("click", () => this._onNodeClick(node.id));
      this.nodesLayer.appendChild(card);
    }

    this._positionNodes();
  }

  _positionNodes() {
    const finale = this.config.finale;
    for (const node of finale.nodes) {
      const card = this.nodesLayer.querySelector(`[data-node-id="${node.id}"]`);
      if (!card) continue;
      const pos = this._getNodePixelPos(node);
      card.style.left = `${pos.x}px`;
      card.style.top = `${pos.y}px`;
    }
  }

  _buildSigilDock() {
    this.sigilDock.innerHTML = "";
    const placedValues = new Set(Object.values(this.placements));

    for (const sigil of this.config.finale.sigils) {
      const isPlaced = placedValues.has(sigil.id);
      const item = document.createElement("div");
      item.className = "sigil-chip";
      if (isPlaced) item.classList.add("sigil-used");
      if (this.selectedSigil === sigil.id) item.classList.add("sigil-selected");
      item.dataset.sigilId = sigil.id;
      item.innerHTML = `
        <span class="sigil-glyph">${sigil.glyph}</span>
        <span class="sigil-name">${sigil.name}</span>
      `;
      item.title = sigil.hint;

      if (!isPlaced && this.trial === 1) {
        item.addEventListener("pointerdown", (e) => this._startDragSigil(e, sigil));
      }
      this.sigilDock.appendChild(item);
    }
  }

  _startDragSigil(e, sigil) {
    e.preventDefault();
    this.audio.playClick(560);

    const startX = e.clientX;
    const startY = e.clientY;
    let moved = false;

    const ghost = document.createElement("div");
    ghost.className = "sigil-drag-ghost";
    ghost.innerHTML = `<span class="sigil-glyph">${sigil.glyph}</span><span>${sigil.name}</span>`;
    ghost.style.left = `${startX}px`;
    ghost.style.top = `${startY}px`;
    document.body.appendChild(ghost);

    this.dragState = { sigil, ghost, startX, startY, moved };
    window.addEventListener("pointermove", this._boundPointerMove);
    window.addEventListener("pointerup", this._boundPointerUp);
  }

  _onPointerMove(e) {
    if (!this.dragState) return;
    const dx = e.clientX - this.dragState.startX;
    const dy = e.clientY - this.dragState.startY;
    if (Math.hypot(dx, dy) > 6) this.dragState.moved = true;

    this.dragState.ghost.style.left = `${e.clientX}px`;
    this.dragState.ghost.style.top = `${e.clientY}px`;

    // Highlight hovered node socket
    this.nodesLayer.querySelectorAll(".node-card").forEach((el) => {
      el.classList.remove("node-drop-hover");
      if (el.classList.contains("node-root")) return;
      const r = el.getBoundingClientRect();
      if (e.clientX >= r.left - 10 && e.clientX <= r.right + 10 && e.clientY >= r.top - 10 && e.clientY <= r.bottom + 10) {
        el.classList.add("node-drop-hover");
      }
    });
  }

  _onPointerUp(e) {
    if (!this.dragState) return;
    const { sigil, ghost, moved } = this.dragState;
    ghost.remove();
    window.removeEventListener("pointermove", this._boundPointerMove);
    window.removeEventListener("pointerup", this._boundPointerUp);
    this.dragState = null;

    let droppedNodeId = null;
    this.nodesLayer.querySelectorAll(".node-card").forEach((el) => {
      el.classList.remove("node-drop-hover");
      if (el.classList.contains("node-root")) return;
      const r = el.getBoundingClientRect();
      if (e.clientX >= r.left - 12 && e.clientX <= r.right + 12 && e.clientY >= r.top - 12 && e.clientY <= r.bottom + 12) {
        droppedNodeId = el.dataset.nodeId;
      }
    });

    if (droppedNodeId) {
      this._placeSigil(droppedNodeId, sigil.id);
    } else if (!moved) {
      // Tap/click fallback: select sigil so player can tap any socket
      this.selectedSigil = this.selectedSigil === sigil.id ? null : sigil.id;
      this._buildSigilDock();
    }
  }

  _placeSigil(nodeId, sigilId) {
    // Remove sigil if placed elsewhere
    for (const k of Object.keys(this.placements)) {
      if (this.placements[k] === sigilId) delete this.placements[k];
    }
    this.placements[nodeId] = sigilId;
    this.selectedSigil = null;
    this.audio.playSnap();
    this._buildNodeCards();
    this._buildSigilDock();
    this._buildActionBar();
    this._syncFinaleTreeVisuals();
  }

  _onNodeClick(nodeId) {
    if (this.trial === 1) {
      if (nodeId === "QUADRILATERAL") return;
      if (this.selectedSigil) {
        this._placeSigil(nodeId, this.selectedSigil);
      } else if (this.placements[nodeId]) {
        // Click filled socket to return sigil to dock
        delete this.placements[nodeId];
        this.audio.playSwitch(false);
        this._buildNodeCards();
        this._buildSigilDock();
        this._buildActionBar();
      }
      return;
    }

    if (this.trial === 3) {
      this._handleMysteryGuess(nodeId);
    }
  }

  _buildConduits() {
    this.conduitsLayer.innerHTML = "";
    for (const c of this.config.finale.conduits) {
      const box = document.createElement("div");
      box.className = "conduit-widget";
      box.dataset.conduitId = c.id;
      const val = this.conduitValues[c.id] || "";
      box.innerHTML = `
        <div class="conduit-stmt">${c.statement}</div>
        <div class="conduit-pills">
          ${["ALWAYS", "SOMETIMES", "NEVER"]
            .map(
              (opt) =>
                `<button class="conduit-opt ${val === opt ? "active" : ""}" data-opt="${opt}">${opt}</button>`
            )
            .join("")}
        </div>
      `;
      box.querySelectorAll(".conduit-opt").forEach((btn) => {
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          this.conduitValues[c.id] = btn.dataset.opt;
          this.audio.playSwitch(true);
          box.classList.remove("conduit-error", "conduit-valid");
          box.querySelectorAll(".conduit-opt").forEach((b) => b.classList.toggle("active", b === btn));
        });
      });
      this.conduitsLayer.appendChild(box);
    }
    this._positionConduits();
  }

  _positionConduits() {
    for (const c of this.config.finale.conduits) {
      const el = this.conduitsLayer.querySelector(`[data-conduit-id="${c.id}"]`);
      if (!el) continue;
      const pos = this._getNodePixelPos({ x: c.x, y: c.y });
      el.style.left = `${pos.x}px`;
      el.style.top = `${pos.y}px`;
    }
  }

  _buildActionBar() {
    this.actionBar.innerHTML = "";
    if (this.trial === 1) {
      const placedCount = Object.keys(this.placements).length;
      const btn = document.createElement("button");
      btn.className = "cad-btn cad-btn-gold";
      btn.id = "btn-energize-lineage";
      btn.disabled = placedCount < 7;
      btn.textContent = placedCount < 7 ? `SOCKET ALL SIGILS (${placedCount}/7)` : "⚡ ENERGIZE LINEAGE";
      btn.addEventListener("click", () => this._verifyTrial1());
      this.actionBar.appendChild(btn);
    } else if (this.trial === 2) {
      const btn = document.createElement("button");
      btn.className = "cad-btn cad-btn-emerald";
      btn.id = "btn-test-conduits";
      btn.textContent = "TEST CONDUITS";
      btn.addEventListener("click", () => this._verifyTrial2());
      this.actionBar.appendChild(btn);
    } else if (this.trial === 3) {
      const status = document.createElement("div");
      status.className = "trial3-pill";
      status.textContent = `MYSTERY BLUEPRINT ${Math.min(this.mysteryIndex + 1, 3)} / 3 — CLICK THE MATCHING NODE ON THE TREE`;
      this.actionBar.appendChild(status);
    }
  }

  _updateTrialVisibility() {
    this.sigilDock.style.display = this.trial === 1 ? "flex" : "none";
    this.conduitsLayer.style.display = this.trial === 2 ? "block" : "none";
    if (this.trial === 3) this.mysteryDismissed = false;

    // Update trial stepper chips
    document.querySelectorAll(".finale-trial-pip").forEach((el) => {
      const t = parseInt(el.dataset.trial, 10);
      el.classList.toggle("active", t === this.trial);
      el.classList.toggle("done", t < this.trial);
    });

    this._syncFinaleTreeVisuals();
    this._syncFinaleOverlayVisibility();
  }

  _verifyTrial1() {
    const finale = this.config.finale;
    let wrongCount = 0;

    for (const node of finale.nodes) {
      if (node.locked) continue;
      const card = this.nodesLayer.querySelector(`[data-node-id="${node.id}"]`);
      const placed = this.placements[node.id];
      if (placed !== node.id) {
        wrongCount++;
        if (card) {
          card.classList.remove("node-error");
          void card.offsetWidth;
          card.classList.add("node-error");
        }
      }
    }

    if (wrongCount > 0) {
      this.audio.playError();
      this.onMistake("taxonomy");
      this.onDialogue(
        `${wrongCount} socket${wrongCount > 1 ? "s" : ""} misaligned! Remember: Left branch is Trapezoid → Isosceles Trapezoid; Center is Parallelogram → Rectangle & Rhombus → Square; Right branch is Kite.`
      );
      return;
    }

    // Success! Energize lineage with golden pulses cascading down Parallelogram -> Rect/Rhombus -> Square
    this.energized = true;
    this.audio.playEnergyPulse();
    this._spawnInheritancePulses();
    this._buildNodeCards();
    this.onDialogue(
      "LINEAGE ENERGIZED! Watch the golden energy flow from PARALLELOGRAM into RECTANGLE, RHOMBUS, and SQUARE — proving all 5 Core Properties are inherited downward!"
    );

    const btn = document.getElementById("btn-energize-lineage");
    if (btn) {
      btn.disabled = true;
      btn.textContent = "⚡ INHERITANCE FLOWING...";
    }

    setTimeout(() => {
      this.trial = 2;
      this._buildNodeCards();
      this._buildConduits();
      this._buildActionBar();
      this._updateTrialVisibility();
      this.onDialogue(this.config.finale.trial2Dialogue);
    }, 2400);
  }

  _spawnInheritancePulses() {
    // Launch staggered golden pulses along the inheritance hierarchy
    const waves = [
      { from: "QUADRILATERAL", to: "PARALLELOGRAM", delay: 0, color: "#38BDF8" },
      { from: "QUADRILATERAL", to: "TRAPEZOID", delay: 0.1, color: "#F59E0B" },
      { from: "QUADRILATERAL", to: "KITE", delay: 0.1, color: "#EC4899" },
      { from: "TRAPEZOID", to: "ISO_TRAPEZOID", delay: 0.55, color: "#F59E0B" },
      { from: "PARALLELOGRAM", to: "RECTANGLE", delay: 0.45, color: "#F59E0B" },
      { from: "PARALLELOGRAM", to: "RHOMBUS", delay: 0.45, color: "#F59E0B" },
      { from: "RECTANGLE", to: "SQUARE", delay: 1.0, color: "#F59E0B" },
      { from: "RHOMBUS", to: "SQUARE", delay: 1.0, color: "#F59E0B" },
      // Second wave emphasizing Parallelogram inheritance
      { from: "PARALLELOGRAM", to: "RECTANGLE", delay: 1.25, color: "#F59E0B" },
      { from: "PARALLELOGRAM", to: "RHOMBUS", delay: 1.25, color: "#F59E0B" },
      { from: "RECTANGLE", to: "SQUARE", delay: 1.75, color: "#10B981" },
      { from: "RHOMBUS", to: "SQUARE", delay: 1.75, color: "#10B981" }
    ];
    for (const w of waves) {
      this.pulses.push({ ...w, t: -w.delay, speed: 0.018 });
    }
  }

  _verifyTrial2() {
    let allCorrect = true;
    let firstErrorMsg = "";

    for (const c of this.config.finale.conduits) {
      const el = this.conduitsLayer.querySelector(`[data-conduit-id="${c.id}"]`);
      const picked = this.conduitValues[c.id];
      if (picked === c.answer) {
        if (el) {
          el.classList.remove("conduit-error");
          el.classList.add("conduit-valid");
        }
      } else {
        allCorrect = false;
        if (el) {
          el.classList.remove("conduit-valid");
          el.classList.add("conduit-error");
        }
        if (!firstErrorMsg) {
          firstErrorMsg = !picked
            ? "Select ALWAYS, SOMETIMES, or NEVER for all three logic conduits first."
            : `Re-evaluate "${c.statement}" — ${c.explanation}`;
        }
      }
    }

    if (!allCorrect) {
      this.audio.playError();
      this.onMistake("taxonomy");
      this.onDialogue(firstErrorMsg);
      return;
    }

    this.audio.playSuccess();
    this._spawnInheritancePulses();
    this.onDialogue("ALL THREE LOGIC CONDUITS VERIFIED! Advancing to the final verification: Minimal-Constraint Mystery Blueprints.");

    setTimeout(() => {
      this.trial = 3;
      this.mysteryIndex = 0;
      this._buildNodeCards();
      this._buildActionBar();
      this._updateTrialVisibility();
      this.onDialogue(this.config.finale.trial3Dialogue);
    }, 1500);
  }

  _renderMysteryPreview() {
    const m = this.config.finale.mysteries[this.mysteryIndex];
    if (!m) return;
    document.getElementById("mystery-title").textContent = `${m.title} (${this.mysteryIndex + 1}/3)`;
    document.getElementById("mystery-caption").textContent = m.caption;
    this.mysteryRenderer.renderMysteryBlueprint(m.preset);
  }

  _handleMysteryGuess(nodeId) {
    const m = this.config.finale.mysteries[this.mysteryIndex];
    if (!m) return;
    const card = this.nodesLayer.querySelector(`[data-node-id="${nodeId}"]`);

    if (nodeId === m.answer) {
      this.audio.playSuccess();
      if (card) {
        card.classList.add("node-mystery-hit");
        setTimeout(() => card.classList.remove("node-mystery-hit"), 900);
      }
      this._spawnInheritancePulses();
      this.mysteryIndex++;

      if (this.mysteryIndex >= this.config.finale.mysteries.length) {
        this.onDialogue("THE MASTER SEAL OF QUADRA IS WHOLE! Every theorem, invariant, and lineage branch has been restored.");
        this._syncFinaleOverlayVisibility();
        this.actionBar.innerHTML = "";
        const finishBtn = document.createElement("button");
        finishBtn.className = "cad-btn cad-btn-emerald pulse-cta";
        finishBtn.textContent = "SEAL QUADRA & VIEW MASTERY TELEMETRY →";
        finishBtn.addEventListener("click", () => this.onComplete());
        this.actionBar.appendChild(finishBtn);
      } else {
        this.onDialogue(`Exact match! ${nodeId.replace("_", " ")} is the most specific guaranteed classification. Inspect Blueprint #0${this.mysteryIndex + 1}.`);
        this.mysteryDismissed = false;
        this._buildActionBar();
        this._syncFinaleTreeVisuals();
        this._syncFinaleOverlayVisibility();
        this._renderMysteryPreview();
      }
    } else {
      this.audio.playError();
      this.onMistake("taxonomy");
      if (card) {
        card.classList.remove("node-error");
        void card.offsetWidth;
        card.classList.add("node-error");
      }
      this.onDialogue(m.wrongHint);
    }
  }

  /**
   * 60 FPS Canvas Render of Blender-Style Bezier Noodles & Golden Energy Pulses
   */
  renderFrame(timeSec) {
    const ctx = this.wireCtx;
    if (!ctx) return;

    // Auto-sync wireCanvas size if stage changed dimensions since last frame
    if (this.stageEl) {
      const r = this.stageEl.getBoundingClientRect();
      if (r.width > 20 && r.height > 20 && (Math.round(r.width) !== Math.round(this.width) || Math.round(r.height) !== Math.round(this.height))) {
        this.resize();
      }
    }

    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    // Clear transparently over the Crystalline Tree of Lineage backdrop artwork
    ctx.clearRect(0, 0, this.width, this.height);
    ctx.fillStyle = this.energized ? "rgba(8, 15, 26, 0.48)" : "rgba(7, 10, 18, 0.62)";
    ctx.fillRect(0, 0, this.width, this.height);

    // Subtle crystalline CAD drafting grid
    ctx.strokeStyle = this.energized ? "rgba(56, 189, 248, 0.08)" : "rgba(148, 163, 184, 0.05)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 0; x < this.width; x += 32) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, this.height);
    }
    for (let y = 0; y < this.height; y += 32) {
      ctx.moveTo(0, y);
      ctx.lineTo(this.width, y);
    }
    ctx.stroke();

    const nodeMap = {};
    for (const n of this.config.finale.nodes) {
      nodeMap[n.id] = { ...n, pos: this._getNodePixelPos(n) };
    }

    // Draw organic glowing Crystalline & Brass Tree of Lineage Trunk + Canopy Boughs beneath the nodes!
    this._drawCrystallineTreeSilhouette(ctx, nodeMap, timeSec);

    // Draw standard lineage Bezier bough conduits (respecting active Branch Lens spotlight!)
    const lensNodes = this._getBranchNodeSet(this.activeBranchLens);
    for (const edge of this.config.finale.edges) {
      const a = nodeMap[edge.from].pos;
      const b = nodeMap[edge.to].pos;
      const start = { x: a.x, y: a.y + 28 };
      const end = { x: b.x, y: b.y - 28 };
      const midY = (start.y + end.y) / 2;

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(start.x, start.y);
      ctx.bezierCurveTo(start.x, midY, end.x, midY, end.x, end.y);

      const inLens = !lensNodes || (lensNodes.has(edge.from) && lensNodes.has(edge.to));
      const targetFilled = Boolean(this.placements[edge.to]);
      if (lensNodes && !inLens) {
        ctx.strokeStyle = "rgba(100, 116, 139, 0.14)";
        ctx.lineWidth = 1.6;
      } else if (lensNodes && inLens) {
        ctx.strokeStyle = "rgba(253, 224, 71, 0.94)";
        ctx.lineWidth = 4.6;
        ctx.shadowColor = "#F59E0B";
        ctx.shadowBlur = 18;
      } else if (this.energized && edge.type === "inherit") {
        ctx.strokeStyle = "rgba(246, 201, 94, 0.88)";
        ctx.lineWidth = 3.8;
        ctx.shadowColor = "#F59E0B";
        ctx.shadowBlur = 14;
      } else if (this.energized) {
        ctx.strokeStyle = "rgba(56, 189, 248, 0.78)";
        ctx.lineWidth = 3.0;
        ctx.shadowColor = "#38BDF8";
        ctx.shadowBlur = 10;
      } else if (targetFilled) {
        ctx.strokeStyle = "rgba(125, 211, 252, 0.56)";
        ctx.lineWidth = 2.8;
        ctx.shadowColor = "#38BDF8";
        ctx.shadowBlur = 8;
      } else {
        ctx.strokeStyle = "rgba(196, 162, 101, 0.34)";
        ctx.lineWidth = 2.4;
      }
      ctx.stroke();
      ctx.restore();
    }

    // In Trial 2, draw an explicit crimson/gold dashed disjoint comparison wire between PARALLELOGRAM and TRAPEZOID
    if (this.trial === 2) {
      const pA = nodeMap.PARALLELOGRAM.pos;
      const pB = nodeMap.TRAPEZOID.pos;
      ctx.save();
      ctx.setLineDash([6, 6]);
      ctx.strokeStyle = "rgba(239, 68, 68, 0.55)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(pA.x - 75, pA.y);
      ctx.bezierCurveTo(pA.x - 120, pA.y - 26, pB.x + 120, pB.y - 26, pB.x + 75, pB.y);
      ctx.stroke();
      ctx.restore();
    }

    // Continuous subtle ambient golden energy flow once energized
    if (this.energized && Math.random() < 0.045) {
      const inheritEdges = this.config.finale.edges.filter((e) => e.type === "inherit");
      const pick = inheritEdges[Math.floor(Math.random() * inheritEdges.length)];
      this.pulses.push({ from: pick.from, to: pick.to, t: 0, speed: 0.014, color: "#F59E0B" });
    }

    // Update & render traveling golden energy pulses along Bezier curves
    for (let i = this.pulses.length - 1; i >= 0; i--) {
      const p = this.pulses[i];
      p.t += p.speed;
      if (p.t < 0) continue;
      if (p.t > 1) {
        this.pulses.splice(i, 1);
        continue;
      }
      const a = nodeMap[p.from].pos;
      const b = nodeMap[p.to].pos;
      const start = { x: a.x, y: a.y + 28 };
      const end = { x: b.x, y: b.y - 28 };
      const midY = (start.y + end.y) / 2;
      const pt = this._evalCubicBezier(start, { x: start.x, y: midY }, { x: end.x, y: midY }, end, p.t);

      ctx.save();
      ctx.fillStyle = p.color;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 16;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 5.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#FFFFFF";
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  }

  _evalCubicBezier(p0, p1, p2, p3, t) {
    const mt = 1 - t;
    const mt2 = mt * mt;
    const t2 = t * t;
    return {
      x: mt2 * mt * p0.x + 3 * mt2 * t * p1.x + 3 * mt * t2 * p2.x + t2 * t * p3.x,
      y: mt2 * mt * p0.y + 3 * mt2 * t * p1.y + 3 * mt * t2 * p2.y + t2 * t * p3.y
    };
  }

  /**
   * Renders the luminous Crystalline & Brass Tree of Lineage trunk, Seal rings,
   * roots, and canopy aura woven directly beneath the 8 quadrilateral nodes.
   */
  _drawCrystallineTreeSilhouette(ctx, nodeMap, tSec) {
    const rootPos = nodeMap.QUADRILATERAL.pos;
    const paraPos = nodeMap.PARALLELOGRAM.pos;
    const sqPos = nodeMap.SQUARE.pos;
    const cx = rootPos.x;
    const sealY = (rootPos.y + paraPos.y) * 0.5;
    const pulse = 0.5 + 0.5 * Math.sin((tSec || 0) * 1.8);

    ctx.save();

    // 1. Radiant crystalline canopy halo behind the Tree crown
    const halo = ctx.createRadialGradient(cx, sealY + 40, 20, cx, sealY + 60, Math.min(this.width, this.height) * 0.58);
    if (this.energized) {
      halo.addColorStop(0, `rgba(246, 201, 94, ${(0.20 + pulse * 0.06).toFixed(3)})`);
      halo.addColorStop(0.45, `rgba(56, 189, 248, ${(0.14 + pulse * 0.04).toFixed(3)})`);
      halo.addColorStop(1, "rgba(10, 15, 26, 0)");
    } else {
      halo.addColorStop(0, `rgba(168, 85, 247, ${(0.12 + pulse * 0.04).toFixed(3)})`);
      halo.addColorStop(0.5, "rgba(56, 189, 248, 0.06)");
      halo.addColorStop(1, "rgba(10, 15, 26, 0)");
    }
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, this.width, this.height);

    // 2. Central brass & crystal Master Seal astrolabe ring at the Tree heart
    const ringR = Math.min(this.width, this.height) * 0.24;
    ctx.save();
    ctx.translate(cx, paraPos.y + (sqPos.y - paraPos.y) * 0.36);
    ctx.rotate((tSec || 0) * (this.energized ? 0.14 : 0.03));
    ctx.strokeStyle = this.energized ? "rgba(246, 201, 94, 0.26)" : "rgba(148, 163, 184, 0.14)";
    ctx.lineWidth = 1.6;
    ctx.setLineDash([10, 10]);
    ctx.beginPath();
    ctx.arc(0, 0, ringR, 0, Math.PI * 2);
    ctx.stroke();

    ctx.rotate(-(tSec || 0) * 0.22);
    ctx.strokeStyle = this.energized ? "rgba(56, 189, 248, 0.24)" : "rgba(167, 139, 250, 0.14)";
    ctx.setLineDash([4, 14]);
    ctx.beginPath();
    ctx.arc(0, 0, ringR * 1.24, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // 3. Organic crystalline trunk & root tendrils anchoring the Tree of Lineage
    ctx.lineCap = "round";
    const trunkGrad = ctx.createLinearGradient(cx, rootPos.y, cx, this.height);
    if (this.energized) {
      trunkGrad.addColorStop(0, "rgba(125, 211, 252, 0.42)");
      trunkGrad.addColorStop(0.5, "rgba(246, 201, 94, 0.34)");
      trunkGrad.addColorStop(1, "rgba(56, 189, 248, 0.12)");
    } else {
      trunkGrad.addColorStop(0, "rgba(148, 163, 184, 0.22)");
      trunkGrad.addColorStop(0.55, "rgba(167, 139, 250, 0.16)");
      trunkGrad.addColorStop(1, "rgba(100, 116, 139, 0.06)");
    }

    // Twin intertwined crystalline trunk veins
    [-16, 16].forEach((offset, idx) => {
      ctx.strokeStyle = trunkGrad;
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(cx + offset * 0.4, rootPos.y + 18);
      ctx.bezierCurveTo(
        cx - offset * 1.4,
        paraPos.y,
        cx + offset * 1.5,
        (paraPos.y + sqPos.y) * 0.55,
        cx + offset * (idx === 0 ? -3.2 : 3.2),
        this.height + 10
      );
      ctx.stroke();
    });

    // Wide spreading roots at base of the Tree
    [-180, -95, 95, 180].forEach((dx) => {
      ctx.strokeStyle = this.energized ? "rgba(246, 201, 94, 0.18)" : "rgba(167, 139, 250, 0.12)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx, sqPos.y + 10);
      ctx.quadraticCurveTo(cx + dx * 0.55, sqPos.y + 42, cx + dx, this.height + 8);
      ctx.stroke();
    });

    ctx.restore();
  }
};
