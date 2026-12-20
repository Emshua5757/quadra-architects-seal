/**
 * THE ARCHITECT'S SEAL: QUADRA
 * Portal Controller: Student Registration Terminal (#2) & Teacher/Admin Console (#3)
 */

window.Quadra = window.Quadra || {};

window.Quadra.PortalController = class PortalController {
  constructor({ store, audio, onStudentReady, onBackToTitle, onOpenAdminScreen, onOpenChapters }) {
    this.store = store;
    this.audio = audio;
    this.onStudentReady = onStudentReady;
    this.onBackToTitle = onBackToTitle;
    this.onOpenAdminScreen = onOpenAdminScreen;
    this.onOpenChapters = onOpenChapters;

    this.currentRegStep = 1;
    this.activeAdminTab = "classes";
    this.selectedClassId = null;
    this._pendingDeleteClassId = null;
    this._toastTimer = null;

    this._bindRegistrationEvents();
    this._bindAdminLoginEvents();
    this._bindAdminPortalEvents();
    this._bindCompositeInteractivity();
  }

  /**
   * Shared Layer-3 Interactivity Engine for all .ui-composite steampunk plaques
   * inside Registration, Admin Portal, and Admin Login Modal:
   * - Smooth magnetic scale-up & cursor-tracking radial aura as cursor approaches
   * - Brass gear acceleration on proximity/hover
   * - Elastic scale-up burst & golden shockwave ring on click
   */
  _bindCompositeInteractivity() {
    const containers = [
      document.getElementById("screen-registration"),
      document.getElementById("screen-admin"),
      document.getElementById("modal-admin-login")
    ].filter(Boolean);

    const triggerPop = (el) => {
      if (!el) return;
      el.classList.remove("is-clicked");
      void el.offsetWidth;
      el.classList.add("is-clicked");
      setTimeout(() => el.classList.remove("is-clicked"), 460);
    };

    containers.forEach((root) => {
      const widgets = Array.from(root.querySelectorAll(".ui-composite"));
      widgets.forEach((w) => {
        w.addEventListener("mouseenter", () => this.audio.playSnap());
        w.addEventListener("click", () => triggerPop(w));
      });

      root.addEventListener("pointermove", (e) => {
        if (root.classList.contains("hidden")) return;
        if (root.classList.contains("screen") && !root.classList.contains("active")) return;
        const px = e.clientX;
        const py = e.clientY;
        for (const el of widgets) {
          if (el.offsetParent === null) continue;
          const rect = el.getBoundingClientRect();
          const radius = Number(el.dataset.proxRadius) || 180;
          const nearestX = Math.max(rect.left, Math.min(px, rect.right));
          const nearestY = Math.max(rect.top, Math.min(py, rect.bottom));
          const dist = Math.hypot(px - nearestX, py - nearestY);
          const prox = Math.max(0, 1 - dist / radius);

          el.style.setProperty("--prox", prox.toFixed(3));
          const mx = rect.width > 0 ? ((px - rect.left) / rect.width) * 100 : 50;
          const my = rect.height > 0 ? ((py - rect.top) / rect.height) * 100 : 50;
          el.style.setProperty("--mx", `${Math.max(-20, Math.min(120, mx)).toFixed(1)}%`);
          el.style.setProperty("--my", `${Math.max(-20, Math.min(120, my)).toFixed(1)}%`);
          el.classList.toggle("is-near", prox > 0.12);
        }
      });

      root.addEventListener("pointerleave", () => {
        for (const el of widgets) {
          el.style.setProperty("--prox", "0");
          el.classList.remove("is-near");
        }
      });
    });
  }

  // ==================== REGISTRATION SCREEN (#2) ====================

  openRegistration() {
    this._setRegStep(1);
    this._hideRegError();
    this._syncDemoButtonsVisibility();

    // Update sample code helper chip to reflect an actual open class in the registry
    const openCls = this.store.getClasses().find((c) => c.isOpen);
    const sampleBtn = document.getElementById("btn-fill-sample-code");
    const sampleLbl = document.getElementById("reg-sample-code-label");
    if (sampleBtn && sampleLbl) {
      if (openCls) {
        sampleBtn.classList.remove("hidden");
        sampleLbl.textContent = openCls.code;
        sampleBtn.dataset.code = openCls.code;
      } else {
        sampleBtn.classList.add("hidden");
      }
    }

    this._updateClassCodePreview();
    setTimeout(() => {
      const idInput = document.getElementById("reg-student-id");
      if (idInput) idInput.focus();
    }, 120);
  }

  _syncDemoButtonsVisibility() {
    const allowed = this.store.getAdminConfig().allowDemoBypass !== false;
    ["btn-demo-student", "btn-demo-student-inline"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.classList.toggle("hidden", !allowed);
    });
  }

  _bindRegistrationEvents() {
    // Demo Student bypass buttons
    ["btn-demo-student", "btn-demo-student-inline"].forEach((id) => {
      const btn = document.getElementById(id);
      if (!btn) return;
      btn.addEventListener("mouseenter", () => this.audio.playSnap());
      btn.addEventListener("click", () => {
        this.audio.playInvariantLock();
        const session = this.store.startDemoSession();
        if (typeof this.onStudentReady === "function") {
          this.onStudentReady(session);
        }
      });
    });

    // Back to Title
    const backBtn = document.getElementById("btn-reg-back-title");
    if (backBtn) {
      backBtn.addEventListener("click", () => {
        this.audio.playClick(440);
        if (typeof this.onBackToTitle === "function") this.onBackToTitle();
      });
    }

    // Stepper tabs
    [1, 2, 3].forEach((stepNum) => {
      const tab = document.getElementById(`reg-tab-${stepNum}`);
      if (!tab) return;
      tab.addEventListener("click", () => {
        if (stepNum === this.currentRegStep) return;
        if (stepNum < this.currentRegStep) {
          this.audio.playClick(480);
          this._setRegStep(stepNum);
          return;
        }
        // Validate intermediate steps before jumping forward
        if (stepNum >= 2 && !this._validateRegStep1()) return;
        if (stepNum >= 3 && !this._validateRegStep2()) return;
        this.audio.playClick(580);
        this._setRegStep(stepNum);
      });
    });

    // Step Next / Back buttons
    document.getElementById("btn-reg-next-1").addEventListener("click", () => {
      if (!this._validateRegStep1()) return;
      this.audio.playClick(620);
      this._setRegStep(2);
    });

    document.getElementById("btn-reg-prev-2").addEventListener("click", () => {
      this.audio.playClick(460);
      this._setRegStep(1);
    });

    document.getElementById("btn-reg-next-2").addEventListener("click", () => {
      if (!this._validateRegStep2()) return;
      this.audio.playClick(640);
      this._setRegStep(3);
    });

    document.getElementById("btn-reg-prev-3").addEventListener("click", () => {
      this.audio.playClick(460);
      this._setRegStep(2);
    });

    // Live Class Code lookup & uppercase formatting
    const codeInput = document.getElementById("reg-class-code");
    if (codeInput) {
      codeInput.addEventListener("input", () => {
        const pos = codeInput.selectionStart;
        codeInput.value = codeInput.value.toUpperCase();
        if (typeof pos === "number") codeInput.setSelectionRange(pos, pos);
        this._hideRegError();
        this._updateClassCodePreview();
      });
    }

    // Sample code quick-fill chip
    const sampleBtn = document.getElementById("btn-fill-sample-code");
    if (sampleBtn) {
      sampleBtn.addEventListener("click", () => {
        const code = sampleBtn.dataset.code || "QDR-G9A";
        this.audio.playSnap();
        if (codeInput) {
          codeInput.value = code;
          this._updateClassCodePreview();
          codeInput.focus();
        }
      });
    }

    // Final form submission
    const form = document.getElementById("student-reg-form");
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (this.currentRegStep === 1) {
        if (this._validateRegStep1()) {
          this.audio.playClick(620);
          this._setRegStep(2);
        }
        return;
      }
      if (this.currentRegStep === 2) {
        if (this._validateRegStep2()) {
          this.audio.playClick(640);
          this._setRegStep(3);
        }
        return;
      }

      // Step 3: Complete registration
      const payload = this._collectRegFormValues();
      const res = this.store.registerStudent(payload);
      if (!res.ok) {
        this.audio.playError();
        this._showRegError(res.error);
        return;
      }

      this._hideRegError();
      this.audio.playSuccess();
      if (typeof this.onStudentReady === "function") {
        this.onStudentReady(this.store.getActiveSession());
      }
    });
  }

  _collectRegFormValues() {
    return {
      studentId: (document.getElementById("reg-student-id").value || "").trim(),
      fullName: (document.getElementById("reg-full-name").value || "").trim(),
      section: (document.getElementById("reg-section").value || "").trim(),
      email: (document.getElementById("reg-email").value || "").trim(),
      edpCode: (document.getElementById("reg-edp-code").value || "").trim(),
      schedule: (document.getElementById("reg-schedule").value || "").trim(),
      subject: (document.getElementById("reg-subject").value || "").trim(),
      instructor: (document.getElementById("reg-instructor").value || "").trim(),
      classCode: (document.getElementById("reg-class-code").value || "").trim()
    };
  }

  _validateRegStep1() {
    const v = this._collectRegFormValues();
    if (!v.studentId) {
      this.audio.playError();
      this._showRegError("Please enter your Student ID to continue.");
      document.getElementById("reg-student-id").focus();
      return false;
    }
    if (!v.section) {
      this.audio.playError();
      this._showRegError("Please enter your Grade Level & Section.");
      document.getElementById("reg-section").focus();
      return false;
    }
    if (!v.fullName) {
      this.audio.playError();
      this._showRegError("Please enter your Full Name.");
      document.getElementById("reg-full-name").focus();
      return false;
    }
    this._hideRegError();
    return true;
  }

  _validateRegStep2() {
    const v = this._collectRegFormValues();
    if (!v.edpCode) {
      this.audio.playError();
      this._showRegError("Please enter your class EDP Code.");
      document.getElementById("reg-edp-code").focus();
      return false;
    }
    if (!v.schedule) {
      this.audio.playError();
      this._showRegError("Please enter your Class Schedule (e.g., MWF 8:00 AM - 9:00 AM).");
      document.getElementById("reg-schedule").focus();
      return false;
    }
    this._hideRegError();
    return true;
  }

  _setRegStep(stepNum) {
    this.currentRegStep = stepNum;
    [1, 2, 3].forEach((n) => {
      const panel = document.getElementById(`reg-step-${n}`);
      const tab = document.getElementById(`reg-tab-${n}`);
      if (panel) panel.classList.toggle("active", n === stepNum);
      if (tab) {
        tab.classList.toggle("active", n === stepNum);
        tab.classList.toggle("done", n < stepNum);
      }
    });

    if (stepNum === 2) {
      setTimeout(() => document.getElementById("reg-edp-code").focus(), 60);
    } else if (stepNum === 3) {
      this._renderRegSummaryStrip();
      this._updateClassCodePreview();
      setTimeout(() => document.getElementById("reg-class-code").focus(), 60);
    }
  }

  _renderRegSummaryStrip() {
    const strip = document.getElementById("reg-summary-strip");
    if (!strip) return;
    const v = this._collectRegFormValues();
    strip.innerHTML = `
      <div class="sum-chip"><span>ID</span><strong>${this._esc(v.studentId || "—")}</strong></div>
      <div class="sum-chip"><span>APPRENTICE</span><strong>${this._esc(v.fullName || "—")}</strong></div>
      <div class="sum-chip"><span>SECTION</span><strong>${this._esc(v.section || "—")}</strong></div>
      <div class="sum-chip"><span>EDP</span><strong>${this._esc(v.edpCode || "—")}</strong></div>
      <div class="sum-chip"><span>SCHEDULE</span><strong>${this._esc(v.schedule || "—")}</strong></div>
    `;
  }

  _updateClassCodePreview() {
    const card = document.getElementById("reg-class-preview");
    const titleEl = document.getElementById("reg-verify-title");
    const metaEl = document.getElementById("reg-verify-meta");
    const code = (document.getElementById("reg-class-code").value || "").trim();
    if (!card || !titleEl || !metaEl) return;

    if (!code) {
      card.className = "class-verify-card neutral";
      titleEl.textContent = "AWAITING CLASS CODE";
      metaEl.textContent = "Type your instructor’s unique code above to verify class enrollment.";
      return;
    }

    const cls = this.store.findClassByCode(code);
    if (!cls) {
      card.className = "class-verify-card invalid";
      titleEl.textContent = `CLASS CODE "${this.store.normalizeCode(code)}" NOT FOUND`;
      metaEl.textContent = "Check spelling with your teacher or ask them to generate an active code in the Admin Portal.";
      return;
    }

    if (!cls.isOpen) {
      card.className = "class-verify-card closed";
      titleEl.textContent = `ENROLLMENT CLOSED // ${cls.className}`;
      metaEl.textContent = `Instructor ${cls.teacherName} has temporarily locked enrollment for ${cls.code}.`;
      return;
    }

    const enrolledCount = this.store.getStudentsByClassId(cls.id).length;
    card.className = "class-verify-card valid";
    titleEl.textContent = `VERIFIED CLASS MATCH // ${cls.className} (${cls.code})`;
    metaEl.textContent = `EDP: ${cls.edpCode} · ${cls.schedule} · Instructor: ${cls.teacherName} · ${enrolledCount} enrolled`;
  }

  _showRegError(msg) {
    const box = document.getElementById("reg-error-box");
    if (!box) return;
    box.textContent = msg;
    box.classList.remove("hidden");
  }

  _hideRegError() {
    const box = document.getElementById("reg-error-box");
    if (box) box.classList.add("hidden");
  }

  // ==================== ADMIN LOGIN MODAL (#3) ====================

  openAdminLoginModal() {
    const modal = document.getElementById("modal-admin-login");
    const input = document.getElementById("admin-login-passcode");
    const err = document.getElementById("admin-login-error");
    const hint = document.getElementById("admin-default-hint");
    if (hint) {
      const cfg = this.store.getAdminConfig();
      hint.textContent = cfg.passcode === "QUADRA2026" ? "QUADRA2026" : "(Custom passcode active)";
    }
    if (err) err.classList.add("hidden");
    if (input) input.value = "";
    modal.classList.remove("hidden");
    setTimeout(() => {
      if (input) input.focus();
    }, 60);
  }

  closeAdminLoginModal() {
    document.getElementById("modal-admin-login").classList.add("hidden");
  }

  _bindAdminLoginEvents() {
    const modal = document.getElementById("modal-admin-login");
    document.getElementById("btn-close-admin-login").addEventListener("click", () => this.closeAdminLoginModal());
    document.getElementById("btn-cancel-admin-login").addEventListener("click", () => this.closeAdminLoginModal());
    modal.addEventListener("click", (e) => {
      if (e.target.id === "modal-admin-login") this.closeAdminLoginModal();
    });

    document.getElementById("admin-login-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const input = document.getElementById("admin-login-passcode");
      const err = document.getElementById("admin-login-error");
      const val = (input.value || "").trim();

      if (!this.store.verifyPasscode(val)) {
        this.audio.playError();
        err.textContent = "Incorrect Teacher / Admin passcode. Please try again.";
        err.classList.remove("hidden");
        input.select();
        return;
      }

      err.classList.add("hidden");
      this.closeAdminLoginModal();
      this.audio.playSuccess();
      if (typeof this.onOpenAdminScreen === "function") {
        this.onOpenAdminScreen();
      }
    });
  }

  // ==================== TEACHER / ADMIN PORTAL SCREEN (#3) ====================

  openAdminPortal() {
    const cfg = this.store.getAdminConfig();
    document.getElementById("admin-teacher-pill").textContent = `INSTRUCTOR: ${cfg.teacherName.toUpperCase()}`;
    document.getElementById("adm-teacher-name").value = cfg.teacherName;
    document.getElementById("adm-sec-teacher").value = cfg.teacherName;
    document.getElementById("adm-sec-passcode").value = cfg.passcode;
    document.getElementById("adm-class-code").value = this.store.generateUniqueCode("QDR");

    const demoBtn = document.getElementById("btn-admin-toggle-demo");
    const demoLbl = document.getElementById("admin-demo-toggle-label");
    demoBtn.classList.toggle("on", cfg.allowDemoBypass !== false);
    demoLbl.textContent = cfg.allowDemoBypass !== false ? "ON" : "OFF";

    const classes = this.store.getClasses();
    if (!this.selectedClassId || !this.store.findClassById(this.selectedClassId)) {
      this.selectedClassId = classes.length > 0 ? classes[0].id : null;
    }

    this.setAdminTab("classes");
    this.renderAdminDashboard();
  }

  setAdminTab(tabKey) {
    this.activeAdminTab = tabKey;
    const views = {
      classes: "admin-view-classes",
      create: "admin-view-create",
      roster: "admin-view-roster",
      settings: "admin-view-settings"
    };

    Object.entries(views).forEach(([key, viewId]) => {
      const el = document.getElementById(viewId);
      if (el) el.classList.toggle("active", key === tabKey);
    });

    document.querySelectorAll(".admin-nav-plaque").forEach((btn) => {
      const isAct = btn.dataset.adminTab === tabKey;
      btn.classList.toggle("active", isAct);
      const frameImg = btn.querySelector(".nav-frame-img");
      if (frameImg) {
        frameImg.src = isAct
          ? "assets/ui/frames/guild-btn-cyan.svg"
          : "assets/ui/frames/guild-btn-slate.svg";
      }
    });

    if (tabKey === "create") {
      setTimeout(() => {
        const nameEl = document.getElementById("adm-class-name");
        if (nameEl) nameEl.focus();
      }, 60);
    } else if (tabKey === "roster") {
      this._renderRosterTable();
    }
  }

  _bindAdminPortalEvents() {
    // 4-Feature Command Deck Tabs
    document.querySelectorAll(".admin-nav-plaque").forEach((btn) => {
      btn.addEventListener("click", () => {
        const targetTab = btn.dataset.adminTab;
        if (!targetTab) return;
        this.audio.playClick(580);
        this.setAdminTab(targetTab);
      });
    });

    document.getElementById("btn-admin-exit").addEventListener("click", () => {
      this.audio.playClick(460);
      if (typeof this.onBackToTitle === "function") this.onBackToTitle();
    });

    document.getElementById("btn-admin-chapters").addEventListener("click", () => {
      this.audio.playClick(580);
      if (typeof this.onOpenChapters === "function") this.onOpenChapters();
    });

    // Generate unique class code button
    document.getElementById("btn-adm-regen-code").addEventListener("click", () => {
      this.audio.playSnap();
      document.getElementById("adm-class-code").value = this.store.generateUniqueCode("QDR");
    });

    // Auto-uppercase class code input
    const admCodeInput = document.getElementById("adm-class-code");
    admCodeInput.addEventListener("input", () => {
      admCodeInput.value = this.store.normalizeCode(admCodeInput.value);
    });

    // Create Class Form
    document.getElementById("admin-create-class-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const fb = document.getElementById("admin-create-feedback");
      const res = this.store.createClass({
        className: document.getElementById("adm-class-name").value,
        edpCode: document.getElementById("adm-edp-code").value,
        schedule: document.getElementById("adm-schedule").value,
        subject: document.getElementById("adm-subject").value,
        teacherName: document.getElementById("adm-teacher-name").value,
        code: document.getElementById("adm-class-code").value
      });

      if (!res.ok) {
        this.audio.playError();
        fb.className = "portal-feedback error";
        fb.textContent = res.error;
        return;
      }

      this.audio.playSuccess();
      fb.className = "portal-feedback success";
      fb.textContent = `Class "${res.classRecord.className}" created! Share code: ${res.classRecord.code}`;

      // Reset form & prepare next unique code
      document.getElementById("adm-class-name").value = "";
      document.getElementById("adm-edp-code").value = "";
      document.getElementById("adm-schedule").value = "";
      document.getElementById("adm-class-code").value = this.store.generateUniqueCode("QDR");

      this.selectedClassId = res.classRecord.id;
      this.renderAdminDashboard();
      this._showToast(`Created Class Code: ${res.classRecord.code}`);
      setTimeout(() => this.setAdminTab("classes"), 650);
    });

    // Roster Class Selector Dropdown
    const rosterSelect = document.getElementById("admin-roster-class-select");
    if (rosterSelect) {
      rosterSelect.addEventListener("change", () => {
        this.selectedClassId = rosterSelect.value || null;
        this.audio.playSnap();
        this._renderClassesGrid(this.store.getClasses());
        this._renderRosterTable();
      });
    }

    // Toggle Demo Student bypass privilege
    document.getElementById("btn-admin-toggle-demo").addEventListener("click", () => {
      const curr = this.store.getAdminConfig().allowDemoBypass !== false;
      const updated = this.store.updateAdminConfig({ allowDemoBypass: !curr });
      this.audio.playSwitch(updated.allowDemoBypass);
      const btn = document.getElementById("btn-admin-toggle-demo");
      btn.classList.toggle("on", updated.allowDemoBypass);
      document.getElementById("admin-demo-toggle-label").textContent = updated.allowDemoBypass ? "ON" : "OFF";
      this._showToast(
        updated.allowDemoBypass
          ? "Demo Student bypass enabled on Registration Screen."
          : "Demo Student bypass disabled — Class Code strictly required."
      );
    });

    // Save Teacher Credentials / Passcode
    document.getElementById("admin-security-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const fb = document.getElementById("admin-sec-feedback");
      const teacherName = document.getElementById("adm-sec-teacher").value.trim();
      const passcode = document.getElementById("adm-sec-passcode").value.trim();
      if (passcode.length < 4) {
        this.audio.playError();
        fb.className = "portal-feedback error";
        fb.textContent = "Passcode must be at least 4 characters.";
        return;
      }
      const cfg = this.store.updateAdminConfig({ teacherName, passcode });
      this.audio.playSuccess();
      document.getElementById("admin-teacher-pill").textContent = `INSTRUCTOR: ${cfg.teacherName.toUpperCase()}`;
      document.getElementById("adm-teacher-name").value = cfg.teacherName;
      fb.className = "portal-feedback success";
      fb.textContent = "Teacher credentials & passcode updated.";
      this._showToast("Portal credentials saved.");
    });

    // Roster live search filter
    document.getElementById("admin-roster-search").addEventListener("input", () => {
      this._renderRosterTable();
    });

    // Export CSV
    document.getElementById("btn-admin-export-csv").addEventListener("click", () => {
      if (!this.selectedClassId) {
        this.audio.playError();
        return;
      }
      const out = this.store.exportClassCSV(this.selectedClassId);
      if (!out) return;
      this.audio.playSuccess();
      const blob = new Blob([out.csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = out.filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      this._showToast(`Exported ${out.filename}`);
    });
  }

  renderAdminDashboard() {
    const classes = this.store.getClasses();
    const allStudents = this.store.getAllStudents();
    const openCount = classes.filter((c) => c.isOpen).length;
    const certCount = allStudents.filter((s) => s.status === "Certified").length;

    document.getElementById("kpi-total-classes").textContent = String(classes.length);
    document.getElementById("kpi-open-classes").textContent = String(openCount);
    document.getElementById("kpi-total-students").textContent = String(allStudents.length);
    document.getElementById("kpi-certified").textContent = String(certCount);

    this._renderClassesGrid(classes);
    this._syncRosterClassSelect(classes);
    this._renderRosterTable();
  }

  _syncRosterClassSelect(classes) {
    const sel = document.getElementById("admin-roster-class-select");
    if (!sel) return;
    sel.innerHTML = "";
    if (classes.length === 0) {
      const opt = document.createElement("option");
      opt.value = "";
      opt.textContent = "No classes available";
      sel.appendChild(opt);
      return;
    }
    classes.forEach((cls) => {
      const opt = document.createElement("option");
      opt.value = cls.id;
      opt.textContent = `${cls.code} - ${cls.className}`;
      if (cls.id === this.selectedClassId) opt.selected = true;
      sel.appendChild(opt);
    });
  }

  _renderClassesGrid(classes) {
    const container = document.getElementById("admin-classes-list");
    container.innerHTML = "";

    if (classes.length === 0) {
      container.innerHTML = `<div class="roster-empty">No classes created yet. Open the Class Generator tab above to create your first class and unique Class Code.</div>`;
      return;
    }

    classes.forEach((cls) => {
      const count = this.store.getStudentsByClassId(cls.id).length;
      const isSelected = cls.id === this.selectedClassId;
      const isConfirmDel = this._pendingDeleteClassId === cls.id;

      const card = document.createElement("div");
      card.className = `admin-class-card${isSelected ? " selected" : ""}${cls.isOpen ? "" : " is-closed"}`;
      card.innerHTML = `
        <div class="acc-top">
          <div class="acc-code-group">
            <span class="acc-code-badge">${this._esc(cls.code)}</span>
            <button type="button" class="acc-copy-btn" data-copy="${this._esc(cls.code)}" title="Copy Class Code">COPY</button>
          </div>
          <span class="acc-status-pill ${cls.isOpen ? "open" : "closed"}">${cls.isOpen ? "OPEN" : "CLOSED"}</span>
        </div>
        <div class="acc-title">${this._esc(cls.className)}</div>
        <div class="acc-meta">
          <span>EDP: <strong>${this._esc(cls.edpCode)}</strong></span>
          <span>&middot;</span>
          <span>${this._esc(cls.schedule)}</span>
        </div>
        <div class="acc-sub">${this._esc(cls.subject)} &middot; ${this._esc(cls.teacherName)}</div>
        <div class="acc-footer">
          <span class="acc-count"><strong>${count}</strong> ${count === 1 ? "Student" : "Students"}</span>
          <div class="acc-actions">
            <button type="button" class="acc-mini-btn primary" data-roster="${cls.id}">ROSTER</button>
            <button type="button" class="acc-mini-btn" data-toggle="${cls.id}">${cls.isOpen ? "LOCK" : "REOPEN"}</button>
            <button type="button" class="acc-mini-btn danger" data-delete="${cls.id}">${isConfirmDel ? "CONFIRM?" : "DELETE"}</button>
          </div>
        </div>
      `;

      // Select card or open its roster
      card.addEventListener("click", (e) => {
        if (e.target.closest("button")) return;
        this.audio.playSnap();
        this.selectedClassId = cls.id;
        this._pendingDeleteClassId = null;
        this.renderAdminDashboard();
      });

      card.querySelector("[data-roster]").addEventListener("click", (e) => {
        e.stopPropagation();
        this.audio.playClick(600);
        this.selectedClassId = cls.id;
        this._pendingDeleteClassId = null;
        this.renderAdminDashboard();
        this.setAdminTab("roster");
      });

      // Copy code
      card.querySelector("[data-copy]").addEventListener("click", (e) => {
        e.stopPropagation();
        this._copyToClipboard(cls.code);
        this.audio.playInvariantLock();
        this._showToast(`Copied Class Code: ${cls.code}`);
      });

      // Lock / Reopen class
      card.querySelector("[data-toggle]").addEventListener("click", (e) => {
        e.stopPropagation();
        const updated = this.store.toggleClassOpen(cls.id);
        this.audio.playSwitch(updated && updated.isOpen);
        this._pendingDeleteClassId = null;
        this.renderAdminDashboard();
        if (updated) {
          this._showToast(`${updated.code} enrollment ${updated.isOpen ? "reopened" : "locked"}.`);
        }
      });

      // Two-click delete guard
      card.querySelector("[data-delete]").addEventListener("click", (e) => {
        e.stopPropagation();
        if (this._pendingDeleteClassId !== cls.id) {
          this.audio.playClick(380);
          this._pendingDeleteClassId = cls.id;
          this.renderAdminDashboard();
          return;
        }
        this.store.deleteClass(cls.id);
        this.audio.playError();
        this._pendingDeleteClassId = null;
        const remaining = this.store.getClasses();
        this.selectedClassId = remaining.length > 0 ? remaining[0].id : null;
        this.renderAdminDashboard();
        this._showToast(`Deleted class ${cls.code}.`);
      });

      container.appendChild(card);
    });
  }

  _renderRosterTable() {
    const titleEl = document.getElementById("admin-roster-title");
    const tbody = document.getElementById("admin-roster-tbody");
    const emptyEl = document.getElementById("admin-roster-empty");
    const searchVal = (document.getElementById("admin-roster-search").value || "").trim().toLowerCase();

    tbody.innerHTML = "";
    const cls = this.selectedClassId ? this.store.findClassById(this.selectedClassId) : null;
    if (!cls) {
      titleEl.textContent = "STUDENT ROSTER";
      emptyEl.textContent = "Select or create a class above to view registered students.";
      emptyEl.classList.remove("hidden");
      return;
    }

    titleEl.textContent = `STUDENT ROSTER // ${cls.className.toUpperCase()} (${cls.code})`;
    let students = this.store.getStudentsByClassId(cls.id);
    if (searchVal) {
      students = students.filter(
        (s) =>
          s.fullName.toLowerCase().includes(searchVal) ||
          s.studentId.toLowerCase().includes(searchVal) ||
          s.section.toLowerCase().includes(searchVal) ||
          s.edpCode.toLowerCase().includes(searchVal)
      );
    }

    if (students.length === 0) {
      emptyEl.textContent = searchVal
        ? "No students match your search filter."
        : `No students have registered with code "${cls.code}" yet. Share this code so students can enroll after the Intro Cutscene!`;
      emptyEl.classList.remove("hidden");
      return;
    }

    emptyEl.classList.add("hidden");
    students.forEach((s) => {
      const stagesDone = (s.completedStages || []).length;
      const masteryText = s.overallMastery != null ? `${s.overallMastery}%` : "—";
      const statusClass =
        s.status === "Certified" ? "certified" : s.status === "Active" ? "active" : "enrolled";

      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td class="mono-cell">${this._esc(s.studentId)}</td>
        <td><strong>${this._esc(s.fullName)}</strong></td>
        <td>${this._esc(s.section)}</td>
        <td class="mono-cell">${this._esc(s.edpCode)}</td>
        <td>${this._esc(s.schedule)}</td>
        <td class="mono-cell">${stagesDone} / 7</td>
        <td class="mono-cell mastery-cell">${masteryText}</td>
        <td><span class="roster-status ${statusClass}">${this._esc(s.status || "In Progress")}</span></td>
        <td><button type="button" class="roster-del-btn" title="Remove student">✕</button></td>
      `;

      tr.querySelector(".roster-del-btn").addEventListener("click", () => {
        this.store.removeStudent(s.id);
        this.audio.playClick(340);
        this.renderAdminDashboard();
        this._showToast(`Removed ${s.fullName} from ${cls.code}.`);
      });

      tbody.appendChild(tr);
    });
  }

  _copyToClipboard(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).catch(() => this._fallbackCopy(text));
    } else {
      this._fallbackCopy(text);
    }
  }

  _fallbackCopy(text) {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); } catch (_) {}
    document.body.removeChild(ta);
  }

  _showToast(msg) {
    const toast = document.getElementById("admin-toast");
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.remove("hidden");
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => {
      toast.classList.add("hidden");
    }, 2800);
  }

  _esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }
};
