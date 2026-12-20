/**
 * THE ARCHITECT'S SEAL: QUADRA
 * Cinematic Intro Cutscene Engine (CutsceneEngine)
 * ------------------------------------------------
 * Renders the 5-scene backstory from Story/Intro - Cutscene.txt with:
 * - Smooth fade-to-black transitions
 * - Dual-layer backdrop crossfades & Ken Burns camera motion
 * - 60 FPS procedural Canvas VFX (golden motes, violet shockwave, 7 shattering sigils,
 *   radio static silhouette flash, holographic blueprint & Guild terminal wireframes)
 * - Procedural Web Audio SFX synced to each scene
 * - Faithful Narrator plaque (Scenes 1-4) & Master Vero official dialogue PNG (Scene 5)
 * - Manual Enter advance + top-right Skip button
 * - Pre-wired (disabled) voice-over clip hooks for future audio files
 */

window.Quadra = window.Quadra || {};

window.Quadra.CutsceneEngine = class CutsceneEngine {
  constructor({ config, audio, onComplete }) {
    this.config = config;
    this.cutsceneConfig = config.introCutscene;
    this.audio = audio;
    this.onComplete = onComplete;

    this.mode = "INTRO"; // INTRO | STORY_CHAPTER
    this._activeBeats = this.cutsceneConfig.beats || [];
    this._activeTotalPips = this.cutsceneConfig.totalScenes || 5;
    this._activeVoiceEnabled = !!this.cutsceneConfig.voiceOverEnabled;
    this._chapterCallback = null;

    this.active = false;
    this.transitioning = false;
    this.beatIndex = -1;
    this.isTyping = false;
    this.fullText = "";
    this.typedChars = 0;
    this.inputLocked = false;
    this.vfxMode = "none";
    this.vfxPhase = "normal"; // normal | flash
    this.sceneElapsed = 0;
    this._lastVfxTs = performance.now();

    // Timers & handles
    this._timers = [];
    this._curtainTimer = null;
    this._typeTimer = null;
    this._activeBgSlot = 0; // alternates between bgA (0) and bgB (1)
    this._voiceAudio = null;

    // DOM elements
    this.curtainEl = document.getElementById("transition-curtain");
    this.screenEl = document.getElementById("screen-cutscene");
    this.stageEl = document.getElementById("cutscene-stage");
    this.bgA = document.getElementById("cutscene-bg-a");
    this.bgB = document.getElementById("cutscene-bg-b");
    this.flashOverlay = document.getElementById("cutscene-flash-overlay");
    this.dimOverlay = document.getElementById("cutscene-dim-overlay");
    this.vfxCanvas = document.getElementById("cutscene-vfx-canvas");
    this.vfxCtx = this.vfxCanvas ? this.vfxCanvas.getContext("2d") : null;

    this.sceneTitleImg = document.getElementById("cutscene-scene-title-img");
    this.scenePipsEl = document.getElementById("cutscene-scene-pips");
    this.skipBtn = document.getElementById("btn-cutscene-skip");

    // Dialogue UI containers
    this.narratorBox = document.getElementById("cutscene-narrator-box");
    this.narratorSpeakerEl = document.getElementById("cutscene-narrator-speaker");
    this.narratorTextEl = document.getElementById("cutscene-narrator-text");
    this.narratorPromptEl = document.getElementById("cutscene-narrator-prompt");
    this.narratorEnterImg = document.getElementById("cutscene-narrator-enter-img");

    this.characterBox = document.getElementById("cutscene-character-box");
    this.characterFrameImg = document.getElementById("cutscene-character-frame");
    this.characterTextWrap = document.getElementById("cutscene-character-text-wrap");
    this.characterTextEl = document.getElementById("cutscene-character-text");
    this.characterPromptEl = document.getElementById("cutscene-character-prompt");
    this.characterEnterImg = document.getElementById("cutscene-character-enter-img");

    this.interactiveWidgets = Array.from(
      this.screenEl ? this.screenEl.querySelectorAll(".ui-composite") : []
    );

    // Pre-allocated VFX particle arrays
    this._particles = [];
    this._sigilShards = [];
    this._lightningBolts = [];
    this._nextLightningAt = 0;

    this._bindEvents();
    this._preloadAssets();
    this.resize();
  }

  _preloadAssets() {
    const urls = new Set([
      "assets/ui/frames/scene-banner-frame.svg",
      "assets/ui/frames/icon-medallion-frame.svg",
      "assets/ui/frames/skip-plaque-frame.svg",
      "assets/ui/frames/enter-plaque-frame.svg",
      "assets/ui/frames/gear-ornament.svg",
      "assets/ui/fonts/font-skip.svg",
      "assets/ui/fonts/font-press-enter.svg",
      "assets/ui/fonts/font-press-enter-continue.svg",
      "assets/ui/fonts/icon-audio-on.svg",
      "assets/ui/fonts/icon-audio-off.svg",
      "assets/ui/fonts/icon-fullscreen-enter.svg",
      "assets/ui/fonts/icon-fullscreen-exit.svg"
    ]);
    (this.cutsceneConfig.beats || []).forEach((b) => {
      if (b.image) urls.add(b.image);
      if (b.flashImage) urls.add(b.flashImage);
      if (b.sceneTitleFont) urls.add(b.sceneTitleFont);
    });
    const frames = this.config.characterDialogueFrames || {};
    Object.values(frames).forEach((f) => {
      if (f && f.image) urls.add(f.image);
    });

    urls.forEach((src) => {
      const img = new Image();
      img.src = src;
    });

    // Preload voice-over MP3 clips for zero-latency cutscene narration
    this._voiceCache = {};
    if (this.cutsceneConfig.voiceOverEnabled) {
      (this.cutsceneConfig.beats || []).forEach((b) => {
        if (b.voiceClip && !this._voiceCache[b.voiceClip]) {
          const a = new Audio();
          a.preload = "auto";
          a.src = encodeURI(b.voiceClip);
          this._voiceCache[b.voiceClip] = a;
        }
      });
    }
  }

  _triggerClickPop(el) {
    if (!el) return;
    el.classList.remove("is-clicked");
    void el.offsetWidth;
    el.classList.add("is-clicked");
    setTimeout(() => el.classList.remove("is-clicked"), 460);
  }

  _bindEvents() {
    if (this.skipBtn) {
      this.skipBtn.addEventListener("mouseenter", () => this.audio.playSnap());
      this.skipBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        this._triggerClickPop(this.skipBtn);
        this.skip();
      });
    }

    // Tactile pop feedback on top-right medallions too
    ["btn-cutscene-audio", "btn-cutscene-fullscreen"].forEach((id) => {
      const btn = document.getElementById(id);
      if (!btn) return;
      btn.addEventListener("mouseenter", () => this.audio.playSnap());
      btn.addEventListener("click", () => this._triggerClickPop(btn));
    });

    // Allow clicking the ornate "PRESS ENTER" plaque or tapping the dialogue card on mobile/touch
    [this.narratorPromptEl, this.characterPromptEl].forEach((el) => {
      if (el) {
        el.addEventListener("mouseenter", () => this.audio.playSnap());
        el.addEventListener("click", (e) => {
          e.stopPropagation();
          this._triggerClickPop(el);
          this.handleAdvance();
        });
      }
    });
    [this.narratorBox, this.characterBox].forEach((box) => {
      if (box) {
        box.addEventListener("click", (e) => {
          if (e.target.closest("button")) return;
          this.handleAdvance();
        });
      }
    });

    // Magnetic Cursor-Proximity Interactivity Engine (Element Layer 3)
    if (this.screenEl) {
      this.screenEl.addEventListener("pointermove", (e) => {
        if (!this.active) return;
        const px = e.clientX;
        const py = e.clientY;
        for (const el of this.interactiveWidgets) {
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

      this.screenEl.addEventListener("pointerleave", () => {
        for (const el of this.interactiveWidgets) {
          el.style.setProperty("--prox", "0");
          el.classList.remove("is-near");
        }
      });
    }

    // Global Enter key handler (manual advance + animates active Enter plaque!)
    window.addEventListener("keydown", (e) => {
      if (!this.active) return;
      if (e.key === "Enter" && !e.repeat) {
        e.preventDefault();
        e.stopPropagation();
        if (this._activePromptEl) this._triggerClickPop(this._activePromptEl);
        this.handleAdvance();
      }
    });
  }

  resize() {
    if (!this.vfxCanvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.vfxCanvas.width = Math.max(1, Math.floor(w * dpr));
    this.vfxCanvas.height = Math.max(1, Math.floor(h * dpr));
    this.vfxCanvas.style.width = `${w}px`;
    this.vfxCanvas.style.height = `${h}px`;
    if (this.vfxCtx) {
      this.vfxCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    this.width = w;
    this.height = h;
  }

  _setTimer(fn, ms) {
    const id = setTimeout(() => {
      this._timers = this._timers.filter((t) => t !== id);
      fn();
    }, ms);
    this._timers.push(id);
    return id;
  }

  _clearAllTimers() {
    this._timers.forEach((id) => clearTimeout(id));
    this._timers = [];
    if (this._typeTimer) {
      clearInterval(this._typeTimer);
      this._typeTimer = null;
    }
  }

  /**
   * Public entry: Fade Title Screen smoothly to black, then start Scene 1.
   */
  startFromTitle() {
    if (this.active || this.transitioning) return;
    this.transitioning = true;

    // Prevent Enter key from accidentally re-clicking the Play button
    if (document.activeElement && typeof document.activeElement.blur === "function") {
      document.activeElement.blur();
    }

    const titleScreen = document.getElementById("screen-title");
    if (titleScreen) titleScreen.classList.add("title-exiting");

    this.audio.playPlayTransition();
    this._fadeCurtainIn(this.cutsceneConfig.fadeToBlackMs, () => {
      if (titleScreen) titleScreen.classList.remove("title-exiting");

      // Switch screens while completely black
      document.querySelectorAll(".screen").forEach((s) => s.classList.remove("active"));
      this.screenEl.classList.add("active");
      this.mode = "INTRO";
      this._activeBeats = this.cutsceneConfig.beats || [];
      this._activeTotalPips = this.cutsceneConfig.totalScenes || 5;
      this._activeVoiceEnabled = !!this.cutsceneConfig.voiceOverEnabled;
      this._chapterCallback = null;
      this.active = true;
      this.beatIndex = -1;
      this._resetVisualState();
      this.resize();

      // Hold black briefly for cinematic pacing, then launch Scene 1 as curtain opens
      this._setTimer(() => {
        this.transitioning = false;
        this._goToBeat(0);
        this._fadeCurtainOut(this.cutsceneConfig.fadeInMs);
      }, this.cutsceneConfig.holdBlackMs);
    });
  }

  /**
   * Public entry: Play any Story Campaign Interlude (Acts I–V, Finale, Epilogue)
   * using the exact same cinematic frame, official Character Dialogue PNGs,
   * manual Enter advance, top-right Skip, and future voice-over hooks.
   */
  playStoryChapter(chapter, onChapterComplete) {
    if (!chapter || !Array.isArray(chapter.beats) || chapter.beats.length === 0) {
      if (typeof onChapterComplete === "function") onChapterComplete({ skipped: false });
      return;
    }
    if (this.transitioning) return;
    this.transitioning = true;

    if (document.activeElement && typeof document.activeElement.blur === "function") {
      document.activeElement.blur();
    }

    const totalBeats = chapter.beats.length;
    let lastImg = chapter.backdrop;
    let lastPos = chapter.bgPos || "center center";
    const mappedBeats = chapter.beats.map((b, idx) => {
      const hasNewImg = Boolean(b.image && b.image !== lastImg);
      const img = b.image || lastImg;
      const pos = b.bgPos || (b.image ? "center center" : lastPos);
      lastImg = img;
      lastPos = pos;
      return {
        ...b,
        sceneNumber: idx + 1,
        sceneLabel: chapter.chapterTag,
        sceneTitleFont: chapter.titleFont,
        image: img,
        bgPos: pos,
        motion: idx === 0 || hasNewImg ? "ken-burns-golden" : "",
        keepVisual: idx > 0 && !hasNewImg,
        vfx: b.vfx || chapter.vfx || "golden-motes",
        sfx: idx === 0 ? chapter.sfx : b.sfx || null
      };
    });

    const storyCampaign = window.Quadra.STORY_CAMPAIGN || {};
    this._fadeCurtainIn(480, () => {
      document.querySelectorAll(".screen").forEach((s) => s.classList.remove("active"));
      this.screenEl.classList.add("active");
      this.mode = "STORY_CHAPTER";
      this._activeBeats = mappedBeats;
      this._activeTotalPips = totalBeats;
      this._activeVoiceEnabled = !!storyCampaign.storyVoiceEnabled;
      this._chapterCallback = onChapterComplete;
      this.active = true;
      this.beatIndex = -1;
      this._resetVisualState();
      this.resize();

      this._setTimer(() => {
        this.transitioning = false;
        this._goToBeat(0);
        this._fadeCurtainOut(540);
      }, 140);
    });
  }

  _resetVisualState() {
    this._clearAllTimers();
    this._stopVoiceClip();
    this.isTyping = false;
    this.inputLocked = false;
    this._activeBgSlot = 0;
    [this.bgA, this.bgB].forEach((el) => {
      if (!el) return;
      el.className = "cutscene-bg-layer";
      el.style.backgroundImage = "";
    });
    if (this.flashOverlay) this.flashOverlay.className = "cutscene-flash-overlay";
    if (this.dimOverlay) this.dimOverlay.style.opacity = "0";
    if (this.stageEl) this.stageEl.classList.remove("shake-skew");
    this.narratorBox.classList.add("hidden");
    this.characterBox.classList.add("hidden");
  }

  _fadeCurtainIn(durationMs, onDark) {
    if (this._curtainTimer) {
      clearTimeout(this._curtainTimer);
      this._curtainTimer = null;
    }
    if (!this.curtainEl) {
      if (onDark) onDark();
      return;
    }
    this.curtainEl.style.transition = `opacity ${durationMs}ms cubic-bezier(0.4, 0, 0.2, 1)`;
    this.curtainEl.classList.add("visible");
    this._curtainTimer = setTimeout(() => {
      this._curtainTimer = null;
      if (onDark) onDark();
    }, durationMs + 30);
  }

  _fadeCurtainOut(durationMs, onClear) {
    if (this._curtainTimer) {
      clearTimeout(this._curtainTimer);
      this._curtainTimer = null;
    }
    if (!this.curtainEl) {
      if (onClear) onClear();
      return;
    }
    this.curtainEl.style.transition = `opacity ${durationMs}ms cubic-bezier(0.22, 1, 0.36, 1)`;
    this.curtainEl.classList.remove("visible");
    this._curtainTimer = setTimeout(() => {
      this._curtainTimer = null;
      if (onClear) onClear();
    }, durationMs + 30);
  }

  forceClearCurtain() {
    if (this._curtainTimer) {
      clearTimeout(this._curtainTimer);
      this._curtainTimer = null;
    }
    this.transitioning = false;
    if (this.curtainEl) {
      this.curtainEl.classList.remove("visible");
    }
  }

  /**
   * Handle manual Enter press (or prompt click).
   */
  handleAdvance() {
    if (!this.active || this.transitioning || this.inputLocked) return;

    // First press while typing finishes the current line instantly
    if (this.isTyping) {
      this._finishTypewriterImmediately();
      return;
    }

    const beats = this._activeBeats;
    const nextIdx = this.beatIndex + 1;
    if (nextIdx < beats.length) {
      this.audio.playCutsceneAdvance();
      this._goToBeat(nextIdx);
    } else {
      // Completed final beat -> smooth fade to black into next screen
      this.audio.playSuccess();
      this._finishCutscene(false);
    }
  }

  /**
   * Top-right Skip button: immediately skips the whole cutscene/interlude cleanly.
   */
  skip() {
    if (!this.active || this.transitioning) return;
    this.audio.playCutsceneSkip();
    this._finishCutscene(true);
  }

  _finishCutscene(skipped) {
    if (this.transitioning) return;
    this.transitioning = true;
    this.active = false;
    this._clearAllTimers();
    this._stopVoiceClip();
    this.audio.stopCutsceneAudio(skipped ? 0.2 : 0.55);

    const callback = this.mode === "STORY_CHAPTER" ? this._chapterCallback : this.onComplete;
    this._chapterCallback = null;

    const fadeOutMs = skipped ? 360 : 580;
    this._fadeCurtainIn(fadeOutMs, () => {
      this.screenEl.classList.remove("active");
      this._resetVisualState();
      this.vfxMode = "none";
      this.transitioning = false;

      if (typeof callback === "function") {
        callback({ skipped });
      }

      // Open curtain smoothly onto the destination screen (using dedicated curtain timer!)
      if (this._curtainTimer) clearTimeout(this._curtainTimer);
      this._curtainTimer = setTimeout(() => {
        this._curtainTimer = null;
        this._fadeCurtainOut(420);
      }, 90);
    });
  }

  /**
   * Render and execute a specific cutscene/interlude beat.
   */
  _goToBeat(idx) {
    const beats = this._activeBeats;
    const beat = beats[idx];
    if (!beat) return;

    this._clearAllTimers();
    this._stopVoiceClip();
    this.beatIndex = idx;
    this.sceneElapsed = 0;
    this.vfxPhase = "normal";

    // Update top HUD indicator & scene pips
    this._renderSceneHeader(beat);

    // Trigger procedural SFX for new scenes
    if (beat.sfx) {
      this._triggerSceneSfx(beat.sfx);
    }

    // Scene 4 special 2-phase sequence: 1-second Kaelen silhouette -> glowing blueprint
    if (beat.entryEffect === "silhouette-to-blueprint" && beat.flashImage) {
      this.inputLocked = true;
      this.vfxMode = "holo-blueprint";
      this.vfxPhase = "flash";
      this._initVfxForMode("holo-blueprint");

      // Hide dialogue box briefly so the 1-second silhouette hits with full cinematic punch
      this.narratorBox.classList.add("hidden");
      this.characterBox.classList.add("hidden");

      // Show Kaelen silhouette immediately with subtle violet static flash
      this._swapBackdrop(beat.flashImage, "ken-burns-silhouette", true);
      this._triggerFlash("flash-violet");

      const flashDur = beat.flashDurationMs || 1100;
      this._setTimer(() => {
        if (!this.active || this.beatIndex !== idx) return;
        this.vfxPhase = "normal";
        this._triggerFlash("flash-cyan");
        this._swapBackdrop(beat.image, beat.motion || "ken-burns-blueprint", false);
        this.inputLocked = false;
        this._presentDialogue(beat);
        this._playVoiceClip(beat);
      }, flashDur);
      return;
    }

    // Standard visual transition (or keep visual continuously across multi-paragraph beats)
    if (!beat.keepVisual) {
      this._swapBackdrop(beat.image, beat.motion || "", beat.entryEffect === "skew-impact", beat.bgPos);
    }

    // Scene-specific entry effects
    if (beat.entryEffect === "skew-impact") {
      this._triggerFlash("flash-violet-strong");
      if (this.stageEl) {
        this.stageEl.classList.remove("shake-skew");
        void this.stageEl.offsetWidth;
        this.stageEl.classList.add("shake-skew");
        this._setTimer(() => this.stageEl.classList.remove("shake-skew"), 900);
      }
    } else if (beat.entryEffect === "holo-lock") {
      this._triggerFlash("flash-cyan-strong");
    }

    // Dimming overlay for Scene 3 as the Master Seal goes dark
    if (this.dimOverlay) {
      if (beat.vfx === "sigil-shatter") {
        this.dimOverlay.style.opacity = "0.22";
      } else if (beat.vfx === "sigil-shatter-dim") {
        this.dimOverlay.style.opacity = "0.42";
      } else {
        this.dimOverlay.style.opacity = "0";
      }
    }

    // Update live canvas VFX mode
    if (beat.vfx && beat.vfx !== this.vfxMode) {
      this.vfxMode = beat.vfx;
      this._initVfxForMode(beat.vfx);
    }

    this._presentDialogue(beat);
    this._playVoiceClip(beat);
  }

  _swapBackdrop(imageUrl, motionClass, instantCut = false, bgPos = null) {
    const incoming = this._activeBgSlot === 0 ? this.bgB : this.bgA;
    const outgoing = this._activeBgSlot === 0 ? this.bgA : this.bgB;
    this._activeBgSlot = this._activeBgSlot === 0 ? 1 : 0;

    if (!incoming || !outgoing) return;

    incoming.className = "cutscene-bg-layer";
    if (instantCut) incoming.classList.add("cut-fast");
    incoming.style.backgroundImage = `url("${encodeURI(imageUrl)}")`;
    incoming.style.backgroundPosition = bgPos || "center center";

    // Force reflow so Ken Burns animation restarts cleanly from frame 0
    void incoming.offsetWidth;

    if (motionClass) incoming.classList.add(motionClass);
    incoming.classList.add("active");
    outgoing.classList.remove("active");
  }

  _triggerFlash(flashClass) {
    if (!this.flashOverlay) return;
    this.flashOverlay.className = "cutscene-flash-overlay";
    void this.flashOverlay.offsetWidth;
    this.flashOverlay.classList.add(flashClass);
  }

  _renderSceneHeader(beat) {
    const total = this._activeTotalPips || 5;

    if (this.sceneTitleImg && beat.sceneTitleFont) {
      if (this.sceneTitleImg.getAttribute("src") !== beat.sceneTitleFont) {
        this.sceneTitleImg.src = beat.sceneTitleFont;
        this.sceneTitleImg.alt = `Scene ${beat.sceneNumber} of ${total} - ${beat.sceneLabel || ""}`;
        const banner = this.sceneTitleImg.closest(".cutscene-meta-pill");
        if (banner) this._triggerClickPop(banner);
      }
    }
    if (this.scenePipsEl) {
      this.scenePipsEl.innerHTML = "";
      const pipCount = Math.min(total, 10);
      for (let i = 1; i <= pipCount; i++) {
        const pip = document.createElement("span");
        pip.className = "cutscene-pip";
        if (i < beat.sceneNumber) pip.classList.add("done");
        else if (i === beat.sceneNumber) pip.classList.add("active");
        this.scenePipsEl.appendChild(pip);
      }
    }
  }

  _triggerSceneSfx(sfxKey) {
    if (!this.audio) return;
    switch (sfxKey) {
      case "scene1":
        this.audio.playCutsceneScene1();
        break;
      case "scene2":
        this.audio.playCutsceneScene2();
        break;
      case "scene2b":
        this.audio.playCutsceneScene2B();
        break;
      case "scene3":
        this.audio.playCutsceneScene3();
        break;
      case "scene4":
        this.audio.playCutsceneScene4();
        break;
      case "scene5":
        this.audio.playCutsceneScene5();
        break;
      default:
        break;
    }
  }

  _presentDialogue(beat) {
    const isFinalBeat = this.beatIndex === this._activeBeats.length - 1;
    const enterFontSrc = isFinalBeat
      ? "assets/ui/fonts/font-press-enter-continue.svg"
      : "assets/ui/fonts/font-press-enter.svg";

    if (beat.speakerType === "CHARACTER" && beat.characterKey) {
      const charFrame = this.config.characterDialogueFrames[beat.characterKey];
      this.narratorBox.classList.add("hidden");
      this.characterBox.classList.remove("hidden");

      // Re-trigger subtle slide-up entrance animation
      this.characterBox.classList.remove("dialogue-enter");
      void this.characterBox.offsetWidth;
      this.characterBox.classList.add("dialogue-enter");

      if (charFrame) {
        this.characterFrameImg.src = charFrame.image;
        this.characterFrameImg.alt = `${charFrame.name} Dialogue Frame`;
        if (charFrame.textBounds && this.characterTextWrap) {
          this.characterTextWrap.style.left = charFrame.textBounds.left;
          this.characterTextWrap.style.right = charFrame.textBounds.right;
          this.characterTextWrap.style.top = charFrame.textBounds.top;
          this.characterTextWrap.style.bottom = charFrame.textBounds.bottom;
        }
      }

      if (this.characterEnterImg) this.characterEnterImg.src = enterFontSrc;
      this.characterPromptEl.classList.remove("ready");
      this._startTypewriter(this.characterTextEl, this.characterPromptEl, beat.text, 24);
    } else {
      this.characterBox.classList.add("hidden");
      this.narratorBox.classList.remove("hidden");
      this.narratorBox.dataset.tone = beat.tone || "warm";

      // Subtle refresh animation on new scenes
      if (!beat.keepVisual) {
        this.narratorBox.classList.remove("dialogue-enter");
        void this.narratorBox.offsetWidth;
        this.narratorBox.classList.add("dialogue-enter");
      }

      if (this.narratorSpeakerEl) {
        this.narratorSpeakerEl.textContent = beat.speakerLabel || "NARRATOR";
      }
      if (this.narratorEnterImg) this.narratorEnterImg.src = enterFontSrc;
      this.narratorPromptEl.classList.remove("ready");
      const speedMs = beat.tone === "ominous" ? 28 : 22;
      this._startTypewriter(this.narratorTextEl, this.narratorPromptEl, beat.text, speedMs);
    }
  }

  _startTypewriter(targetEl, promptEl, text, charDelayMs = 22) {
    if (this._typeTimer) {
      clearInterval(this._typeTimer);
      this._typeTimer = null;
    }
    this._activeTextEl = targetEl;
    this._activePromptEl = promptEl;
    this.fullText = text;
    this.typedChars = 0;
    this.isTyping = true;
    targetEl.textContent = "";

    this._typeTimer = setInterval(() => {
      this.typedChars++;
      targetEl.textContent = this.fullText.slice(0, this.typedChars);
      // Only play synth typewriter blips if no voice-over track is active
      if (!this._activeVoiceEnabled && this.typedChars % 4 === 0 && this.audio) {
        this.audio.playTypeBlip();
      }
      if (this.typedChars >= this.fullText.length) {
        this._finishTypewriterImmediately();
      }
    }, charDelayMs);
  }

  _finishTypewriterImmediately() {
    if (this._typeTimer) {
      clearInterval(this._typeTimer);
      this._typeTimer = null;
    }
    this.isTyping = false;
    this.typedChars = this.fullText.length;
    if (this._activeTextEl) {
      this._activeTextEl.textContent = this.fullText;
    }
    if (this._activePromptEl) {
      this._activePromptEl.classList.add("ready");
    }
  }

  /**
   * Voice-Over playback synced to each cutscene/story beat with subtle SFX ducking
   */
  _playVoiceClip(beat) {
    if (!this._activeVoiceEnabled || !beat || !beat.voiceClip) return;
    if (this.audio && !this.audio.enabled) return;
    this._stopVoiceClip();
    try {
      const clipUrl = encodeURI(beat.voiceClip);
      const audio = (this._voiceCache && this._voiceCache[beat.voiceClip])
        ? this._voiceCache[beat.voiceClip]
        : new Audio(clipUrl);
      audio.currentTime = 0;
      audio.volume = 0.96;
      if (this.audio && typeof this.audio.setCutsceneDuck === "function") {
        this.audio.setCutsceneDuck(true);
      }
      audio.onended = () => {
        if (this.audio && typeof this.audio.setCutsceneDuck === "function") {
          this.audio.setCutsceneDuck(false);
        }
      };
      audio.play().catch(() => {});
      this._voiceAudio = audio;
    } catch (_) {}
  }

  _stopVoiceClip() {
    if (this._voiceAudio) {
      try {
        this._voiceAudio.onended = null;
        this._voiceAudio.pause();
        this._voiceAudio.currentTime = 0;
      } catch (_) {}
      this._voiceAudio = null;
    }
    if (this.audio && typeof this.audio.setCutsceneDuck === "function") {
      this.audio.setCutsceneDuck(false);
    }
  }

  setAudioMuted(isMuted) {
    if (this._voiceAudio) {
      this._voiceAudio.muted = !!isMuted;
    }
  }

  // ==================== 60 FPS ATMOSPHERIC CANVAS VFX ====================

  _initVfxForMode(mode) {
    const w = this.width || window.innerWidth;
    const h = this.height || window.innerHeight;
    this._particles = [];
    this._sigilShards = [];
    this._lightningBolts = [];
    this._nextLightningAt = 0.4;

    if (mode === "golden-motes") {
      for (let i = 0; i < 65; i++) {
        this._particles.push({
          x: Math.random() * w,
          y: Math.random() * h,
          r: 1.2 + Math.random() * 2.6,
          vx: 4 + Math.random() * 14,
          vy: -6 - Math.random() * 16,
          alpha: 0.25 + Math.random() * 0.6,
          phase: Math.random() * Math.PI * 2
        });
      }
    } else if (mode === "violet-storm") {
      for (let i = 0; i < 75; i++) {
        this._particles.push({
          x: Math.random() * w,
          y: Math.random() * h,
          r: 1.0 + Math.random() * 2.4,
          vx: -38 - Math.random() * 65,
          vy: 14 + Math.random() * 28,
          alpha: 0.35 + Math.random() * 0.65,
          phase: Math.random() * Math.PI * 2,
          isViolet: Math.random() > 0.28
        });
      }
    } else if (mode === "sigil-shatter" || mode === "sigil-shatter-dim") {
      // 7 distinct geometric quadrilateral sigil emblems bursting from the Master Seal
      const shapes = ["parallelogram", "rectangle", "rhombus", "square", "trapezoid", "isoTrap", "kite"];
      for (let i = 0; i < 7; i++) {
        const angle = -Math.PI * 0.9 + (i / 6) * Math.PI * 1.6 + (Math.random() - 0.5) * 0.18;
        this._sigilShards.push({
          shape: shapes[i],
          x: w * 0.5,
          y: h * 0.44,
          vx: Math.cos(angle) * (46 + Math.random() * 58),
          vy: Math.sin(angle) * (32 + Math.random() * 44) - 10,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 0.7,
          scale: 0.8 + Math.random() * 0.35,
          fadeDelay: 0.45 + i * 0.48,
          life: 1.0
        });
      }
      for (let i = 0; i < 45; i++) {
        this._particles.push({
          x: Math.random() * w,
          y: Math.random() * h,
          r: 1.0 + Math.random() * 2.2,
          vx: (Math.random() - 0.5) * 20,
          vy: 10 + Math.random() * 22,
          alpha: 0.25 + Math.random() * 0.5,
          phase: Math.random() * Math.PI * 2,
          isViolet: Math.random() > 0.5
        });
      }
    } else if (mode === "holo-blueprint" || mode === "terminal-wireframe" || mode === "aqueduct-mist" || mode === "forge-embers" || mode === "sky-wind") {
      for (let i = 0; i < 65; i++) {
        this._particles.push({
          x: Math.random() * w,
          y: Math.random() * h,
          r: 1.1 + Math.random() * 2.4,
          vx: mode === "sky-wind" ? 90 + Math.random() * 140 : mode === "aqueduct-mist" ? -28 - Math.random() * 42 : (Math.random() - 0.5) * 24,
          vy: mode === "forge-embers" ? -26 - Math.random() * 48 : mode === "aqueduct-mist" ? 20 + Math.random() * 35 : -10 - Math.random() * 20,
          alpha: 0.25 + Math.random() * 0.6,
          phase: Math.random() * Math.PI * 2
        });
      }
    }
  }

  /** Called every animation frame from GameApp._loop(ts) */
  renderVfx(ts) {
    if (!this.active || !this.vfxCtx) return;
    const dt = Math.min(0.05, (ts - this._lastVfxTs) / 1000);
    this._lastVfxTs = ts;
    this.sceneElapsed += dt;

    const ctx = this.vfxCtx;
    const w = this.width || window.innerWidth;
    const h = this.height || window.innerHeight;
    ctx.clearRect(0, 0, w, h);

    if (this.vfxMode === "golden-motes") {
      this._drawGoldenMotes(ctx, w, h, dt, ts * 0.001);
    } else if (this.vfxMode === "violet-storm") {
      this._drawVioletStorm(ctx, w, h, dt, ts * 0.001);
    } else if (this.vfxMode === "sigil-shatter" || this.vfxMode === "sigil-shatter-dim") {
      this._drawSigilShatter(ctx, w, h, dt, ts * 0.001);
    } else if (this.vfxMode === "holo-blueprint") {
      this._drawHoloBlueprint(ctx, w, h, dt, ts * 0.001);
    } else if (this.vfxMode === "terminal-wireframe") {
      this._drawTerminalWireframe(ctx, w, h, dt, ts * 0.001);
    } else if (this.vfxMode === "aqueduct-mist") {
      this._drawAqueductMist(ctx, w, h, dt, ts * 0.001);
    } else if (this.vfxMode === "forge-embers") {
      this._drawForgeEmbers(ctx, w, h, dt, ts * 0.001);
    } else if (this.vfxMode === "sky-wind") {
      this._drawSkyWind(ctx, w, h, dt, ts * 0.001);
    }
  }

  _drawGoldenMotes(ctx, w, h, dt, t) {
    // Soft sunlit diagonal atmospheric glow
    const grad = ctx.createRadialGradient(w * 0.22, h * 0.14, 10, w * 0.22, h * 0.14, w * 0.55);
    grad.addColorStop(0, `rgba(255, 232, 165, ${0.12 + Math.sin(t * 0.7) * 0.03})`);
    grad.addColorStop(1, "rgba(255, 215, 110, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    for (const p of this._particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.x > w + 10) p.x = -10;
      if (p.y < -10) {
        p.y = h + 10;
        p.x = Math.random() * w;
      }
      const twinkle = 0.55 + 0.45 * Math.sin(t * 2.2 + p.phase);
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 228, 148, ${(p.alpha * twinkle).toFixed(3)})`;
      ctx.fill();
    }
  }

  _drawVioletStorm(ctx, w, h, dt, t) {
    // Occasional jagged violet lightning arc across upper sky
    if (this.sceneElapsed >= this._nextLightningAt) {
      this._nextLightningAt = this.sceneElapsed + 1.6 + Math.random() * 2.2;
      const startX = w * (0.15 + Math.random() * 0.7);
      const pts = [{ x: startX, y: 0 }];
      let cx = startX;
      let cy = 0;
      const steps = 8 + Math.floor(Math.random() * 5);
      for (let i = 0; i < steps; i++) {
        cx += (Math.random() - 0.5) * 95;
        cy += (h * 0.46) / steps;
        pts.push({ x: cx, y: cy });
      }
      this._lightningBolts.push({ pts, life: 0.26 });
    }

    for (let i = this._lightningBolts.length - 1; i >= 0; i--) {
      const bolt = this._lightningBolts[i];
      bolt.life -= dt;
      if (bolt.life <= 0) {
        this._lightningBolts.splice(i, 1);
        continue;
      }
      const a = Math.min(1, bolt.life / 0.26);
      ctx.save();
      ctx.strokeStyle = `rgba(196, 130, 255, ${(a * 0.85).toFixed(3)})`;
      ctx.shadowColor = "#A855F7";
      ctx.shadowBlur = 18;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      bolt.pts.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
      ctx.stroke();

      ctx.strokeStyle = `rgba(255, 240, 255, ${(a * 0.9).toFixed(3)})`;
      ctx.lineWidth = 0.9;
      ctx.stroke();
      ctx.restore();
    }

    // Wind-driven violet static sparks & embers
    for (const p of this._particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.x < -12) {
        p.x = w + 12;
        p.y = Math.random() * h;
      }
      if (p.y > h + 12) p.y = -12;
      const flicker = 0.4 + 0.6 * Math.abs(Math.sin(t * 7 + p.phase));
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = p.isViolet
        ? `rgba(192, 132, 252, ${(p.alpha * flicker).toFixed(3)})`
        : `rgba(251, 191, 36, ${(p.alpha * flicker * 0.7).toFixed(3)})`;
      ctx.fill();
    }
  }

  _drawSigilShatter(ctx, w, h, dt, t) {
    // 7 scattering geometric quadrilateral sigil shards fading out one by one
    for (const s of this._sigilShards) {
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vx *= 0.992;
      s.vy = s.vy * 0.992 + 5 * dt;
      s.rot += s.vrot * dt;

      if (this.sceneElapsed > s.fadeDelay) {
        s.life = Math.max(0.12, s.life - dt * 0.22);
      }

      const alpha = s.life * (0.65 + 0.35 * Math.sin(t * 5 + s.rot));
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(s.rot);
      ctx.scale(s.scale, s.scale);

      // Outer rune ring
      ctx.strokeStyle = `rgba(56, 189, 248, ${(alpha * 0.75).toFixed(3)})`;
      ctx.shadowColor = "#38BDF8";
      ctx.shadowBlur = 12;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, 0, 20, 0, Math.PI * 2);
      ctx.stroke();

      // Inner glowing golden quadrilateral sigil
      ctx.strokeStyle = `rgba(253, 224, 71, ${(alpha * 0.95).toFixed(3)})`;
      ctx.shadowColor = "#F59E0B";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      if (s.shape === "square") {
        ctx.rect(-9, -9, 18, 18);
      } else if (s.shape === "rectangle") {
        ctx.rect(-12, -7, 24, 14);
      } else if (s.shape === "rhombus") {
        ctx.moveTo(0, -12); ctx.lineTo(10, 0); ctx.lineTo(0, 12); ctx.lineTo(-10, 0); ctx.closePath();
      } else if (s.shape === "parallelogram") {
        ctx.moveTo(-7, -8); ctx.lineTo(12, -8); ctx.lineTo(7, 8); ctx.lineTo(-12, 8); ctx.closePath();
      } else if (s.shape === "trapezoid" || s.shape === "isoTrap") {
        ctx.moveTo(-7, -8); ctx.lineTo(7, -8); ctx.lineTo(12, 8); ctx.lineTo(-12, 8); ctx.closePath();
      } else {
        ctx.moveTo(0, -13); ctx.lineTo(9, -2); ctx.lineTo(0, 13); ctx.lineTo(-9, -2); ctx.closePath();
      }
      ctx.stroke();
      ctx.restore();
    }

    // Falling ash & violet wisps
    for (const p of this._particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.y > h + 10) {
        p.y = -10;
        p.x = Math.random() * w;
      }
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = p.isViolet
        ? `rgba(167, 139, 250, ${(p.alpha * 0.65).toFixed(3)})`
        : `rgba(125, 211, 252, ${(p.alpha * 0.55).toFixed(3)})`;
      ctx.fill();
    }
  }

  _drawHoloBlueprint(ctx, w, h, dt, t) {
    if (this.vfxPhase === "flash") {
      // Radio static horizontal interference lines during 1-second Kaelen silhouette
      ctx.save();
      for (let i = 0; i < 24; i++) {
        const y = Math.random() * h;
        const barH = 1 + Math.random() * 3.5;
        ctx.fillStyle = Math.random() > 0.35
          ? `rgba(192, 132, 252, ${(0.08 + Math.random() * 0.22).toFixed(3)})`
          : `rgba(255, 255, 255, ${(0.06 + Math.random() * 0.16).toFixed(3)})`;
        ctx.fillRect(0, y, w, barH);
      }
      ctx.restore();
      return;
    }

    // Smooth vertical cyan holographic scan beam across the Guild Blueprint
    const scanY = ((t * 110) % (h + 160)) - 80;
    const scanGrad = ctx.createLinearGradient(0, scanY - 50, 0, scanY + 50);
    scanGrad.addColorStop(0, "rgba(56, 189, 248, 0)");
    scanGrad.addColorStop(0.5, "rgba(56, 189, 248, 0.085)");
    scanGrad.addColorStop(1, "rgba(56, 189, 248, 0)");
    ctx.fillStyle = scanGrad;
    ctx.fillRect(0, scanY - 50, w, 100);

    for (const p of this._particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.y < -10) {
        p.y = h + 10;
        p.x = Math.random() * w;
      }
      const pulse = 0.5 + 0.5 * Math.sin(t * 2.5 + p.phase);
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(125, 211, 252, ${(p.alpha * pulse).toFixed(3)})`;
      ctx.fill();
    }
  }

  _drawTerminalWireframe(ctx, w, h, dt, t) {
    // Subtle rotating precision cyan CAD compass ring aligned to the central Seal hologram
    const cx = w * 0.5;
    const cy = h * 0.39;
    const radius = Math.min(w, h) * 0.22;

    ctx.save();
    ctx.translate(cx, cy);

    ctx.rotate(t * 0.14);
    ctx.strokeStyle = "rgba(56, 189, 248, 0.22)";
    ctx.lineWidth = 1.2;
    ctx.setLineDash([8, 12]);
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.rotate(-t * 0.28);
    ctx.strokeStyle = "rgba(245, 158, 11, 0.18)";
    ctx.setLineDash([4, 14]);
    ctx.beginPath();
    ctx.arc(0, 0, radius * 1.14, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Rising holographic cyan particles
    for (const p of this._particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.y < -10) {
        p.y = h + 10;
        p.x = Math.random() * w;
      }
      const pulse = 0.45 + 0.55 * Math.sin(t * 3 + p.phase);
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(56, 189, 248, ${(p.alpha * pulse).toFixed(3)})`;
      ctx.fill();
    }
  }

  _drawAqueductMist(ctx, w, h, dt, t) {
    for (const p of this._particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.x < -12) p.x = w + 12;
      if (p.y > h + 12) { p.y = -12; p.x = Math.random() * w; }
      const shimmer = 0.45 + 0.55 * Math.sin(t * 3.2 + p.phase);
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * 1.15, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(125, 211, 252, ${(p.alpha * shimmer * 0.72).toFixed(3)})`;
      ctx.fill();
    }
  }

  _drawForgeEmbers(ctx, w, h, dt, t) {
    for (const p of this._particles) {
      p.x += (p.vx + Math.sin(t * 2 + p.phase) * 16) * dt;
      p.y += p.vy * dt;
      if (p.y < -12) { p.y = h + 12; p.x = Math.random() * w; }
      const glow = 0.55 + 0.45 * Math.sin(t * 6 + p.phase);
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(251, 146, 60, ${(p.alpha * glow).toFixed(3)})`;
      ctx.fill();
    }
  }

  _drawSkyWind(ctx, w, h, dt, t) {
    ctx.save();
    for (const p of this._particles) {
      p.x += p.vx * dt;
      p.y += Math.sin(t * 1.8 + p.phase) * 10 * dt;
      if (p.x > w + 40) { p.x = -40; p.y = Math.random() * h; }
      ctx.strokeStyle = `rgba(224, 242, 254, ${(p.alpha * 0.35).toFixed(3)})`;
      ctx.lineWidth = p.r * 0.7;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - 24 - p.r * 8, p.y);
      ctx.stroke();
    }
    ctx.restore();
  }
};
