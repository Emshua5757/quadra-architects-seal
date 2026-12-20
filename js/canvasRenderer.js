/**
 * THE ARCHITECT'S SEAL: QUADRA
 * Precision 60 FPS CAD Canvas Renderer & Procedural Geometric Notation
 */

window.Quadra = window.Quadra || {};

window.Quadra.CADRenderer = class CADRenderer {
  constructor(canvas, config) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.config = config;
    this.theme = config.theme;

    this.width = 800;
    this.height = 500;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.viewScale = 1.0;

    this.particles = [];
    this.flashTimer = 0;
    this.flashColor = this.theme.emerald;
    this.time = 0;
  }

  resize() {
    if (!this.canvas) return false;
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) return false;
    const nextW = Math.round(rect.width);
    const nextH = Math.round(rect.height);
    const nextDpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetCw = Math.round(nextW * nextDpr);
    const targetCh = Math.round(nextH * nextDpr);
    if (this.canvas.width === targetCw && this.canvas.height === targetCh && this.width === nextW && this.height === nextH) {
      return false;
    }
    this.width = nextW;
    this.height = nextH;
    this.dpr = nextDpr;
    this.viewScale = Math.max(0.52, Math.min(1.0, Math.min((nextW - 24) / 450, (nextH - 36) / 360)));
    this.canvas.width = targetCw;
    this.canvas.height = targetCh;
    return true;
  }

  syncSolverBounds(solver) {
    if (!solver) return;
    const s = this.viewScale || 1;
    const worldW = this.width / s;
    const worldH = this.height / s;
    const margin = Math.max(46, Math.round(52 / s));
    solver.setBounds(worldW, worldH, margin);
  }

  _ensureCanvasSynced() {
    return this.resize();
  }

  worldToScreen(pt) {
    const s = this.viewScale || 1;
    return {
      x: this.width / 2 + pt.x * s,
      y: this.height / 2 + pt.y * s
    };
  }

  screenToWorld(sx, sy) {
    const s = this.viewScale || 1;
    return {
      x: (sx - this.width / 2) / s,
      y: (sy - this.height / 2) / s
    };
  }

  spawnBurst(worldPt, color = "#F59E0B", count = 22) {
    const sc = this.worldToScreen(worldPt);
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.3;
      const spd = 1.4 + Math.random() * 3.8;
      this.particles.push({
        x: sc.x,
        y: sc.y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 1.0,
        decay: 0.018 + Math.random() * 0.015,
        size: 2 + Math.random() * 2.5,
        color
      });
    }
  }

  triggerFlash(color) {
    this.flashColor = color;
    this.flashTimer = 1.0;
  }

  /**
   * Main Workstation / Prologue Frame Render
   */
  renderWorkstation(opts) {
    const {
      solver,
      metrics,
      showDiagonals,
      hoveredVertex,
      draggingVertex,
      calibrationMode,
      calibrationConfig,
      snapGrid,
      activeLens,
      partLockMode
    } = opts;

    if (this._ensureCanvasSynced() && solver) {
      this.syncSolverBounds(solver);
    }

    this.time += 0.016;
    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    this._drawBlueprintGrid(ctx, this.width, this.height, solver.unitScale * (this.viewScale || 1), snapGrid);

    const v = metrics.vertices;
    const pts = {
      A: this.worldToScreen(v.A),
      B: this.worldToScreen(v.B),
      C: this.worldToScreen(v.C),
      D: this.worldToScreen(v.D)
    };
    const E = this.worldToScreen(metrics.diagonals.E);
    const M = this.worldToScreen(metrics.midsegment.M);
    const N = this.worldToScreen(metrics.midsegment.N);

    const state = solver.state;
    const inv = metrics.invariants;

    // 1. Subtle construction guides during active drag
    if (!calibrationMode && draggingVertex) {
      this._drawDragGuides(ctx, state, pts, draggingVertex, partLockMode);
    }

    // 2. Filled polygon interior with subtle CAD blueprint tint
    ctx.beginPath();
    ctx.moveTo(pts.A.x, pts.A.y);
    ctx.lineTo(pts.B.x, pts.B.y);
    ctx.lineTo(pts.C.x, pts.C.y);
    ctx.lineTo(pts.D.x, pts.D.y);
    ctx.closePath();

    const grad = ctx.createLinearGradient(pts.A.x, pts.D.y, pts.C.x, pts.B.y);
    if (calibrationMode) {
      grad.addColorStop(0, "rgba(245, 158, 11, 0.10)");
      grad.addColorStop(1, "rgba(56, 189, 248, 0.08)");
    } else if (state === "FREE_QUAD") {
      grad.addColorStop(0, "rgba(56, 189, 248, 0.06)");
      grad.addColorStop(1, "rgba(56, 189, 248, 0.03)");
    } else {
      grad.addColorStop(0, "rgba(56, 189, 248, 0.13)");
      grad.addColorStop(1, "rgba(16, 185, 129, 0.08)");
    }
    ctx.fillStyle = grad;
    ctx.fill();

    // 3. Angle arcs & right-angle corner boxes
    this._drawCornerAngleMarkers(ctx, state, pts, metrics);

    // 4. Diagonals & Center E (auto-shown if student activates DIAGONALS lens!)
    if (showDiagonals || state === "KITE" || activeLens === "diagonals") {
      this._drawDiagonals(ctx, state, pts, E, metrics, calibrationMode, calibrationConfig);
    }

    // 5. Midsegment MN for Isosceles Trapezoid (and subtle dashed for Trapezoid)
    if (state === "ISO_TRAPEZOID" || state === "TRAPEZOID") {
      this._drawMidsegment(ctx, state, M, N, metrics, calibrationMode, calibrationConfig);
    }

    // 5.5 Interactive Inspector Lens Live Visual Highlighting
    if (activeLens && !calibrationMode) {
      this._drawLensSpotlight(ctx, activeLens, state, pts, E, M, N, metrics);
    }

    // 6. Primary Perimeter Edges
    const edgeColor = calibrationMode
      ? this.theme.gold
      : state === "FREE_QUAD"
        ? this.theme.cyan
        : "#56CCF2";

    ctx.save();
    ctx.strokeStyle = edgeColor;
    ctx.lineWidth = 2.6;
    ctx.lineJoin = "round";
    ctx.shadowColor = edgeColor;
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.moveTo(pts.A.x, pts.A.y);
    ctx.lineTo(pts.B.x, pts.B.y);
    ctx.lineTo(pts.C.x, pts.C.y);
    ctx.lineTo(pts.D.x, pts.D.y);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();

    // 7. Procedural Geometric Notation (Parallel chevrons + Congruence tick marks)
    this._drawEdgeNotations(ctx, state, pts, inv);

    // 7.5 Interactive Part-Lock Visual Clamps (Padlock Badges on Locked Sides or Angles)
    if (!calibrationMode && (partLockMode === "sides" || partLockMode === "angles")) {
      this._drawPartLockIndicators(ctx, partLockMode, pts, state);
    }

    // 8. Edge & Angle Callout Labels (Live or Calibration Blueprint)
    this._drawLabels(ctx, state, pts, E, M, N, metrics, showDiagonals, calibrationMode, calibrationConfig);

    // 9. Vertex Handles (A, B, C, D)
    for (const k of ["A", "B", "C", "D"]) {
      const p = pts[k];
      const isHovered = hoveredVertex === k;
      const isDragging = draggingVertex === k;
      this._drawVertexHandle(ctx, p, k, isHovered, isDragging, calibrationMode);
    }

    // 10. Particles & Flash Overlay
    this._updateAndDrawParticles(ctx);

    if (this.flashTimer > 0) {
      ctx.fillStyle = this._hexWithAlpha(this.flashColor, this.flashTimer * 0.16);
      ctx.fillRect(0, 0, this.width, this.height);
      this.flashTimer = Math.max(0, this.flashTimer - 0.045);
    }

    // 11. Subtle CAD HUD watermark & Part-Lock status pill inside viewport
    this._drawViewportHUD(ctx, solver.state, calibrationMode, calibrationConfig, partLockMode);

    ctx.restore();
  }

  /**
   * Highlights the exact geometric element selected in the Live Inspector buttons
   * ("sides" | "angles" | "diagonals" | "midsegment") directly on the interactive lab canvas!
   */
  _drawLensSpotlight(ctx, lens, state, pts, E, M, N, metrics) {
    const pulse = 0.5 + 0.5 * Math.sin(this.time * 4.2);
    ctx.save();

    if (lens === "sides") {
      // Luminous golden-cyan breathing halo around all 4 perimeter sides
      ctx.strokeStyle = `rgba(246, 201, 94, ${(0.58 + pulse * 0.34).toFixed(3)})`;
      ctx.lineWidth = 8.5;
      ctx.lineJoin = "round";
      ctx.shadowColor = "#F59E0B";
      ctx.shadowBlur = 22;
      ctx.beginPath();
      ctx.moveTo(pts.A.x, pts.A.y);
      ctx.lineTo(pts.B.x, pts.B.y);
      ctx.lineTo(pts.C.x, pts.C.y);
      ctx.lineTo(pts.D.x, pts.D.y);
      ctx.closePath();
      ctx.stroke();

      // Glowing midpoint nodes along all 4 sides
      const pairs = [
        [pts.A, pts.B],
        [pts.B, pts.C],
        [pts.C, pts.D],
        [pts.D, pts.A]
      ];
      for (const [p1, p2] of pairs) {
        const mx = (p1.x + p2.x) / 2;
        const my = (p1.y + p2.y) / 2;
        ctx.fillStyle = "#FEF3C7";
        ctx.beginPath();
        ctx.arc(mx, my, 4.2 + pulse * 1.4, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (lens === "angles") {
      // Bright expanded glowing wedges + pulsing vertex halo rings at all 4 interior angles
      const order = [
        { k: "A", v: pts.A, p1: pts.D, p2: pts.B, col: "#38BDF8" },
        { k: "B", v: pts.B, p1: pts.A, p2: pts.C, col: "#F59E0B" },
        { k: "C", v: pts.C, p1: pts.B, p2: pts.D, col: "#A78BFA" },
        { k: "D", v: pts.D, p1: pts.C, p2: pts.A, col: "#34D399" }
      ];
      for (const item of order) {
        const a1 = Math.atan2(item.p1.y - item.v.y, item.p1.x - item.v.x);
        const a2 = Math.atan2(item.p2.y - item.v.y, item.p2.x - item.v.x);
        let diff = a2 - a1;
        while (diff <= -Math.PI) diff += Math.PI * 2;
        while (diff > Math.PI) diff -= Math.PI * 2;
        const ccw = diff < 0;
        const rad = 36 + pulse * 6;

        ctx.fillStyle = this._hexWithAlpha(item.col, 0.28 + pulse * 0.14);
        ctx.strokeStyle = item.col;
        ctx.lineWidth = 2.8;
        ctx.shadowColor = item.col;
        ctx.shadowBlur = 16;
        ctx.beginPath();
        ctx.moveTo(item.v.x, item.v.y);
        ctx.arc(item.v.x, item.v.y, rad, a1, a2, ccw);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Outer pulsing focus ring around each corner
        ctx.strokeStyle = this._hexWithAlpha(item.col, 0.45 + pulse * 0.35);
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(item.v.x, item.v.y, 17 + pulse * 5, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else if (lens === "diagonals") {
      // Bright glowing AC & BD diagonal beams + pulsing center E target rings
      ctx.lineCap = "round";
      ctx.strokeStyle = `rgba(56, 189, 248, ${(0.65 + pulse * 0.3).toFixed(3)})`;
      ctx.lineWidth = 5.5;
      ctx.shadowColor = "#38BDF8";
      ctx.shadowBlur = 20;
      ctx.beginPath();
      ctx.moveTo(pts.A.x, pts.A.y);
      ctx.lineTo(pts.C.x, pts.C.y);
      ctx.stroke();

      ctx.strokeStyle = `rgba(246, 201, 94, ${(0.65 + pulse * 0.3).toFixed(3)})`;
      ctx.shadowColor = "#F59E0B";
      ctx.beginPath();
      ctx.moveTo(pts.B.x, pts.B.y);
      ctx.lineTo(pts.D.x, pts.D.y);
      ctx.stroke();

      // Concentric pulsing target rings at Center E
      ctx.strokeStyle = `rgba(255, 236, 170, ${(0.55 + pulse * 0.4).toFixed(3)})`;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(E.x, E.y, 14 + pulse * 7, 0, Math.PI * 2);
      ctx.stroke();
    } else if (lens === "midsegment") {
      // Highlight parallel bases AB & DC in luminous cyan, and midsegment MN in bright emerald-gold
      ctx.lineCap = "round";
      ctx.strokeStyle = `rgba(56, 189, 248, ${(0.55 + pulse * 0.3).toFixed(3)})`;
      ctx.lineWidth = 6.5;
      ctx.shadowColor = "#38BDF8";
      ctx.shadowBlur = 18;
      ctx.beginPath();
      ctx.moveTo(pts.A.x, pts.A.y);
      ctx.lineTo(pts.B.x, pts.B.y);
      ctx.moveTo(pts.D.x, pts.D.y);
      ctx.lineTo(pts.C.x, pts.C.y);
      ctx.stroke();

      // Radiant midsegment MN beam
      ctx.strokeStyle = `rgba(52, 211, 153, ${(0.75 + pulse * 0.25).toFixed(3)})`;
      ctx.lineWidth = 7.5;
      ctx.shadowColor = "#10B981";
      ctx.shadowBlur = 24;
      ctx.beginPath();
      ctx.moveTo(M.x, M.y);
      ctx.lineTo(N.x, N.y);
      ctx.stroke();

      for (const pt of [M, N]) {
        ctx.strokeStyle = "#FDE68A";
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 10 + pulse * 5, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  _drawBlueprintGrid(ctx, w, h, unitPx, snapGrid) {
    // Transparent clear + deep CAD drafting scrim so the district backdrop glows subtly behind Ren's CAD Gauntlet grid
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "rgba(10, 15, 24, 0.76)";
    ctx.fillRect(0, 0, w, h);

    const cx = w / 2;
    const cy = h / 2;
    const minor = unitPx; // 20px
    const major = unitPx * 5; // 100px

    // Minor grid
    ctx.strokeStyle = "rgba(56, 189, 248, 0.065)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = cx % minor; x < w; x += minor) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
    }
    for (let y = cy % minor; y < h; y += minor) {
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
    }
    ctx.stroke();

    // Major grid
    ctx.strokeStyle = "rgba(56, 189, 248, 0.125)";
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    for (let x = cx % major; x < w; x += major) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
    }
    for (let y = cy % major; y < h; y += major) {
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
    }
    ctx.stroke();

    // Snap grid micro-dots when snapping enabled
    if (snapGrid) {
      ctx.fillStyle = "rgba(56, 189, 248, 0.22)";
      for (let x = cx % minor; x < w; x += minor) {
        for (let y = cy % minor; y < h; y += minor) {
          ctx.fillRect(x - 0.75, y - 0.75, 1.5, 1.5);
        }
      }
    }

    // Center axes crosshair
    ctx.strokeStyle = this.theme.gridAxis;
    ctx.lineWidth = 1.2;
    ctx.setLineDash([4, 6]);
    ctx.beginPath();
    ctx.moveTo(cx, 0);
    ctx.lineTo(cx, h);
    ctx.moveTo(0, cy);
    ctx.lineTo(w, cy);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  _drawDragGuides(ctx, state, pts, draggingVertex, partLockMode = "none") {
    ctx.save();
    ctx.setLineDash([5, 5]);
    ctx.strokeStyle = "rgba(245, 158, 11, 0.45)";
    ctx.lineWidth = 1.3;

    // Part-Lock specific trajectory guides so students see the exact locked path while dragging
    if (partLockMode === "sides") {
      ctx.strokeStyle = "rgba(246, 201, 94, 0.55)";
      const ring = ["A", "B", "C", "D"];
      if (state === "FREE_QUAD") {
        const idx = ring.indexOf(draggingVertex);
        const pivot = pts[ring[(idx + 3) % 4]];
        const rad = Math.hypot(pts[draggingVertex].x - pivot.x, pts[draggingVertex].y - pivot.y);
        ctx.beginPath();
        ctx.arc(pivot.x, pivot.y, rad, 0, Math.PI * 2);
        ctx.stroke();
      } else if (state === "PARALLELOGRAM" || state === "RHOMBUS") {
        const pivotMap = { D: pts.A, C: pts.B, B: pts.A, A: pts.B };
        const pivot = pivotMap[draggingVertex];
        const rad = Math.hypot(pts[draggingVertex].x - pivot.x, pts[draggingVertex].y - pivot.y);
        ctx.beginPath();
        ctx.arc(pivot.x, pivot.y, rad, 0, Math.PI * 2);
        ctx.stroke();
      } else if (state === "KITE") {
        if (draggingVertex === "B" || draggingVertex === "D") {
          const rad = Math.hypot(pts[draggingVertex].x - pts.A.x, pts[draggingVertex].y - pts.A.y);
          ctx.beginPath();
          ctx.arc(pts.A.x, pts.A.y, rad, 0, Math.PI * 2);
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.moveTo(pts.A.x, pts.A.y);
          ctx.lineTo(pts.C.x, pts.C.y);
          ctx.stroke();
        }
      } else {
        // Rigid truss rotation orbit around centroid
        const cx = (pts.A.x + pts.B.x + pts.C.x + pts.D.x) / 4;
        const cy = (pts.A.y + pts.B.y + pts.C.y + pts.D.y) / 4;
        const rad = Math.hypot(pts[draggingVertex].x - cx, pts[draggingVertex].y - cy);
        ctx.beginPath();
        ctx.arc(cx, cy, rad, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
      return;
    }

    if (partLockMode === "angles") {
      ctx.strokeStyle = "rgba(56, 189, 248, 0.55)";
      if ((state === "PARALLELOGRAM" || state === "RECTANGLE") && (draggingVertex === "B" || draggingVertex === "D")) {
        const dir = this._unit(pts[draggingVertex].x - pts.A.x, pts[draggingVertex].y - pts.A.y);
        ctx.beginPath();
        ctx.moveTo(pts.A.x, pts.A.y);
        ctx.lineTo(pts.A.x + dir.x * 360, pts.A.y + dir.y * 360);
        ctx.stroke();
      } else if ((state === "TRAPEZOID" || state === "ISO_TRAPEZOID") && (draggingVertex === "D" || draggingVertex === "C")) {
        const uAD = this._unit(pts.D.x - pts.A.x, pts.D.y - pts.A.y);
        const uBC = this._unit(pts.C.x - pts.B.x, pts.C.y - pts.B.y);
        ctx.beginPath();
        ctx.moveTo(pts.A.x, pts.A.y);
        ctx.lineTo(pts.A.x + uAD.x * 300, pts.A.y + uAD.y * 300);
        ctx.moveTo(pts.B.x, pts.B.y);
        ctx.lineTo(pts.B.x + uBC.x * 300, pts.B.y + uBC.y * 300);
        ctx.stroke();
      } else {
        const oppMap = { A: pts.C, B: pts.D, C: pts.A, D: pts.B };
        const pivot = oppMap[draggingVertex];
        const dir = this._unit(pts[draggingVertex].x - pivot.x, pts[draggingVertex].y - pivot.y);
        ctx.beginPath();
        ctx.moveTo(pivot.x, pivot.y);
        ctx.lineTo(pivot.x + dir.x * 380, pivot.y + dir.y * 380);
        ctx.stroke();
      }
      ctx.restore();
      return;
    }

    if (state === "RHOMBUS" && (draggingVertex === "D" || draggingVertex === "C")) {
      const L = Math.hypot(pts.B.x - pts.A.x, pts.B.y - pts.A.y);
      ctx.beginPath();
      ctx.arc(pts.A.x, pts.A.y, L, 0, Math.PI * 2);
      ctx.stroke();
    } else if (state === "RECTANGLE" && (draggingVertex === "D" || draggingVertex === "C")) {
      const origin = draggingVertex === "D" ? pts.A : pts.B;
      const dx = pts.B.x - pts.A.x;
      const dy = pts.B.y - pts.A.y;
      const L = Math.hypot(dx, dy) || 1;
      const nx = dy / L;
      const ny = -dx / L;
      ctx.beginPath();
      ctx.moveTo(origin.x - nx * 240, origin.y - ny * 240);
      ctx.lineTo(origin.x + nx * 240, origin.y + ny * 240);
      ctx.stroke();
    } else if (state === "KITE") {
      // Highlight symmetry axis AC
      ctx.strokeStyle = "rgba(236, 72, 153, 0.55)";
      ctx.beginPath();
      ctx.moveTo(pts.A.x, pts.A.y);
      ctx.lineTo(pts.C.x, pts.C.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawCornerAngleMarkers(ctx, state, pts, metrics) {
    const order = [
      { key: "A", prev: pts.D, curr: pts.A, next: pts.B, deg: metrics.angles.A },
      { key: "B", prev: pts.A, curr: pts.B, next: pts.C, deg: metrics.angles.B },
      { key: "C", prev: pts.B, curr: pts.C, next: pts.D, deg: metrics.angles.C },
      { key: "D", prev: pts.C, curr: pts.D, next: pts.A, deg: metrics.angles.D }
    ];

    // Color-code congruent angles with matching colors
    const colorMap = {
      A: this.theme.cyan,
      B: this.theme.gold,
      C: this.theme.violet,
      D: this.theme.emerald
    };
    if (state === "PARALLELOGRAM" || state === "RHOMBUS") {
      colorMap.A = this.theme.cyan;
      colorMap.C = this.theme.cyan;
      colorMap.B = this.theme.gold;
      colorMap.D = this.theme.gold;
    } else if (state === "ISO_TRAPEZOID") {
      colorMap.A = this.theme.cyan;
      colorMap.B = this.theme.cyan;
      colorMap.C = this.theme.gold;
      colorMap.D = this.theme.gold;
    } else if (state === "KITE") {
      colorMap.B = this.theme.gold;
      colorMap.D = this.theme.gold;
      colorMap.A = this.theme.cyan;
      colorMap.C = this.theme.violet;
    } else if (state === "RECTANGLE" || state === "SQUARE") {
      colorMap.A = colorMap.B = colorMap.C = colorMap.D = this.theme.emerald;
    }

    for (const item of order) {
      const col = colorMap[item.key];
      const isRight = state === "RECTANGLE" || state === "SQUARE" || Math.abs(item.deg - 90) < 0.4;
      if (isRight) {
        this._drawRightAngleSquare(ctx, item.curr, item.prev, item.next, 14, col);
      } else {
        this._drawAngleArc(ctx, item.curr, item.prev, item.next, 24, col, false);
        // Rhombus/Square diagonal angle-bisector secondary arcs at A & C
        if ((state === "RHOMBUS" || state === "SQUARE") && (item.key === "A" || item.key === "C")) {
          this._drawAngleArc(ctx, item.curr, item.prev, item.next, 30, this.theme.gold, true);
        }
      }
    }
  }

  _drawRightAngleSquare(ctx, vertex, p1, p2, size, color) {
    const u1 = this._unit(p1.x - vertex.x, p1.y - vertex.y);
    const u2 = this._unit(p2.x - vertex.x, p2.y - vertex.y);
    const a = { x: vertex.x + u1.x * size, y: vertex.y + u1.y * size };
    const b = { x: a.x + u2.x * size, y: a.y + u2.y * size };
    const c = { x: vertex.x + u2.x * size, y: vertex.y + u2.y * size };

    ctx.save();
    ctx.fillStyle = this._hexWithAlpha(color, 0.18);
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(vertex.x, vertex.y);
    ctx.lineTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.lineTo(c.x, c.y);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.lineTo(c.x, c.y);
    ctx.stroke();
    ctx.restore();
  }

  _drawAngleArc(ctx, vertex, p1, p2, radius, color, dashed = false) {
    const a1 = Math.atan2(p1.y - vertex.y, p1.x - vertex.x);
    const a2 = Math.atan2(p2.y - vertex.y, p2.x - vertex.x);
    let diff = a2 - a1;
    while (diff <= -Math.PI) diff += Math.PI * 2;
    while (diff > Math.PI) diff -= Math.PI * 2;

    const ccw = diff < 0;
    ctx.save();
    if (!dashed) {
      ctx.fillStyle = this._hexWithAlpha(color, 0.14);
      ctx.beginPath();
      ctx.moveTo(vertex.x, vertex.y);
      ctx.arc(vertex.x, vertex.y, radius, a1, a2, ccw);
      ctx.closePath();
      ctx.fill();
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = dashed ? 1.2 : 1.8;
    if (dashed) ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.arc(vertex.x, vertex.y, radius, a1, a2, ccw);
    ctx.stroke();
    ctx.restore();
  }

  _drawDiagonals(ctx, state, pts, E, metrics, calibrationMode, calibrationConfig) {
    ctx.save();
    ctx.setLineDash([6, 5]);
    ctx.strokeStyle = "rgba(148, 163, 184, 0.65)";
    ctx.lineWidth = 1.5;

    // AC
    ctx.beginPath();
    ctx.moveTo(pts.A.x, pts.A.y);
    ctx.lineTo(pts.C.x, pts.C.y);
    ctx.stroke();

    // BD
    ctx.beginPath();
    ctx.moveTo(pts.B.x, pts.B.y);
    ctx.lineTo(pts.D.x, pts.D.y);
    ctx.stroke();
    ctx.setLineDash([]);

    // 90° diagonal intersection box at E for Rhombus, Square, Kite
    if (
      state === "RHOMBUS" ||
      state === "SQUARE" ||
      state === "KITE" ||
      metrics.invariants.diagonalsPerp
    ) {
      this._drawRightAngleSquare(ctx, E, pts.A, pts.B, 11, this.theme.gold);
    }

    // Half-diagonal congruence tick marks
    if (state === "RECTANGLE" || state === "SQUARE") {
      // All 4 half-diagonals congruent (single gold tick on all 4)
      this._drawTickMarks(ctx, pts.A, E, 1, this.theme.emerald, 5.5);
      this._drawTickMarks(ctx, E, pts.C, 1, this.theme.emerald, 5.5);
      this._drawTickMarks(ctx, pts.B, E, 1, this.theme.emerald, 5.5);
      this._drawTickMarks(ctx, E, pts.D, 1, this.theme.emerald, 5.5);
    } else if (state === "PARALLELOGRAM" || state === "RHOMBUS") {
      this._drawTickMarks(ctx, pts.A, E, 1, this.theme.gold, 5.5);
      this._drawTickMarks(ctx, E, pts.C, 1, this.theme.gold, 5.5);
      this._drawTickMarks(ctx, pts.B, E, 2, this.theme.cyan, 5.5);
      this._drawTickMarks(ctx, E, pts.D, 2, this.theme.cyan, 5.5);
    } else if (state === "KITE") {
      // ONLY short diagonal BD is bisected
      this._drawTickMarks(ctx, pts.B, E, 1, this.theme.gold, 5.5);
      this._drawTickMarks(ctx, E, pts.D, 1, this.theme.gold, 5.5);
    }

    // Center E node
    ctx.fillStyle = this.theme.gold;
    ctx.beginPath();
    ctx.arc(E.x, E.y, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = this.theme.bg;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Label E
    this._drawBadge(ctx, E.x + 14, E.y - 12, "E", this.theme.gold, true);
    ctx.restore();
  }

  _drawMidsegment(ctx, state, M, N, metrics, calibrationMode, calibrationConfig) {
    ctx.save();
    const isIso = state === "ISO_TRAPEZOID";
    ctx.strokeStyle = isIso ? this.theme.emerald : "rgba(16, 185, 129, 0.55)";
    ctx.lineWidth = isIso ? 2.2 : 1.4;
    ctx.setLineDash([7, 4]);
    ctx.beginPath();
    ctx.moveTo(M.x, M.y);
    ctx.lineTo(N.x, N.y);
    ctx.stroke();
    ctx.setLineDash([]);

    // Pins M and N
    for (const [lbl, pt] of [["M", M], ["N", N]]) {
      ctx.fillStyle = this.theme.emerald;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 4.5, 0, Math.PI * 2);
      ctx.fill();
      this._drawBadge(ctx, pt.x + (lbl === "M" ? -16 : 16), pt.y, lbl, this.theme.emerald, true);
    }

    // Midsegment callout
    const mid = { x: (M.x + N.x) / 2, y: (M.y + N.y) / 2 };
    let text = `MN = ${metrics.midsegment.MN.toFixed(1)}`;
    let col = this.theme.emerald;
    if (calibrationMode && calibrationConfig && calibrationConfig.questionMarks.includes("MN")) {
      text = "MN = ?";
      col = this.theme.gold;
    }
    this._drawPillLabel(ctx, mid.x, mid.y - 14, text, col);
    ctx.restore();
  }

  _drawEdgeNotations(ctx, state, pts, inv) {
    // 1. Parallel chevrons (> and >>)
    if (
      state === "TRAPEZOID" ||
      state === "ISO_TRAPEZOID" ||
      state === "PARALLELOGRAM" ||
      state === "RECTANGLE" ||
      state === "RHOMBUS" ||
      state === "SQUARE"
    ) {
      // Pair 1: AB || DC (draw both pointing left->right direction: A->B and D->C)
      this._drawParallelChevrons(ctx, pts.A, pts.B, 1, this.theme.gold);
      this._drawParallelChevrons(ctx, pts.D, pts.C, 1, this.theme.gold);
    }
    if (
      state === "PARALLELOGRAM" ||
      state === "RECTANGLE" ||
      state === "RHOMBUS" ||
      state === "SQUARE"
    ) {
      // Pair 2: AD || BC (draw both pointing A->D and B->C)
      this._drawParallelChevrons(ctx, pts.A, pts.D, 2, this.theme.cyan);
      this._drawParallelChevrons(ctx, pts.B, pts.C, 2, this.theme.cyan);
    }

    // 2. Congruence tick marks on sides (offset slightly from midpoint when chevrons present)
    if (state === "RHOMBUS" || state === "SQUARE") {
      this._drawTickMarks(ctx, pts.A, pts.B, 1, this.theme.emerald, 7, 0.34);
      this._drawTickMarks(ctx, pts.B, pts.C, 1, this.theme.emerald, 7, 0.34);
      this._drawTickMarks(ctx, pts.C, pts.D, 1, this.theme.emerald, 7, 0.34);
      this._drawTickMarks(ctx, pts.D, pts.A, 1, this.theme.emerald, 7, 0.34);
    } else if (state === "PARALLELOGRAM" || state === "RECTANGLE") {
      this._drawTickMarks(ctx, pts.A, pts.B, 1, this.theme.gold, 7, 0.34);
      this._drawTickMarks(ctx, pts.D, pts.C, 1, this.theme.gold, 7, 0.34);
      this._drawTickMarks(ctx, pts.A, pts.D, 2, this.theme.cyan, 7, 0.34);
      this._drawTickMarks(ctx, pts.B, pts.C, 2, this.theme.cyan, 7, 0.34);
    } else if (state === "ISO_TRAPEZOID") {
      this._drawTickMarks(ctx, pts.A, pts.D, 1, this.theme.emerald, 7, 0.5);
      this._drawTickMarks(ctx, pts.B, pts.C, 1, this.theme.emerald, 7, 0.5);
    } else if (state === "KITE") {
      this._drawTickMarks(ctx, pts.A, pts.B, 1, this.theme.cyan, 7, 0.5);
      this._drawTickMarks(ctx, pts.A, pts.D, 1, this.theme.cyan, 7, 0.5);
      this._drawTickMarks(ctx, pts.C, pts.B, 2, this.theme.gold, 7, 0.5);
      this._drawTickMarks(ctx, pts.C, pts.D, 2, this.theme.gold, 7, 0.5);
    }
  }

  _drawParallelChevrons(ctx, p1, p2, count, color) {
    const mx = (p1.x + p2.x) / 2;
    const my = (p1.y + p2.y) / 2;
    const u = this._unit(p2.x - p1.x, p2.y - p1.y);
    const n = { x: -u.y, y: u.x };
    const size = 6.5;

    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    for (let i = 0; i < count; i++) {
      const offset = (i - (count - 1) / 2) * 6.5;
      const cx = mx + u.x * offset;
      const cy = my + u.y * offset;
      ctx.beginPath();
      ctx.moveTo(cx - u.x * size + n.x * size * 0.72, cy - u.y * size + n.y * size * 0.72);
      ctx.lineTo(cx + u.x * size * 0.45, cy + u.y * size * 0.45);
      ctx.lineTo(cx - u.x * size - n.x * size * 0.72, cy - u.y * size - n.y * size * 0.72);
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawTickMarks(ctx, p1, p2, count, color, halfLen = 6, tPos = 0.5) {
    const mx = p1.x + (p2.x - p1.x) * tPos;
    const my = p1.y + (p2.y - p1.y) * tPos;
    const u = this._unit(p2.x - p1.x, p2.y - p1.y);
    const n = { x: -u.y, y: u.x };

    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    for (let i = 0; i < count; i++) {
      const offset = (i - (count - 1) / 2) * 5;
      const cx = mx + u.x * offset;
      const cy = my + u.y * offset;
      ctx.beginPath();
      ctx.moveTo(cx - n.x * halfLen, cy - n.y * halfLen);
      ctx.lineTo(cx + n.x * halfLen, cy + n.y * halfLen);
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawLabels(ctx, state, pts, E, M, N, metrics, showDiagonals, calibrationMode, calibrationConfig) {
    const centroid = {
      x: (pts.A.x + pts.B.x + pts.C.x + pts.D.x) / 4,
      y: (pts.A.y + pts.B.y + pts.C.y + pts.D.y) / 4
    };

    const edges = [
      { id: "AB", p1: pts.A, p2: pts.B, val: metrics.sides.AB },
      { id: "BC", p1: pts.B, p2: pts.C, val: metrics.sides.BC },
      { id: "CD", p1: pts.C, p2: pts.D, val: metrics.sides.CD, altId: "DC" },
      { id: "DA", p1: pts.D, p2: pts.A, val: metrics.sides.DA, altId: "AD" }
    ];

    if (!calibrationMode) {
      // Live CAD side lengths
      for (const e of edges) {
        const mid = { x: (e.p1.x + e.p2.x) / 2, y: (e.p1.y + e.p2.y) / 2 };
        const out = this._unit(mid.x - centroid.x, mid.y - centroid.y);
        this._drawPillLabel(ctx, mid.x + out.x * 22, mid.y + out.y * 22, `${e.val.toFixed(1)}`, "#94A3B8", true);
      }

      // Live vertex angle readouts tucked inside corners
      const cornerAngles = [
        { p: pts.A, deg: metrics.angles.A },
        { p: pts.B, deg: metrics.angles.B },
        { p: pts.C, deg: metrics.angles.C },
        { p: pts.D, deg: metrics.angles.D }
      ];
      for (const c of cornerAngles) {
        const inward = this._unit(centroid.x - c.p.x, centroid.y - c.p.y);
        ctx.save();
        ctx.font = "600 11px 'JetBrains Mono', Consolas, monospace";
        ctx.fillStyle = "#CBD5E1";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(`${c.deg.toFixed(1)}°`, c.p.x + inward.x * 38, c.p.y + inward.y * 38);
        ctx.restore();
      }
      return;
    }

    // Calibration Mode: display exact puzzle givens & pulsing '?' unknown targets
    if (!calibrationConfig) return;
    const givens = calibrationConfig.givenLabels || {};
    const qms = calibrationConfig.questionMarks || [];

    for (const e of edges) {
      const mid = { x: (e.p1.x + e.p2.x) / 2, y: (e.p1.y + e.p2.y) / 2 };
      const out = this._unit(mid.x - centroid.x, mid.y - centroid.y);
      const lx = mid.x + out.x * 26;
      const ly = mid.y + out.y * 26;

      if (givens[e.id]) {
        this._drawPillLabel(ctx, lx, ly, `${e.id} = ${givens[e.id]}`, this.theme.cyan);
      } else if (e.altId && givens[e.altId]) {
        this._drawPillLabel(ctx, lx, ly, `${e.altId} = ${givens[e.altId]}`, this.theme.cyan);
      } else if (qms.includes(e.id) || (e.altId && qms.includes(e.altId))) {
        const name = qms.includes(e.id) ? e.id : e.altId;
        this._drawPillLabel(ctx, lx, ly, `${name} = ?`, this.theme.gold);
      }
    }

    // Corner given / unknown angles
    const angleSlots = [
      { key: "angleA", alt: "angleBAD", p: pts.A, lbl: "∠A" },
      { key: "angleB", p: pts.B, lbl: "∠B" },
      { key: "angleC", p: pts.C, lbl: "∠C" },
      { key: "angleD", p: pts.D, lbl: "∠D" }
    ];
    for (const slot of angleSlots) {
      const inward = this._unit(centroid.x - slot.p.x, centroid.y - slot.p.y);
      const lx = slot.p.x + inward.x * 46;
      const ly = slot.p.y + inward.y * 46;
      if (givens[slot.key]) {
        this._drawPillLabel(ctx, lx, ly, `${slot.lbl} = ${givens[slot.key]}`, this.theme.cyan);
      } else if (qms.includes(slot.key)) {
        this._drawPillLabel(ctx, lx, ly, `${slot.lbl} = ?`, this.theme.gold);
      } else if (slot.alt && qms.includes(slot.alt)) {
        this._drawPillLabel(ctx, lx, ly, `∠BAD = ?`, this.theme.gold);
      }
    }

    // Special diagonal / half-corner callouts
    if (givens.AE) {
      const midAE = { x: (pts.A.x + E.x) / 2, y: (pts.A.y + E.y) / 2 };
      this._drawPillLabel(ctx, midAE.x - 16, midAE.y - 16, `AE = ${givens.AE}`, this.theme.cyan);
    }
    if (givens.AC) {
      this._drawPillLabel(ctx, E.x - 42, E.y - 24, `AC = ${givens.AC}`, this.theme.cyan);
    }
    if (givens.BD) {
      this._drawPillLabel(ctx, E.x + 50, E.y + 18, `BD = ${givens.BD}`, this.theme.cyan);
    }
    if (givens.angleBAC) {
      const pMid = { x: (pts.A.x * 0.65 + pts.B.x * 0.2 + E.x * 0.15), y: (pts.A.y * 0.65 + pts.B.y * 0.2 + E.y * 0.15) };
      this._drawPillLabel(ctx, pMid.x + 28, pMid.y - 12, `∠BAC = ${givens.angleBAC}`, this.theme.cyan);
    }
    if (qms.includes("AC")) {
      this._drawPillLabel(ctx, (E.x + pts.C.x) / 2 + 18, (E.y + pts.C.y) / 2 + 12, `AC = ?`, this.theme.gold);
    }
    if (qms.includes("BD")) {
      this._drawPillLabel(ctx, (E.x + pts.D.x) / 2 - 22, (E.y + pts.D.y) / 2 - 14, `BD = ?`, this.theme.gold);
    }
    if (qms.includes("BE")) {
      this._drawPillLabel(ctx, (E.x + pts.B.x) / 2 + 16, (E.y + pts.B.y) / 2 - 12, `BE = ?`, this.theme.gold);
    }
    if (qms.includes("angleAEB")) {
      this._drawPillLabel(ctx, E.x + 38, E.y - 24, `∠AEB = ?`, this.theme.gold);
    }
  }

  _drawVertexHandle(ctx, p, label, isHovered, isDragging, locked) {
    ctx.save();
    const r = isDragging ? 9 : isHovered ? 8.5 : 7;

    if (!locked && (isHovered || isDragging)) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, r + 8, 0, Math.PI * 2);
      ctx.fillStyle = isDragging ? "rgba(245, 158, 11, 0.24)" : "rgba(56, 189, 248, 0.22)";
      ctx.fill();
      ctx.strokeStyle = isDragging ? this.theme.gold : this.theme.cyan;
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }

    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fillStyle = locked ? "#1F242E" : isDragging ? this.theme.gold : "#121418";
    ctx.fill();
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = locked ? this.theme.gold : isDragging ? "#FFF" : this.theme.cyan;
    ctx.stroke();

    // Inner precision dot
    ctx.beginPath();
    ctx.arc(p.x, p.y, 2.2, 0, Math.PI * 2);
    ctx.fillStyle = locked ? this.theme.gold : this.theme.cyan;
    ctx.fill();

    // Vertex letter offset slightly outward from canvas center
    const dir = this._unit(p.x - this.width / 2, p.y - this.height / 2);
    const lx = p.x + dir.x * 20;
    const ly = p.y + dir.y * 20;
    this._drawBadge(ctx, lx, ly, label, locked ? this.theme.gold : "#E2E8F0", false);
    ctx.restore();
  }

  _drawBadge(ctx, x, y, text, color, small = false) {
    ctx.save();
    ctx.font = small
      ? "700 11px 'JetBrains Mono', Consolas, monospace"
      : "700 13px 'JetBrains Mono', Consolas, monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "rgba(18, 20, 24, 0.85)";
    const r = small ? 9 : 11;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = this._hexWithAlpha(color, 0.55);
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.fillText(text, x, y + 0.5);
    ctx.restore();
  }

  _drawPillLabel(ctx, x, y, text, color, subtle = false) {
    ctx.save();
    ctx.font = "600 11px 'JetBrains Mono', Consolas, monospace";
    const metrics = ctx.measureText(text);
    const padX = 7;
    const w = metrics.width + padX * 2;
    const h = 20;
    const rx = x - w / 2;
    const ry = y - h / 2;

    ctx.fillStyle = subtle ? "rgba(18, 20, 24, 0.78)" : "rgba(24, 27, 34, 0.94)";
    this._roundRect(ctx, rx, ry, w, h, 4);
    ctx.fill();
    ctx.strokeStyle = subtle ? "rgba(148, 163, 184, 0.25)" : this._hexWithAlpha(color, 0.75);
    ctx.lineWidth = subtle ? 1 : 1.3;
    ctx.stroke();

    ctx.fillStyle = color;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, x, y + 0.5);
    ctx.restore();
  }

  _drawPartLockIndicators(ctx, partLockMode, pts, state) {
    const centroid = {
      x: (pts.A.x + pts.B.x + pts.C.x + pts.D.x) / 4,
      y: (pts.A.y + pts.B.y + pts.C.y + pts.D.y) / 4
    };
    const pulse = 0.5 + 0.5 * Math.sin(this.time * 4.0);

    ctx.save();
    if (partLockMode === "sides") {
      // Soft golden lock-rail glow along the 4 frozen sides
      ctx.strokeStyle = `rgba(246, 201, 94, ${(0.32 + pulse * 0.2).toFixed(3)})`;
      ctx.lineWidth = 6;
      ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(pts.A.x, pts.A.y);
      ctx.lineTo(pts.B.x, pts.B.y);
      ctx.lineTo(pts.C.x, pts.C.y);
      ctx.lineTo(pts.D.x, pts.D.y);
      ctx.closePath();
      ctx.stroke();

      // Draw crisp mini brass padlock badge tucked just inside each edge midpoint (away from outer length pills)
      const pairs = [
        [pts.A, pts.B],
        [pts.B, pts.C],
        [pts.C, pts.D],
        [pts.D, pts.A]
      ];
      for (const [p1, p2] of pairs) {
        const mx = (p1.x + p2.x) / 2;
        const my = (p1.y + p2.y) / 2;
        const inward = this._unit(centroid.x - mx, centroid.y - my);
        this._drawMiniPadlock(ctx, mx + inward.x * 16, my + inward.y * 16, "#F6C95E");
      }
    } else if (partLockMode === "angles") {
      // Draw crisp cyan lock halo rings + mini padlock pins near all 4 frozen corners
      const corners = [pts.A, pts.B, pts.C, pts.D];
      for (const p of corners) {
        ctx.strokeStyle = `rgba(56, 189, 248, ${(0.45 + pulse * 0.3).toFixed(3)})`;
        ctx.lineWidth = 1.6;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.arc(p.x, p.y, 14, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        const inward = this._unit(centroid.x - p.x, centroid.y - p.y);
        this._drawMiniPadlock(ctx, p.x + inward.x * 22, p.y + inward.y * 22, "#38BDF8");
      }
    }
    ctx.restore();
  }

  _drawMiniPadlock(ctx, x, y, color) {
    ctx.save();
    // Circular dark badge
    ctx.fillStyle = "rgba(12, 18, 28, 0.92)";
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(x, y, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Padlock shackle (top arch)
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.35;
    ctx.beginPath();
    ctx.arc(x, y - 1.5, 2.6, Math.PI, 0, false);
    ctx.stroke();

    // Padlock body
    ctx.fillStyle = color;
    this._roundRect(ctx, x - 3.6, y - 1.2, 7.2, 5.4, 1.2);
    ctx.fill();

    // Keyhole dot
    ctx.fillStyle = "#0B111C";
    ctx.beginPath();
    ctx.arc(x, y + 1.5, 1.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  _drawViewportHUD(ctx, stateId, calibrationMode, calibrationConfig, partLockMode = "none") {
    const info = this.config.states[stateId];
    if (!info) return;
    ctx.save();
    ctx.font = "600 10.5px 'JetBrains Mono', Consolas, monospace";
    ctx.textAlign = "left";
    ctx.fillStyle = "rgba(148, 163, 184, 0.72)";
    const tag = calibrationMode && calibrationConfig
      ? `LOCKED // ${calibrationConfig.schematicNote}`
      : `${info.code} // ${info.name.toUpperCase()}  [${info.depedCode}]`;
    ctx.fillText(tag, 16, 52);

    // Clear Part-Lock status badge right below the CAD code line
    if (!calibrationMode && (partLockMode === "sides" || partLockMode === "angles")) {
      const isSides = partLockMode === "sides";
      const isRigidTruss =
        isSides &&
        (stateId === "RECTANGLE" || stateId === "SQUARE" || stateId === "TRAPEZOID" || stateId === "ISO_TRAPEZOID");
      const isCompact = this.width < 460;
      const lockText = isSides
        ? isRigidTruss
          ? (isCompact ? "SIDES LOCKED // ROTATE" : "SIDES LOCKED // RIGID FRAME (DRAG TO ROTATE)")
          : (isCompact ? "SIDES LOCKED // ANGLES ONLY" : "SIDES LOCKED // DRAG TO ADJUST ANGLES ONLY")
        : stateId === "PARALLELOGRAM" || stateId === "RECTANGLE"
          ? (isCompact ? "ANGLES LOCKED // SIDES ONLY" : "ANGLES LOCKED // DRAG TO STRETCH SIDES ONLY")
          : (isCompact ? "ANGLES LOCKED // SCALE SIDES" : "ANGLES LOCKED // DRAG TO SCALE SIDES ONLY");
      const col = isSides ? "#F6C95E" : "#38BDF8";

      ctx.font = isCompact
        ? "700 9.5px 'JetBrains Mono', Consolas, monospace"
        : "700 10.5px 'JetBrains Mono', Consolas, monospace";
      const tw = ctx.measureText(lockText).width;
      const bw = Math.min(this.width - 28, tw + 24);
      const bh = 22;
      // In wide Prologue mode, place pill centered in the clean top strip; in docked Acts/mobile, place cleanly at top-left below HUD line
      const centerTop = stateId === "FREE_QUAD" && this.width >= 900;
      const bx = centerTop ? Math.round((this.width - bw) / 2) : 14;
      const by = centerTop ? 15 : isCompact ? 56 : 60;

      ctx.fillStyle = "rgba(12, 18, 28, 0.90)";
      this._roundRect(ctx, bx, by, bw, bh, 5);
      ctx.fill();
      ctx.strokeStyle = this._hexWithAlpha(col, 0.8);
      ctx.lineWidth = 1.25;
      ctx.stroke();

      // Tiny padlock dot on left of pill
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(bx + 10, by + bh / 2, 3, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = col;
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(lockText, bx + 18, by + bh / 2 + 0.5);
    }
    ctx.restore();
  }

  _updateAndDrawParticles(ctx) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vx *= 0.96;
      p.vy *= 0.96;
      p.life -= p.decay;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.globalAlpha = p.life;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  /**
   * Title Screen Ambient Golden Dust Motes & Sunlit Sparkles
   * (Renders cleanly on a transparent canvas over assets/title-bg.jpg)
   */
  renderTitleDemo(t) {
    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);
    ctx.clearRect(0, 0, this.width, this.height);

    if (!this._titleMotes || this._titleMotes.length === 0) {
      this._titleMotes = [];
      for (let i = 0; i < 42; i++) {
        this._titleMotes.push({
          x: Math.random() * this.width,
          y: Math.random() * this.height,
          r: 1.0 + Math.random() * 2.2,
          vx: 0.14 + Math.random() * 0.34,
          vy: -0.18 - Math.random() * 0.32,
          phase: Math.random() * Math.PI * 2,
          warm: Math.random() > 0.22
        });
      }
    }

    for (const m of this._titleMotes) {
      m.x += m.vx + Math.sin(t * 0.7 + m.phase) * 0.15;
      m.y += m.vy;
      if (m.x > this.width + 10) m.x = -10;
      if (m.y < -10) {
        m.y = this.height + 10;
        m.x = Math.random() * this.width;
      }

      const twinkle = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(t * 2.2 + m.phase));
      ctx.save();
      ctx.globalAlpha = twinkle;
      ctx.fillStyle = m.warm ? "#FFE79A" : "#E0F2FE";
      ctx.shadowColor = m.warm ? "#F59E0B" : "#38BDF8";
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  }

  /**
   * Finale Trial 3: Minimal-Constraint Mystery Blueprint Mini-Canvas
   */
  renderMysteryBlueprint(preset) {
    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);
    this._drawBlueprintGrid(ctx, this.width, this.height, 16, false);

    const cx = this.width / 2;
    const cy = this.height / 2;

    if (preset === "MYSTERY_RECT") {
      // 4 right angles marked, side lengths unlabeled (visually rectangular, not square)
      const A = { x: cx - 86, y: cy + 52 };
      const B = { x: cx + 86, y: cy + 52 };
      const C = { x: cx + 86, y: cy - 52 };
      const D = { x: cx - 86, y: cy - 52 };
      this._drawMysteryShape(ctx, [A, B, C, D]);
      this._drawRightAngleSquare(ctx, A, D, B, 13, this.theme.gold);
      this._drawRightAngleSquare(ctx, B, A, C, 13, this.theme.gold);
      this._drawRightAngleSquare(ctx, C, B, D, 13, this.theme.gold);
      this._drawRightAngleSquare(ctx, D, C, A, 13, this.theme.gold);
    } else if (preset === "MYSTERY_QUAD_TRAP") {
      // Only ONE pair of adjacent equal sides marked, no parallel arrows
      const A = { x: cx - 78, y: cy + 48 };
      const B = { x: cx + 74, y: cy + 62 };
      const C = { x: cx + 86, y: cy - 42 };
      const D = { x: cx - 44, y: cy - 62 };
      // Adjust D so AD == AB strictly for visual honesty
      const L = Math.hypot(B.x - A.x, B.y - A.y);
      const dirAD = this._unit(-10, -100);
      const Dexact = { x: A.x + dirAD.x * L * 0.72, y: A.y + dirAD.y * L * 0.72 };
      const Bexact = { x: A.x + L * 0.72, y: A.y + 8 };
      this._drawMysteryShape(ctx, [A, Bexact, C, Dexact]);
      // Mark ONLY AB and AD with single tick
      this._drawTickMarks(ctx, A, Bexact, 1, this.theme.gold, 7);
      this._drawTickMarks(ctx, A, Dexact, 1, this.theme.gold, 7);
    } else if (preset === "MYSTERY_SQUARE") {
      // 4 equal sides marked + 1 right-angle corner marked
      const s = 58;
      const A = { x: cx - s, y: cy + s };
      const B = { x: cx + s, y: cy + s };
      const C = { x: cx + s, y: cy - s };
      const D = { x: cx - s, y: cy - s };
      this._drawMysteryShape(ctx, [A, B, C, D]);
      this._drawTickMarks(ctx, A, B, 1, this.theme.emerald, 7);
      this._drawTickMarks(ctx, B, C, 1, this.theme.emerald, 7);
      this._drawTickMarks(ctx, C, D, 1, this.theme.emerald, 7);
      this._drawTickMarks(ctx, D, A, 1, this.theme.emerald, 7);
      this._drawRightAngleSquare(ctx, A, D, B, 14, this.theme.gold);
    }

    ctx.restore();
  }

  _drawMysteryShape(ctx, pts) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.closePath();
    ctx.fillStyle = "rgba(56, 189, 248, 0.1)";
    ctx.fill();
    ctx.strokeStyle = this.theme.cyan;
    ctx.lineWidth = 2.4;
    ctx.stroke();

    for (const p of pts) {
      ctx.fillStyle = this.theme.bg;
      ctx.strokeStyle = this.theme.cyan;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  /**
   * Victory Screen: Rotating Master Seal of Quadra + Gold/Cyan Particles
   */
  renderVictorySeal(t) {
    this._ensureCanvasSynced();
    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);
    ctx.clearRect(0, 0, this.width, this.height);

    const cx = this.width / 2;
    const cy = this.height / 2;
    const R = Math.min(this.width, this.height) * 0.38;

    // Radiant golden-cyan core aura behind the Seal
    const aura = ctx.createRadialGradient(cx, cy, R * 0.08, cx, cy, R * 1.25);
    aura.addColorStop(0, "rgba(255, 240, 178, 0.38)");
    aura.addColorStop(0.45, "rgba(56, 189, 248, 0.22)");
    aura.addColorStop(1, "rgba(10, 15, 26, 0)");
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(cx, cy, R * 1.25, 0, Math.PI * 2);
    ctx.fill();

    // 7 orbiting forged quadrilateral sigil nodes around the outer astrolabe ring
    for (let i = 0; i < 7; i++) {
      const ang = t * 0.32 + (Math.PI * 2 * i) / 7;
      const ox = cx + Math.cos(ang) * (R * 1.12);
      const oy = cy + Math.sin(ang) * (R * 1.12);
      ctx.save();
      ctx.translate(ox, oy);
      ctx.rotate(ang + Math.PI / 4);
      ctx.fillStyle = "rgba(16, 26, 40, 0.9)";
      ctx.strokeStyle = i % 2 === 0 ? "#F6C95E" : "#38BDF8";
      ctx.shadowColor = i % 2 === 0 ? "#F59E0B" : "#38BDF8";
      ctx.shadowBlur = 12;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.rect(-7, -7, 14, 14);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Periodic ambient bursts
    if (Math.random() < 0.14) {
      const ang = Math.random() * Math.PI * 2;
      const dist = R * (0.65 + Math.random() * 0.55);
      this.particles.push({
        x: cx + Math.cos(ang) * dist,
        y: cy + Math.sin(ang) * dist,
        vx: Math.cos(ang) * (0.6 + Math.random() * 1.4),
        vy: Math.sin(ang) * (0.6 + Math.random() * 1.4),
        life: 1,
        decay: 0.016,
        size: 1.8 + Math.random() * 2.2,
        color: Math.random() > 0.45 ? this.theme.gold : this.theme.cyan
      });
    }

    // Outer calibrated ring
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(t * 0.28);
    ctx.strokeStyle = this.theme.gold;
    ctx.lineWidth = 2;
    ctx.shadowColor = this.theme.gold;
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.arc(0, 0, R, 0, Math.PI * 2);
    ctx.stroke();

    for (let i = 0; i < 24; i++) {
      const a = (Math.PI * 2 * i) / 24;
      const len = i % 3 === 0 ? 11 : 5;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * (R - len), Math.sin(a) * (R - len));
      ctx.lineTo(Math.cos(a) * R, Math.sin(a) * R);
      ctx.stroke();
    }
    ctx.restore();

    // Inner counter-rotating Square + Rhombus interlocked Seal
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-t * 0.42);
    const s = R * 0.62;
    ctx.strokeStyle = this.theme.cyan;
    ctx.lineWidth = 2.4;
    ctx.shadowColor = this.theme.cyan;
    ctx.shadowBlur = 12;
    ctx.strokeRect(-s, -s, s * 2, s * 2);

    ctx.rotate(Math.PI / 4);
    ctx.strokeStyle = this.theme.gold;
    ctx.shadowColor = this.theme.gold;
    ctx.strokeRect(-s, -s, s * 2, s * 2);

    // Core Emerald Jewel
    ctx.fillStyle = this.theme.emerald;
    ctx.shadowColor = this.theme.emerald;
    ctx.shadowBlur = 16;
    ctx.beginPath();
    ctx.arc(0, 0, 10 + Math.sin(t * 4) * 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    this._updateAndDrawParticles(ctx);
    ctx.restore();
  }

  // --- Utility ---

  _unit(x, y) {
    const l = Math.hypot(x, y);
    if (l < 1e-5) return { x: 1, y: 0 };
    return { x: x / l, y: y / l };
  }

  _smoothstep(x) {
    const c = Math.max(0, Math.min(1, x));
    return c * c * (3 - 2 * c);
  }

  _hexWithAlpha(hex, alpha) {
    if (!hex || !hex.startsWith("#")) return `rgba(56,189,248,${alpha})`;
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  _roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }
};
