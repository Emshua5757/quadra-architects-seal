/**
 * THE ARCHITECT'S SEAL: QUADRA
 * In-Between Act Learning Briefing & Field Concept Check Controller
 * -----------------------------------------------------------------
 * Renders structured DepEd Grade 9 Geometry Codex Briefings between
 * Story Interludes and hands-on CAD Workstation Acts.
 */

window.Quadra = window.Quadra || {};

window.Quadra.LessonBriefingController = class LessonBriefingController {
  constructor({ audio }) {
    this.audio = audio;
    this.active = false;
    this.currentLesson = null;
    this.solved = false;
    this._onContinue = null;

    this.screenEl = document.getElementById("screen-lesson");
    this.bgImg = document.getElementById("lesson-bg-img");
    this.stdBadge = document.getElementById("lesson-standard-badge");
    this.eyebrowEl = document.getElementById("lesson-eyebrow");
    this.titleEl = document.getElementById("lesson-title");
    this.bridgeEl = document.getElementById("lesson-story-bridge");
    this.cardsGrid = document.getElementById("lesson-cards-grid");
    this.questionEl = document.getElementById("lesson-check-question");
    this.optionsEl = document.getElementById("lesson-check-options");
    this.feedbackEl = document.getElementById("lesson-check-feedback");
    this.continueBtn = document.getElementById("btn-lesson-continue");
    this.skipBtn = document.getElementById("btn-lesson-skip");

    this._bindEvents();
    this._bindCompositeInteractivity();
  }

  _bindEvents() {
    if (this.continueBtn) {
      this.continueBtn.addEventListener("click", () => {
        if (!this.active) return;
        if (!this.solved) {
          this.audio.playError();
          this.feedbackEl.className = "lesson-feedback error";
          this.feedbackEl.textContent = "Complete the quick Concept Check above first (or use Skip to Stage in the top-right).";
          return;
        }
        this.audio.playInvariantLock();
        this._finish();
      });
    }

    if (this.skipBtn) {
      this.skipBtn.addEventListener("click", () => {
        if (!this.active) return;
        this.audio.playClick(540);
        this._finish();
      });
    }

    window.addEventListener("keydown", (e) => {
      if (!this.active || !this.solved) return;
      if (e.key === "Enter" && !e.repeat) {
        e.preventDefault();
        this.audio.playInvariantLock();
        this._finish();
      }
    });
  }

  _bindCompositeInteractivity() {
    if (!this.screenEl) return;
    const widgets = Array.from(this.screenEl.querySelectorAll(".ui-composite"));
    widgets.forEach((w) => {
      w.addEventListener("mouseenter", () => this.audio.playSnap());
      w.addEventListener("click", () => {
        w.classList.remove("is-clicked");
        void w.offsetWidth;
        w.classList.add("is-clicked");
        setTimeout(() => w.classList.remove("is-clicked"), 450);
      });
    });

    this.screenEl.addEventListener("pointermove", (e) => {
      if (!this.active) return;
      const px = e.clientX;
      const py = e.clientY;
      for (const el of widgets) {
        if (el.offsetParent === null) continue;
        const rect = el.getBoundingClientRect();
        const radius = Number(el.dataset.proxRadius) || 185;
        const nx = Math.max(rect.left, Math.min(px, rect.right));
        const ny = Math.max(rect.top, Math.min(py, rect.bottom));
        const dist = Math.hypot(px - nx, py - ny);
        const prox = Math.max(0, 1 - dist / radius);
        el.style.setProperty("--prox", prox.toFixed(3));
        const mx = rect.width > 0 ? ((px - rect.left) / rect.width) * 100 : 50;
        const my = rect.height > 0 ? ((py - rect.top) / rect.height) * 100 : 50;
        el.style.setProperty("--mx", `${Math.max(-20, Math.min(120, mx)).toFixed(1)}%`);
        el.style.setProperty("--my", `${Math.max(-20, Math.min(120, my)).toFixed(1)}%`);
        el.classList.toggle("is-near", prox > 0.12);
      }
    });
  }

  open(chapter, onContinue) {
    const lesson = chapter && chapter.lesson;
    if (!lesson) {
      if (typeof onContinue === "function") onContinue();
      return;
    }

    this.active = true;
    this.currentLesson = lesson;
    this.solved = false;
    this._onContinue = onContinue;

    if (this.bgImg && chapter.backdrop) {
      this.bgImg.src = chapter.backdrop;
    }
    this.stdBadge.textContent = lesson.standard || "DEPED G9 GEOMETRY";
    this.eyebrowEl.textContent = lesson.eyebrow || "CODEX BRIEFING";
    this.titleEl.textContent = lesson.title || "";
    this.bridgeEl.textContent = lesson.storyBridge || "";

    // Render 3 visual theorem cards
    this.cardsGrid.innerHTML = (lesson.cards || [])
      .map(
        (c) => `
        <article class="lesson-theorem-card">
          <div class="ltc-badge">${this._esc(c.badge)}</div>
          <div class="ltc-formula">${this._esc(c.formula)}</div>
          <p class="ltc-desc">${this._esc(c.desc)}</p>
        </article>
      `
      )
      .join("");

    // Render 1-question interactive Concept Check
    const chk = lesson.check;
    this.questionEl.textContent = chk ? chk.question : "";
    this.optionsEl.innerHTML = "";
    this.feedbackEl.className = "lesson-feedback hidden";
    this.feedbackEl.textContent = "";

    this.continueBtn.classList.add("is-locked");

    if (chk && Array.isArray(chk.options)) {
      const letters = ["A", "B", "C", "D"];
      chk.options.forEach((optText, idx) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "lesson-opt-btn";
        btn.innerHTML = `<span class="opt-letter">${letters[idx] || idx + 1}</span><span class="opt-copy">${this._esc(optText)}</span>`;
        btn.addEventListener("mouseenter", () => this.audio.playSnap());
        btn.addEventListener("click", () => this._handleOptionClick(btn, idx, chk));
        this.optionsEl.appendChild(btn);
      });
    } else {
      this.solved = true;
      this.continueBtn.classList.remove("is-locked");
    }
  }

  _handleOptionClick(btn, idx, chk) {
    if (this.solved) return;
    if (idx === chk.correctIndex) {
      this.solved = true;
      this.audio.playSuccess();
      this.optionsEl.querySelectorAll(".lesson-opt-btn").forEach((b) => {
        b.classList.remove("wrong");
        b.disabled = true;
      });
      btn.classList.add("correct");
      this.feedbackEl.className = "lesson-feedback success";
      this.feedbackEl.textContent = chk.explanation || "Correct! You are ready to deploy the CAD Gauntlet.";
      this.continueBtn.classList.remove("is-locked");
      this.continueBtn.classList.add("ready-glow");
    } else {
      this.audio.playError();
      btn.classList.add("wrong");
      this.feedbackEl.className = "lesson-feedback error";
      this.feedbackEl.textContent = "Not quite — review the Codex theorem cards above and try another option!";
    }
  }

  _finish() {
    this.active = false;
    this.continueBtn.classList.remove("ready-glow");
    const cb = this._onContinue;
    this._onContinue = null;
    if (typeof cb === "function") cb();
  }

  _esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }
};
