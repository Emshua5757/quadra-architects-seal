/**
 * THE ARCHITECT'S SEAL: QUADRA
 * Deterministic Parametric 2D Constraint Solver
 * -------------------------------------------
 * Handles all 8 quadrilateral constraint states with 60 FPS stability,
 * bowtie/self-intersection prevention, and exact geometric measurement.
 */

window.Quadra = window.Quadra || {};

window.Quadra.ParametricSolver = class ParametricSolver {
  constructor() {
    this.state = "FREE_QUAD";
    this.unitScale = 20; // 20 world px = 1.0 CAD unit
    this.bounds = { minX: -280, maxX: 280, minY: -200, maxY: 200 };

    // Logical constrained vertices (A, B, C, D) in centered world coords
    this.vertices = this._getDefaultVertices("FREE_QUAD");
    // Smoothly interpolated display vertices for state-transition animations
    this.displayVertices = this._cloneVerts(this.vertices);

    // Internal parametric memory to keep dragging rock-solid without jitter
    this._trapTopLen = 150;
    this._isoHeight = 140;
    this._isoInset = 45;
    this._rectHeight = 150;
    this._squareSign = 1;
    this._rhombusAngle = (68 * Math.PI) / 180;
  }

  _cloneVerts(v) {
    return {
      A: { x: v.A.x, y: v.A.y },
      B: { x: v.B.x, y: v.B.y },
      C: { x: v.C.x, y: v.C.y },
      D: { x: v.D.x, y: v.D.y }
    };
  }

  setBounds(width, height, margin = 58) {
    const hw = Math.max(180, width / 2 - margin);
    const hh = Math.max(140, height / 2 - margin);
    this.bounds = { minX: -hw, maxX: hw, minY: -hh, maxY: hh };
  }

  _clampPoint(p) {
    return {
      x: Math.max(this.bounds.minX, Math.min(this.bounds.maxX, p.x)),
      y: Math.max(this.bounds.minY, Math.min(this.bounds.maxY, p.y))
    };
  }

  _getDefaultVertices(state) {
    switch (state) {
      case "FREE_QUAD":
        return {
          A: { x: -145, y: 95 },
          B: { x: 130, y: 80 },
          C: { x: 105, y: -95 },
          D: { x: -110, y: -70 }
        };
      case "TRAPEZOID":
        this._trapTopLen = 160;
        return {
          A: { x: -155, y: 85 },
          B: { x: 145, y: 85 },
          D: { x: -115, y: -75 },
          C: { x: 45, y: -75 }
        };
      case "ISO_TRAPEZOID":
        this._isoHeight = 155;
        this._isoInset = 55;
        return {
          A: { x: -165, y: 78 },
          B: { x: 165, y: 78 },
          D: { x: -110, y: -77 },
          C: { x: 110, y: -77 }
        };
      case "PARALLELOGRAM":
        return {
          A: { x: -150, y: 80 },
          B: { x: 95, y: 80 },
          D: { x: -85, y: -80 },
          C: { x: 160, y: -80 }
        };
      case "RECTANGLE":
        this._rectHeight = 150;
        return {
          A: { x: -145, y: 75 },
          B: { x: 145, y: 75 },
          D: { x: -145, y: -75 },
          C: { x: 145, y: -75 }
        };
      case "RHOMBUS": {
        const L = 180;
        const ang = (66 * Math.PI) / 180;
        this._rhombusAngle = ang;
        const A = { x: -125, y: 80 };
        const B = { x: A.x + L, y: A.y };
        const D = { x: A.x + L * Math.cos(ang), y: A.y - L * Math.sin(ang) };
        const C = { x: B.x + D.x - A.x, y: B.y + D.y - A.y };
        return { A, B, C, D };
      }
      case "SQUARE":
        this._squareSign = 1;
        return {
          A: { x: -95, y: 95 },
          B: { x: 95, y: 95 },
          D: { x: -95, y: -95 },
          C: { x: 95, y: -95 }
        };
      case "KITE":
        return {
          A: { x: 0, y: -135 },
          B: { x: 100, y: -45 },
          C: { x: 0, y: 135 },
          D: { x: -100, y: -45 }
        };
      default:
        return this._getDefaultVertices("FREE_QUAD");
    }
  }

  /**
   * Transitions smoothly into a new parametric state, projecting current
   * vertices when sensible so the transformation feels organic.
   */
  setState(newState, useFreshPreset = false) {
    this.state = newState;
    if (useFreshPreset) {
      this.vertices = this._getDefaultVertices(newState);
      return;
    }

    // If transitioning from/to KITE, use crisp kite geometry so axis AC is clear
    if (newState === "KITE") {
      this.vertices = this._getDefaultVertices("KITE");
      return;
    }

    // Otherwise project existing vertices cleanly into the target constraint
    const { A, B, C, D } = this.vertices;
    const baseVec = this._sub(B, A);
    let baseLen = this._len(baseVec);
    if (baseLen < 80) {
      this.vertices = this._getDefaultVertices(newState);
      return;
    }
    const u = { x: baseVec.x / baseLen, y: baseVec.y / baseLen };
    // Upward normal in screen space (y-down) for left-to-right AB
    const n = { x: u.y, y: -u.x };

    if (newState === "FREE_QUAD") {
      if (!this._isValidSimpleQuad(this.vertices)) {
        this.vertices = this._getDefaultVertices("FREE_QUAD");
      }
      return;
    }

    if (newState === "PARALLELOGRAM") {
      // Ensure D is reasonably offset from AB
      const dRel = this._sub(D, A);
      const h = this._dot(dRel, n);
      let newD = D;
      if (Math.abs(h) < 55) {
        newD = this._add(A, this._add(this._scale(n, 145), this._scale(u, 55)));
      }
      const newC = this._sub(this._add(B, newD), A);
      this.vertices = { A, B, D: newD, C: newC };
      this._recenterIfOutOfBounds();
      return;
    }

    if (newState === "RECTANGLE") {
      const dRel = this._sub(D, A);
      let h = this._dot(dRel, n);
      if (Math.abs(h) < 60) h = 145;
      this._rectHeight = h;
      const newD = this._add(A, this._scale(n, h));
      const newC = this._add(B, this._scale(n, h));
      this.vertices = { A, B, D: newD, C: newC };
      this._recenterIfOutOfBounds();
      return;
    }

    if (newState === "RHOMBUS") {
      const L = Math.max(120, Math.min(200, baseLen));
      const mid = this._scale(this._add(A, B), 0.5);
      const newA = this._sub(mid, this._scale(u, L / 2));
      const newB = this._add(mid, this._scale(u, L / 2));
      // Measure current angle between AB and AD
      const dRel = this._sub(D, A);
      const dLen = this._len(dRel) || 1;
      const cosA = Math.max(-0.85, Math.min(0.85, this._dot(dRel, u) / dLen));
      let ang = Math.acos(cosA);
      // Avoid 90° exact look on initial rhombus so it clearly looks slanted
      if (Math.abs(ang - Math.PI / 2) < 0.14) ang = (66 * Math.PI) / 180;
      ang = Math.max(0.45, Math.min(Math.PI - 0.45, ang));
      const sideSign = this._dot(dRel, n) >= 0 ? 1 : -1;
      const dir = this._add(this._scale(u, Math.cos(ang)), this._scale(n, sideSign * Math.sin(ang)));
      const newD = this._add(newA, this._scale(dir, L));
      const newC = this._sub(this._add(newB, newD), newA);
      this.vertices = { A: newA, B: newB, D: newD, C: newC };
      this._recenterIfOutOfBounds();
      return;
    }

    if (newState === "SQUARE") {
      const L = Math.max(130, Math.min(200, baseLen));
      const mid = this._scale(this._add(A, B), 0.5);
      const newA = this._sub(mid, this._scale(u, L / 2));
      const newB = this._add(mid, this._scale(u, L / 2));
      const dRel = this._sub(D, A);
      this._squareSign = this._dot(dRel, n) >= 0 ? 1 : -1;
      const newD = this._add(newA, this._scale(n, this._squareSign * L));
      const newC = this._add(newB, this._scale(n, this._squareSign * L));
      this.vertices = { A: newA, B: newB, D: newD, C: newC };
      this._recenterIfOutOfBounds();
      return;
    }

    if (newState === "TRAPEZOID") {
      const dRel = this._sub(D, A);
      let h = this._dot(dRel, n);
      if (Math.abs(h) < 60) h = 150;
      let t = this._dot(dRel, u);
      const newD = this._add(A, this._add(this._scale(n, h), this._scale(u, Math.max(-40, Math.min(baseLen * 0.4, t)))));
      let topLen = Math.max(70, baseLen * 0.58);
      if (Math.abs(topLen - baseLen) < 36) topLen = Math.max(60, baseLen - 55);
      this._trapTopLen = topLen;
      const newC = this._add(newD, this._scale(u, topLen));
      this.vertices = { A, B, D: newD, C: newC };
      this._recenterIfOutOfBounds();
      return;
    }

    if (newState === "ISO_TRAPEZOID") {
      const dRel = this._sub(D, A);
      let h = this._dot(dRel, n);
      if (Math.abs(h) < 60) h = 150;
      let inset = Math.max(35, Math.min(baseLen * 0.34, baseLen * 0.22));
      this._isoHeight = h;
      this._isoInset = inset;
      const newD = this._add(A, this._add(this._scale(n, h), this._scale(u, inset)));
      const newC = this._add(B, this._add(this._scale(n, h), this._scale(u, -inset)));
      this.vertices = { A, B, D: newD, C: newC };
      this._recenterIfOutOfBounds();
      return;
    }
  }

  /** Load an exact preset for Calibration Mode */
  setExactPreset(state, preset) {
    this.state = state;
    if (preset.C) {
      this.vertices = this._cloneVerts(preset);
    } else {
      // Derive C = B + D - A for parallelogram family
      this.vertices = {
        A: { x: preset.A.x, y: preset.A.y },
        B: { x: preset.B.x, y: preset.B.y },
        D: { x: preset.D.x, y: preset.D.y },
        C: {
          x: preset.B.x + preset.D.x - preset.A.x,
          y: preset.B.y + preset.D.y - preset.A.y
        }
      };
    }
  }

  resetCurrentState() {
    this.vertices = this._getDefaultVertices(this.state);
  }

  /** Advance smooth 60 FPS visual interpolation */
  stepInterpolation(isDragging) {
    const alpha = isDragging ? 0.65 : 0.22;
    for (const k of ["A", "B", "C", "D"]) {
      this.displayVertices[k].x += (this.vertices[k].x - this.displayVertices[k].x) * alpha;
      this.displayVertices[k].y += (this.vertices[k].y - this.displayVertices[k].y) * alpha;
    }
  }

  /**
   * Drag a vertex handle (A, B, C, or D) to target world coords (tx, ty)
   * while strictly enforcing the active parametric constraint.
   */
  dragVertex(key, tx, ty, snapGrid = false) {
    let target = { x: tx, y: ty };
    if (snapGrid) {
      const step = this.unitScale; // snap to 1.0 unit grid
      target.x = Math.round(target.x / step) * step;
      target.y = Math.round(target.y / step) * step;
    }
    target = this._clampPoint(target);

    const prev = this._cloneVerts(this.vertices);
    let next = this._cloneVerts(this.vertices);

    switch (this.state) {
      case "FREE_QUAD": {
        next[key] = target;
        if (this._isValidSimpleQuad(next)) {
          this.vertices = next;
          return true;
        }
        return false;
      }

      case "TRAPEZOID": {
        // AB is parallel base; C = D + s * u_AB with s != |AB|
        if (key === "A" || key === "B") {
          next[key] = target;
          const v = this._sub(next.B, next.A);
          const L = this._len(v);
          if (L < 65) return false;
          const u = { x: v.x / L, y: v.y / L };
          // Maintain C along ray from D in direction u
          let s = this._trapTopLen;
          if (Math.abs(s - L) < 28) {
            s = s < L ? Math.max(48, L - 32) : L + 32;
          }
          next.C = this._add(next.D, this._scale(u, s));
          if (this._allInBounds(next) && this._isValidSimpleQuad(next)) {
            this._trapTopLen = s;
            this.vertices = next;
            return true;
          }
          return false;
        }
        if (key === "D") {
          const v = this._sub(prev.B, prev.A);
          const L = this._len(v);
          const u = { x: v.x / L, y: v.y / L };
          const n = { x: u.y, y: -u.x };
          const h = this._dot(this._sub(target, prev.A), n);
          if (Math.abs(h) < 42) return false;
          next.D = target;
          next.C = this._add(target, this._scale(u, this._trapTopLen));
          if (this._allInBounds(next) && this._isValidSimpleQuad(next)) {
            this.vertices = next;
            return true;
          }
          return false;
        }
        if (key === "C") {
          const v = this._sub(prev.B, prev.A);
          const L = this._len(v);
          const u = { x: v.x / L, y: v.y / L };
          let s = this._dot(this._sub(target, prev.D), u);
          s = Math.max(48, Math.min(340, s));
          // Enforce exclusive trapezoid: AD not parallel to BC => |DC| != |AB|
          if (Math.abs(s - L) < 28) {
            s = s < L ? L - 28 : L + 28;
          }
          next.C = this._add(prev.D, this._scale(u, s));
          if (this._allInBounds(next) && this._isValidSimpleQuad(next)) {
            this._trapTopLen = s;
            this.vertices = next;
            return true;
          }
          return false;
        }
        return false;
      }

      case "ISO_TRAPEZOID": {
        if (key === "A" || key === "B") {
          next[key] = target;
          const v = this._sub(next.B, next.A);
          const L = this._len(v);
          if (L < 95) return false;
          const u = { x: v.x / L, y: v.y / L };
          const n = { x: u.y, y: -u.x };
          let inset = Math.max(22, Math.min(L / 2 - 24, this._isoInset));
          if (Math.abs(inset) < 22) inset = 22;
          next.D = this._add(next.A, this._add(this._scale(n, this._isoHeight), this._scale(u, inset)));
          next.C = this._add(next.B, this._add(this._scale(n, this._isoHeight), this._scale(u, -inset)));
          if (this._allInBounds(next) && this._isValidSimpleQuad(next)) {
            this._isoInset = inset;
            this.vertices = next;
            return true;
          }
          return false;
        }
        if (key === "D" || key === "C") {
          const v = this._sub(prev.B, prev.A);
          const L = this._len(v);
          const u = { x: v.x / L, y: v.y / L };
          const n = { x: u.y, y: -u.x };
          const rel = key === "D" ? this._sub(target, prev.A) : this._sub(target, prev.B);
          let h = this._dot(rel, n);
          if (Math.abs(h) < 48) h = h >= 0 ? 48 : -48;
          let inset = key === "D" ? this._dot(rel, u) : -this._dot(rel, u);
          // Prevent rectangle (inset = 0) and keep top base >= 44px
          inset = Math.max(-75, Math.min(L / 2 - 24, inset));
          if (Math.abs(inset) < 22) {
            inset = inset >= 0 ? 22 : -22;
          }
          next.D = this._add(prev.A, this._add(this._scale(n, h), this._scale(u, inset)));
          next.C = this._add(prev.B, this._add(this._scale(n, h), this._scale(u, -inset)));
          if (this._allInBounds(next) && this._isValidSimpleQuad(next)) {
            this._isoHeight = h;
            this._isoInset = inset;
            this.vertices = next;
            return true;
          }
          return false;
        }
        return false;
      }

      case "PARALLELOGRAM": {
        if (key === "C") {
          // Allow dragging C by moving D = A + C - B
          next.C = target;
          next.D = this._sub(this._add(prev.A, target), prev.B);
        } else {
          next[key] = target;
          next.C = this._sub(this._add(next.B, next.D), next.A);
        }
        if (this._allInBounds(next) && this._isValidSimpleQuad(next)) {
          this.vertices = next;
          return true;
        }
        return false;
      }

      case "RECTANGLE": {
        if (key === "A" || key === "B") {
          next[key] = target;
          const v = this._sub(next.B, next.A);
          const L = this._len(v);
          if (L < 60) return false;
          const u = { x: v.x / L, y: v.y / L };
          const n = { x: u.y, y: -u.x };
          next.D = this._add(next.A, this._scale(n, this._rectHeight));
          next.C = this._add(next.B, this._scale(n, this._rectHeight));
          if (this._allInBounds(next) && this._isValidSimpleQuad(next)) {
            this.vertices = next;
            return true;
          }
          return false;
        }
        if (key === "D" || key === "C") {
          const v = this._sub(prev.B, prev.A);
          const L = this._len(v);
          const u = { x: v.x / L, y: v.y / L };
          const n = { x: u.y, y: -u.x };
          const baseOrigin = key === "D" ? prev.A : prev.B;
          let k = this._dot(this._sub(target, baseOrigin), n);
          if (Math.abs(k) < 48) k = k >= 0 ? 48 : -48;
          next.D = this._add(prev.A, this._scale(n, k));
          next.C = this._add(prev.B, this._scale(n, k));
          if (this._allInBounds(next) && this._isValidSimpleQuad(next)) {
            this._rectHeight = k;
            this.vertices = next;
            return true;
          }
          return false;
        }
        return false;
      }

      case "RHOMBUS": {
        if (key === "A" || key === "B") {
          const oldV = this._sub(prev.B, prev.A);
          const oldD = this._sub(prev.D, prev.A);
          const oldBaseAng = Math.atan2(oldV.y, oldV.x);
          const oldDAng = Math.atan2(oldD.y, oldD.x);
          const relAng = oldDAng - oldBaseAng;

          next[key] = target;
          const v = this._sub(next.B, next.A);
          const L = this._len(v);
          if (L < 65 || L > 240) return false;
          const newBaseAng = Math.atan2(v.y, v.x);
          const newDAng = newBaseAng + relAng;
          next.D = {
            x: next.A.x + L * Math.cos(newDAng),
            y: next.A.y + L * Math.sin(newDAng)
          };
          next.C = this._sub(this._add(next.B, next.D), next.A);
          if (this._allInBounds(next) && this._isValidSimpleQuad(next)) {
            this.vertices = next;
            return true;
          }
          return false;
        }
        if (key === "D" || key === "C") {
          const v = this._sub(prev.B, prev.A);
          const L = this._len(v);
          const origin = key === "D" ? prev.A : prev.B;
          const dir = this._sub(target, origin);
          if (this._len(dir) < 10) return false;
          const theta = Math.atan2(dir.y, dir.x);
          const candD = {
            x: prev.A.x + L * Math.cos(theta),
            y: prev.A.y + L * Math.sin(theta)
          };
          const candC = this._sub(this._add(prev.B, candD), prev.A);
          next.D = candD;
          next.C = candC;
          if (this._allInBounds(next) && this._isValidSimpleQuad(next)) {
            this.vertices = next;
            return true;
          }
          return false;
        }
        return false;
      }

      case "SQUARE": {
        if (key === "A" || key === "B") {
          next[key] = target;
          const v = this._sub(next.B, next.A);
          const L = this._len(v);
          if (L < 60 || L > 240) return false;
          const u = { x: v.x / L, y: v.y / L };
          const n = { x: u.y, y: -u.x };
          next.D = this._add(next.A, this._scale(n, this._squareSign * L));
          next.C = this._add(next.B, this._scale(n, this._squareSign * L));
          if (this._allInBounds(next) && this._isValidSimpleQuad(next)) {
            this.vertices = next;
            return true;
          }
          return false;
        }
        if (key === "D" || key === "C") {
          // Rotate & scale square around opposite corner A (if dragging C) or B (if dragging D)
          const pivot = key === "D" ? prev.A : prev.B;
          const vec = this._sub(target, pivot);
          const L = this._len(vec);
          if (L < 60 || L > 240) return false;
          // nDir points along AD (from A to D) or BC (from B to C)
          const nDir = { x: vec.x / L, y: vec.y / L };
          // Base direction u perpendicular to nDir
          const u = { x: -this._squareSign * nDir.y, y: this._squareSign * nDir.x };
          if (key === "D") {
            next.A = prev.A;
            next.D = target;
            next.B = this._add(prev.A, this._scale(u, L));
            next.C = this._add(target, this._scale(u, L));
          } else {
            next.B = prev.B;
            next.C = target;
            next.A = this._sub(prev.B, this._scale(u, L));
            next.D = this._sub(target, this._scale(u, L));
          }
          if (this._allInBounds(next) && this._isValidSimpleQuad(next)) {
            this.vertices = next;
            return true;
          }
          return false;
        }
        return false;
      }

      case "KITE": {
        // Primary symmetry axis AC; D is exact orthogonal reflection of B across line AC
        if (key === "A" || key === "C") {
          const oldAxis = this._sub(prev.C, prev.A);
          const oldAxisLen = this._len(oldAxis) || 1;
          const oldS = { x: oldAxis.x / oldAxisLen, y: oldAxis.y / oldAxisLen };
          const oldPerp = { x: -oldS.y, y: oldS.x };
          const bRel = this._sub(prev.B, prev.A);
          const fracAlong = this._dot(bRel, oldS) / oldAxisLen;
          const distPerp = this._dot(bRel, oldPerp);

          next[key] = target;
          const axis = this._sub(next.C, next.A);
          const axisLen = this._len(axis);
          if (axisLen < 95) return false;
          const s = { x: axis.x / axisLen, y: axis.y / axisLen };
          const perp = { x: -s.y, y: s.x };
          const E = this._add(next.A, this._scale(s, fracAlong * axisLen));
          next.B = this._add(E, this._scale(perp, distPerp));
          next.D = this._sub(E, this._scale(perp, distPerp));
          if (this._allInBounds(next) && this._isValidSimpleQuad(next)) {
            this.vertices = next;
            return true;
          }
          return false;
        }
        if (key === "B" || key === "D") {
          const axis = this._sub(prev.C, prev.A);
          const axisLen = this._len(axis);
          const s = { x: axis.x / axisLen, y: axis.y / axisLen };
          const rel = this._sub(target, prev.A);
          let along = this._dot(rel, s);
          // Keep E strictly inside segment AC so kite stays convex and readable
          along = Math.max(axisLen * 0.14, Math.min(axisLen * 0.86, along));
          const E = this._add(prev.A, this._scale(s, along));
          const perpVec = this._sub(target, E);
          const perpLen = this._len(perpVec);
          if (perpLen < 35) return false;
          const clampedTarget = this._add(E, perpVec);
          const reflected = this._sub(this._scale(E, 2), clampedTarget);
          if (key === "B") {
            next.B = clampedTarget;
            next.D = reflected;
          } else {
            next.D = clampedTarget;
            next.B = reflected;
          }
          if (this._allInBounds(next) && this._isValidSimpleQuad(next)) {
            this.vertices = next;
            return true;
          }
          return false;
        }
        return false;
      }

      default:
        return false;
    }
  }

  /**
   * Compute full real-time geometric telemetry from current vertices
   */
  computeMetrics(useDisplay = false) {
    const v = useDisplay ? this.displayVertices : this.vertices;
    const { A, B, C, D } = v;
    const s = this.unitScale;

    const AB = this._dist(A, B) / s;
    const BC = this._dist(B, C) / s;
    const CD = this._dist(C, D) / s;
    const DA = this._dist(D, A) / s;
    const perimeter = AB + BC + CD + DA;

    const angleA = this._interiorAngle(D, A, B);
    const angleB = this._interiorAngle(A, B, C);
    const angleC = this._interiorAngle(B, C, D);
    const angleD = this._interiorAngle(C, D, A);
    const angleSum = angleA + angleB + angleC + angleD;

    const AC = this._dist(A, C) / s;
    const BD = this._dist(B, D) / s;

    const E = this._lineIntersection(A, C, B, D) || {
      x: (A.x + B.x + C.x + D.x) / 4,
      y: (A.y + B.y + C.y + D.y) / 4
    };

    const AE = this._dist(A, E) / s;
    const EC = this._dist(E, C) / s;
    const BE = this._dist(B, E) / s;
    const ED = this._dist(E, D) / s;

    const angleAEB = this._angleBetweenLines(this._sub(C, A), this._sub(D, B));
    const angleBAC = this._interiorAngle(B, A, C);
    const angleCAD = this._interiorAngle(C, A, D);

    // Midsegment MN for trapezoids (midpoints of AD and BC)
    const M = { x: (A.x + D.x) / 2, y: (A.y + D.y) / 2 };
    const N = { x: (B.x + C.x) / 2, y: (B.y + C.y) / 2 };
    const MN = this._dist(M, N) / s;

    // Parallel checks (normalized cross product < tol)
    const parallelAB_DC = this._areParallel(this._sub(B, A), this._sub(C, D));
    const parallelAD_BC = this._areParallel(this._sub(D, A), this._sub(C, B));

    const eq = (a, b, tol = 0.08) => Math.abs(a - b) <= tol;
    const eqDeg = (a, b, tol = 0.4) => Math.abs(a - b) <= tol;

    const invariants = {
      angleSum360: eqDeg(angleSum, 360, 0.8),
      parallelAB_DC,
      parallelAD_BC,
      oppSidesEqual: eq(AB, CD) && eq(BC, DA),
      allSidesEqual: eq(AB, BC) && eq(BC, CD) && eq(CD, DA),
      oppAnglesEqual: eqDeg(angleA, angleC) && eqDeg(angleB, angleD),
      consecSupplementary: eqDeg(angleA + angleB, 180) && eqDeg(angleB + angleC, 180),
      allRightAngles: eqDeg(angleA, 90) && eqDeg(angleB, 90) && eqDeg(angleC, 90) && eqDeg(angleD, 90),
      diagonalsBisectBoth: eq(AE, EC) && eq(BE, ED),
      diagonalsEqual: eq(AC, BD),
      diagonalsPerp: eqDeg(angleAEB, 90, 0.6),
      diagonalsBisectAngles: eqDeg(angleBAC, angleCAD, 0.6) && this.state !== "FREE_QUAD" && (this.state === "RHOMBUS" || this.state === "SQUARE" || this.state === "KITE"),
      isoLegsEqual: eq(DA, BC) && parallelAB_DC && !parallelAD_BC,
      midsegmentValid: parallelAB_DC && eq(MN, (AB + CD) / 2, 0.1),
      kiteAdjacentEqual: eq(AB, DA) && eq(BC, CD),
      kiteSingleBisect: eq(BE, ED)
    };

    return {
      vertices: v,
      sides: { AB, BC, CD, DA, perimeter },
      angles: { A: angleA, B: angleB, C: angleC, D: angleD, sum: angleSum, AEB: angleAEB, BAC: angleBAC, CAD: angleCAD },
      diagonals: { AC, BD, E, AE, EC, BE, ED },
      midsegment: { M, N, MN },
      invariants
    };
  }

  // --- Geometry helpers ---

  _sub(a, b) { return { x: a.x - b.x, y: a.y - b.y }; }
  _add(a, b) { return { x: a.x + b.x, y: a.y + b.y }; }
  _scale(v, k) { return { x: v.x * k, y: v.y * k }; }
  _dot(a, b) { return a.x * b.x + a.y * b.y; }
  _cross(a, b) { return a.x * b.y - a.y * b.x; }
  _len(v) { return Math.hypot(v.x, v.y); }
  _dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }

  _areParallel(v1, v2) {
    const l1 = this._len(v1);
    const l2 = this._len(v2);
    if (l1 < 1e-4 || l2 < 1e-4) return false;
    return Math.abs(this._cross(v1, v2)) / (l1 * l2) < 0.015;
  }

  _interiorAngle(prev, curr, next) {
    const v1 = this._sub(prev, curr);
    const v2 = this._sub(next, curr);
    const l1 = this._len(v1);
    const l2 = this._len(v2);
    if (l1 < 1e-5 || l2 < 1e-5) return 0;
    const cos = Math.max(-1, Math.min(1, this._dot(v1, v2) / (l1 * l2)));
    return (Math.acos(cos) * 180) / Math.PI;
  }

  _angleBetweenLines(v1, v2) {
    const l1 = this._len(v1);
    const l2 = this._len(v2);
    if (l1 < 1e-5 || l2 < 1e-5) return 0;
    const cos = Math.min(1, Math.abs(this._dot(v1, v2)) / (l1 * l2));
    return (Math.acos(cos) * 180) / Math.PI;
  }

  _lineIntersection(p1, p2, p3, p4) {
    const denom = (p1.x - p2.x) * (p3.y - p4.y) - (p1.y - p2.y) * (p3.x - p4.x);
    if (Math.abs(denom) < 1e-5) return null;
    const det1 = p1.x * p2.y - p1.y * p2.x;
    const det2 = p3.x * p4.y - p3.y * p4.x;
    return {
      x: (det1 * (p3.x - p4.x) - (p1.x - p2.x) * det2) / denom,
      y: (det1 * (p3.y - p4.y) - (p1.y - p2.y) * det2) / denom
    };
  }

  _segmentsIntersect(p1, p2, p3, p4) {
    const ccw = (a, b, c) => (c.y - a.y) * (b.x - a.x) - (b.y - a.y) * (c.x - a.x);
    const d1 = ccw(p3, p4, p1);
    const d2 = ccw(p3, p4, p2);
    const d3 = ccw(p1, p2, p3);
    const d4 = ccw(p1, p2, p4);
    return ((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0));
  }

  _isValidSimpleQuad(v) {
    const pts = [v.A, v.B, v.C, v.D];
    // Minimum edge length
    for (let i = 0; i < 4; i++) {
      if (this._dist(pts[i], pts[(i + 1) % 4]) < 42) return false;
    }
    // No bowtie self-intersection (opposite segments must not cross)
    if (this._segmentsIntersect(v.A, v.B, v.C, v.D)) return false;
    if (this._segmentsIntersect(v.B, v.C, v.D, v.A)) return false;

    // Consistent convex/simple cross-product winding & minimum interior angle
    let area2 = 0;
    for (let i = 0; i < 4; i++) {
      const p1 = pts[i];
      const p2 = pts[(i + 1) % 4];
      area2 += p1.x * p2.y - p2.x * p1.y;
    }
    if (Math.abs(area2) < 4200) return false;

    // Prevent reflex/degenerate collapse (< 14° corner or > 170° collinearity)
    const signs = [];
    for (let i = 0; i < 4; i++) {
      const prev = pts[(i + 3) % 4];
      const curr = pts[i];
      const next = pts[(i + 1) % 4];
      const c = this._cross(this._sub(curr, prev), this._sub(next, curr));
      signs.push(Math.sign(c));
      const ang = this._interiorAngle(prev, curr, next);
      if (ang < 14 || ang > 168) return false;
    }
    // Keep polygon convex for clean interior angle rendering & diagonal intersection inside
    const firstSign = signs[0];
    if (firstSign === 0 || signs.some((s) => s !== firstSign)) return false;
    return true;
  }

  _allInBounds(v) {
    for (const k of ["A", "B", "C", "D"]) {
      const p = v[k];
      if (
        p.x < this.bounds.minX ||
        p.x > this.bounds.maxX ||
        p.y < this.bounds.minY ||
        p.y > this.bounds.maxY
      ) {
        return false;
      }
    }
    return true;
  }

  _recenterIfOutOfBounds() {
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const k of ["A", "B", "C", "D"]) {
      minX = Math.min(minX, this.vertices[k].x);
      maxX = Math.max(maxX, this.vertices[k].x);
      minY = Math.min(minY, this.vertices[k].y);
      maxY = Math.max(maxY, this.vertices[k].y);
    }
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;
    for (const k of ["A", "B", "C", "D"]) {
      this.vertices[k].x -= cx;
      this.vertices[k].y -= cy;
    }
  }
};
