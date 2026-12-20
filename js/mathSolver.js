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

    // Interactive Part Locks ("none" | "sides" | "angles") for easier CAD manipulation
    this.partLockMode = "none";
    this._lockedSideLengths = null; // { AB, BC, CD, DA }
  }

  setPartLockMode(mode) {
    const valid = mode === "sides" || mode === "angles" ? mode : "none";
    this.partLockMode = valid;
    if (valid === "sides") {
      this._captureLockedSides();
    } else {
      this._lockedSideLengths = null;
    }
    return this.partLockMode;
  }

  _captureLockedSides() {
    const v = this.vertices;
    this._lockedSideLengths = {
      AB: this._dist(v.A, v.B),
      BC: this._dist(v.B, v.C),
      CD: this._dist(v.C, v.D),
      DA: this._dist(v.D, v.A)
    };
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
    this._applyStateTransition(newState, useFreshPreset);
    if (this.partLockMode === "sides") {
      this._captureLockedSides();
    }
  }

  _applyStateTransition(newState, useFreshPreset = false) {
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
    if (this.partLockMode === "sides") this._captureLockedSides();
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

    // Delegate to exact Part-Lock solvers when student locks Sides or Angles
    if (this.partLockMode === "sides") {
      return this._dragWithLockedSides(key, target, prev);
    }
    if (this.partLockMode === "angles") {
      return this._dragWithLockedAngles(key, target, prev);
    }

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

  // ==================== PART-LOCK SOLVERS (LOCK SIDES / LOCK ANGLES) ====================

  _circleIntersectionClosest(c1, r1, c2, r2, refPt) {
    const dx = c2.x - c1.x;
    const dy = c2.y - c1.y;
    const d = Math.hypot(dx, dy);
    if (d < 1e-4 || d > r1 + r2 - 0.5 || d < Math.abs(r1 - r2) + 0.5) return null;
    const a = (r1 * r1 - r2 * r2 + d * d) / (2 * d);
    const h2 = r1 * r1 - a * a;
    if (h2 < 0) return null;
    const h = Math.sqrt(h2);
    const xm = c1.x + (a * dx) / d;
    const ym = c1.y + (a * dy) / d;
    const rx = (-dy * h) / d;
    const ry = (dx * h) / d;
    const p1 = { x: xm + rx, y: ym + ry };
    const p2 = { x: xm - rx, y: ym - ry };
    return this._dist(p1, refPt) <= this._dist(p2, refPt) ? p1 : p2;
  }

  _rotateRigidAroundCenter(key, target, prev) {
    const cx = (prev.A.x + prev.B.x + prev.C.x + prev.D.x) / 4;
    const cy = (prev.A.y + prev.B.y + prev.C.y + prev.D.y) / 4;
    const oldAng = Math.atan2(prev[key].y - cy, prev[key].x - cx);
    const newAng = Math.atan2(target.y - cy, target.x - cx);
    const dAng = newAng - oldAng;
    const cos = Math.cos(dAng);
    const sin = Math.sin(dAng);
    const next = {};
    for (const k of ["A", "B", "C", "D"]) {
      const rx = prev[k].x - cx;
      const ry = prev[k].y - cy;
      next[k] = {
        x: cx + rx * cos - ry * sin,
        y: cy + rx * sin + ry * cos
      };
    }
    if (this._allInBounds(next) && this._isValidSimpleQuad(next)) {
      this.vertices = next;
      return true;
    }
    return false;
  }

  /**
   * LOCK SIDES MODE:
   * Freezes all 4 side lengths (|AB|, |BC|, |CD|, |DA|) so dragging only flexes angles
   * (or rotates rigid-truss shapes whose angles are uniquely fixed by their sides).
   */
  _dragWithLockedSides(key, target, prev) {
    if (!this._lockedSideLengths) this._captureLockedSides();
    const L = this._lockedSideLengths;
    const next = this._cloneVerts(prev);

    if (this.state === "FREE_QUAD") {
      // Exact 4-bar brass linkage solver: keep opposite edge anchored, move dragged corner on circle,
      // solve adjacent corner by circle-circle intersection.
      const ring = ["A", "B", "C", "D"];
      const edgeLens = [L.AB, L.BC, L.CD, L.DA]; // edge i connects ring[i] -> ring[(i+1)%4]
      const idx = ring.indexOf(key);
      const prevIdx = (idx + 3) % 4;
      const nextIdx = (idx + 1) % 4;
      const oppIdx = (idx + 2) % 4;

      const kPrev = ring[prevIdx];
      const kNext = ring[nextIdx];
      const kOpp = ring[oppIdx];

      const rPivot = edgeLens[prevIdx]; // |kPrev -> key|
      const rNext = edgeLens[idx];      // |key -> kNext|
      const rOpp = edgeLens[nextIdx];   // |kNext -> kOpp|

      const dir = this._sub(target, prev[kPrev]);
      const dLen = this._len(dir);
      if (dLen < 1) return false;

      const tryAngle = (ang) => {
        const candKey = {
          x: prev[kPrev].x + Math.cos(ang) * rPivot,
          y: prev[kPrev].y + Math.sin(ang) * rPivot
        };
        const solvedNext = this._circleIntersectionClosest(candKey, rNext, prev[kOpp], rOpp, prev[kNext]);
        if (!solvedNext) return null;
        const cand = this._cloneVerts(prev);
        cand[key] = candKey;
        cand[kNext] = solvedNext;
        if (this._allInBounds(cand) && this._isValidSimpleQuad(cand)) return cand;
        return null;
      };

      const targetAng = Math.atan2(dir.y, dir.x);
      const direct = tryAngle(targetAng);
      if (direct) {
        this.vertices = direct;
        return true;
      }

      // Smoothly clamp to the furthest valid linkage angle along the arc so dragging never feels sticky
      const startAng = Math.atan2(prev[key].y - prev[kPrev].y, prev[key].x - prev[kPrev].x);
      let diff = targetAng - startAng;
      while (diff <= -Math.PI) diff += Math.PI * 2;
      while (diff > Math.PI) diff -= Math.PI * 2;

      let lo = 0;
      let hi = 1;
      let best = null;
      for (let i = 0; i < 8; i++) {
        const mid = (lo + hi) * 0.5;
        const cand = tryAngle(startAng + diff * mid);
        if (cand) {
          best = cand;
          lo = mid;
        } else {
          hi = mid;
        }
      }
      if (best) {
        this.vertices = best;
        return true;
      }
      return false;
    }

    if (this.state === "PARALLELOGRAM" || this.state === "RHOMBUS") {
      const lenAB = L.AB;
      const lenAD = L.DA;
      if (key === "D") {
        const dir = this._sub(target, prev.A);
        const d = this._len(dir);
        if (d < 1) return false;
        next.D = this._add(prev.A, this._scale(dir, lenAD / d));
        next.C = this._sub(this._add(prev.B, next.D), prev.A);
      } else if (key === "C") {
        const dir = this._sub(target, prev.B);
        const d = this._len(dir);
        if (d < 1) return false;
        next.C = this._add(prev.B, this._scale(dir, lenAD / d));
        next.D = this._sub(this._add(prev.A, next.C), prev.B);
      } else if (key === "B") {
        const dir = this._sub(target, prev.A);
        const d = this._len(dir);
        if (d < 1) return false;
        next.B = this._add(prev.A, this._scale(dir, lenAB / d));
        next.C = this._sub(this._add(next.B, prev.D), prev.A);
      } else {
        const dir = this._sub(target, prev.B);
        const d = this._len(dir);
        if (d < 1) return false;
        next.A = this._add(prev.B, this._scale(dir, lenAB / d));
        next.D = this._sub(this._add(next.A, prev.C), prev.B);
      }
      if (this._allInBounds(next) && this._isValidSimpleQuad(next)) {
        this.vertices = next;
        return true;
      }
      return false;
    }

    if (this.state === "KITE") {
      const L1 = L.AB; // |AB| = |AD|
      const L2 = L.BC; // |CB| = |CD|
      const axisVec = this._sub(prev.C, prev.A);
      const axisLen = this._len(axisVec) || 1;
      const s = { x: axisVec.x / axisLen, y: axisVec.y / axisLen };
      const perp = { x: -s.y, y: s.x };

      if (key === "B" || key === "D") {
        const dir = this._sub(target, prev.A);
        const d = this._len(dir);
        if (d < 1) return false;
        const cand = this._add(prev.A, this._scale(dir, L1 / d));
        const along = this._dot(this._sub(cand, prev.A), s);
        const signedPerp = this._dot(this._sub(cand, prev.A), perp);
        const h = Math.abs(signedPerp);
        if (along < 14 || h < 26 || h >= L2 - 12) return false;
        const rem = Math.sqrt(L2 * L2 - h * h);
        const E = this._add(prev.A, this._scale(s, along));
        next.C = this._add(E, this._scale(s, rem));
        if (key === "B") {
          next.B = cand;
          next.D = this._sub(this._scale(E, 2), cand);
        } else {
          next.D = cand;
          next.B = this._sub(this._scale(E, 2), cand);
        }
      } else {
        // Dragging A or C along the symmetry axis flexes the kite angles while keeping L1, L2 exact
        const anchor = key === "C" ? prev.A : prev.C;
        const dirSign = key === "C" ? 1 : -1;
        let distAC = this._dot(this._sub(target, anchor), this._scale(s, dirSign));
        const minAC = Math.abs(L1 - L2) + 26;
        const maxAC = L1 + L2 - 22;
        if (minAC >= maxAC) return this._rotateRigidAroundCenter(key, target, prev);
        distAC = Math.max(minAC, Math.min(maxAC, distAC));

        const newA = key === "C" ? prev.A : this._sub(prev.C, this._scale(s, distAC));
        const newC = key === "C" ? this._add(prev.A, this._scale(s, distAC)) : prev.C;
        const along = (L1 * L1 + distAC * distAC - L2 * L2) / (2 * distAC);
        const h2 = L1 * L1 - along * along;
        if (h2 < 26 * 26) return false;
        const h = Math.sqrt(h2);
        const bSideSign = this._dot(this._sub(prev.B, prev.A), perp) >= 0 ? 1 : -1;
        const E = this._add(newA, this._scale(s, along));
        next.A = newA;
        next.C = newC;
        next.B = this._add(E, this._scale(perp, bSideSign * h));
        next.D = this._sub(E, this._scale(perp, bSideSign * h));
      }

      if (this._allInBounds(next) && this._isValidSimpleQuad(next)) {
        this.vertices = next;
        return true;
      }
      return false;
    }

    // RECTANGLE, SQUARE, TRAPEZOID, ISO_TRAPEZOID: all 4 sides locked uniquely determines angles -> rotate smoothly
    return this._rotateRigidAroundCenter(key, target, prev);
  }

  /**
   * LOCK ANGLES MODE:
   * Freezes all 4 interior angles (∠A, ∠B, ∠C, ∠D) so dragging ONLY scales/adjusts side lengths.
   */
  _dragWithLockedAngles(key, target, prev) {
    const next = this._cloneVerts(prev);

    if (this.state === "PARALLELOGRAM" || this.state === "RECTANGLE") {
      const vAB = this._sub(prev.B, prev.A);
      const vAD = this._sub(prev.D, prev.A);
      const lenAB = this._len(vAB) || 1;
      const lenAD = this._len(vAD) || 1;
      const u = { x: vAB.x / lenAB, y: vAB.y / lenAB };
      const v = { x: vAD.x / lenAD, y: vAD.y / lenAD };
      const det = u.x * v.y - u.y * v.x;
      if (Math.abs(det) < 1e-4) return false;

      const nBase = { x: u.y, y: -u.x };
      const syncRectHeight = () => {
        if (this.state === "RECTANGLE") {
          this._rectHeight = this._dot(this._sub(next.D, next.A), nBase);
        }
      };

      if (key === "B") {
        let s = this._dot(this._sub(target, prev.A), u);
        s = Math.max(60, Math.min(340, s));
        next.B = this._add(prev.A, this._scale(u, s));
        next.C = this._add(next.B, vAD);
      } else if (key === "D") {
        let t = this._dot(this._sub(target, prev.A), v);
        t = Math.max(60, Math.min(300, t));
        next.D = this._add(prev.A, this._scale(v, t));
        next.C = this._add(prev.B, this._scale(v, t));
        syncRectHeight();
      } else if (key === "C") {
        const rel = this._sub(target, prev.A);
        let s = (rel.x * v.y - rel.y * v.x) / det;
        let t = (u.x * rel.y - u.y * rel.x) / det;
        s = Math.max(60, Math.min(340, s));
        t = Math.max(60, Math.min(300, t));
        next.B = this._add(prev.A, this._scale(u, s));
        next.D = this._add(prev.A, this._scale(v, t));
        next.C = this._add(next.B, this._scale(v, t));
        syncRectHeight();
      } else {
        // Dragging A anchored at C
        const rel = this._sub(prev.C, target);
        let s = (rel.x * v.y - rel.y * v.x) / det;
        let t = (u.x * rel.y - u.y * rel.x) / det;
        s = Math.max(60, Math.min(340, s));
        t = Math.max(60, Math.min(300, t));
        next.A = this._sub(this._sub(prev.C, this._scale(u, s)), this._scale(v, t));
        next.B = this._sub(prev.C, this._scale(v, t));
        next.D = this._sub(prev.C, this._scale(u, s));
        syncRectHeight();
      }

      if (this._allInBounds(next) && this._isValidSimpleQuad(next)) {
        this.vertices = next;
        return true;
      }
      return false;
    }

    if ((this.state === "TRAPEZOID" || this.state === "ISO_TRAPEZOID") && (key === "D" || key === "C")) {
      // Slide parallel top beam DC along the exact fixed leg rays uAD and uBC -> all 4 angles stay 100% locked!
      const vAB = this._sub(prev.B, prev.A);
      const lenAB = this._len(vAB) || 1;
      const u = { x: vAB.x / lenAB, y: vAB.y / lenAB };
      const n = { x: u.y, y: -u.x };
      const vAD = this._sub(prev.D, prev.A);
      const vBC = this._sub(prev.C, prev.B);
      const uAD = this._scale(vAD, 1 / (this._len(vAD) || 1));
      const uBC = this._scale(vBC, 1 / (this._len(vBC) || 1));
      const dotAD = this._dot(uAD, n);
      const dotBC = this._dot(uBC, n);
      if (Math.abs(dotAD) < 0.12 || Math.abs(dotBC) < 0.12) return false;

      let h = this._dot(this._sub(target, prev.A), n);
      const sign = this._dot(vAD, n) >= 0 ? 1 : -1;
      if (Math.sign(h) !== sign || Math.abs(h) < 48) h = sign * 48;

      const tAD = h / dotAD;
      const tBC = h / dotBC;
      next.D = this._add(prev.A, this._scale(uAD, tAD));
      next.C = this._add(prev.B, this._scale(uBC, tBC));
      const topLen = this._dist(next.D, next.C);
      if (topLen < 44 || Math.abs(topLen - lenAB) < 22) return false;

      if (this._allInBounds(next) && this._isValidSimpleQuad(next)) {
        if (this.state === "TRAPEZOID") this._trapTopLen = topLen;
        if (this.state === "ISO_TRAPEZOID") {
          this._isoHeight = h;
          this._isoInset = this._dot(this._sub(next.D, prev.A), u);
        }
        this.vertices = next;
        return true;
      }
      return false;
    }

    // Exact Similarity Scaling (Homothety) anchored at opposite corner:
    // Preserves ALL 4 interior angles to 0.000° AND all shape constraints (FREE_QUAD, RHOMBUS, SQUARE, KITE, TRAPEZOID A/B)!
    const oppMap = { A: "C", B: "D", C: "A", D: "B" };
    const pivot = prev[oppMap[key]];
    const oldVec = this._sub(prev[key], pivot);
    const oldDist = this._len(oldVec);
    if (oldDist < 1) return false;
    const axisDir = { x: oldVec.x / oldDist, y: oldVec.y / oldDist };
    const newProj = this._dot(this._sub(target, pivot), axisDir);
    const scale = Math.max(0.42, Math.min(2.2, newProj / oldDist));

    for (const k of ["A", "B", "C", "D"]) {
      next[k] = this._add(pivot, this._scale(this._sub(prev[k], pivot), scale));
    }

    // Enforce minimum side length readability
    if (this._dist(next.A, next.B) < 55 || this._dist(next.A, next.D) < 55) return false;
    if (this._allInBounds(next) && this._isValidSimpleQuad(next)) {
      if (this.state === "TRAPEZOID") this._trapTopLen = this._dist(next.D, next.C);
      if (this.state === "ISO_TRAPEZOID") {
        const vAB = this._sub(next.B, next.A);
        const u = this._scale(vAB, 1 / (this._len(vAB) || 1));
        const n = { x: u.y, y: -u.x };
        this._isoHeight = this._dot(this._sub(next.D, next.A), n);
        this._isoInset = this._dot(this._sub(next.D, next.A), u);
      }
      this.vertices = next;
      return true;
    }
    return false;
  }
};
