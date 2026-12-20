/**
 * THE ARCHITECT'S SEAL: QUADRA
 * Procedural Web Audio API Synthesizer (Zero External Assets)
 */

window.Quadra = window.Quadra || {};

window.Quadra.AudioSynth = class AudioSynth {
  constructor() {
    this.enabled = true;
    this.ctx = null;
    this._lastBlipTime = 0;
    this._lastSnapTime = 0;
    this._cutsceneMaster = null;
    this._cutsceneTimers = [];
    this._cutsceneNodes = [];
    this._noiseBuffer = null;
  }

  _ensureContext() {
    if (!this.enabled) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  _getNoiseBuffer(ctx) {
    if (this._noiseBuffer && this._noiseBuffer.sampleRate === ctx.sampleRate) {
      return this._noiseBuffer;
    }
    const len = ctx.sampleRate * 3;
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    // Pink-ish noise for lush wind, rumble, and static filtering
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.06;
      b6 = white * 0.115926;
    }
    this._noiseBuffer = buffer;
    return buffer;
  }

  setEnabled(flag) {
    this.enabled = !!flag;
    if (!this.enabled) {
      this.stopCutsceneAudio(0.12);
    } else {
      this._ensureContext();
      this.playClick(620);
    }
  }

  toggle() {
    this.setEnabled(!this.enabled);
    return this.enabled;
  }

  /** Crisp hardware toggle click */
  playClick(freq = 520) {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.45, now + 0.045);
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.055);
  }

  /** Mechanical switch lock/unlock sound */
  playSwitch(isOn) {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    if (isOn) {
      osc.frequency.setValueAtTime(340, now);
      osc.frequency.exponentialRampToValueAtTime(760, now + 0.07);
    } else {
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(240, now + 0.07);
    }
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.095);
  }

  /** Subtle magnetic grid / vertex snap tick */
  playSnap() {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (now - this._lastSnapTime < 0.045) return;
    this._lastSnapTime = now;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(1180, now);
    osc.frequency.exponentialRampToValueAtTime(640, now + 0.025);
    gain.gain.setValueAtTime(0.04, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.03);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.035);
  }

  /** Master Vero typewriter dialogue synth blip */
  playTypeBlip() {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (now - this._lastBlipTime < 0.04) return;
    this._lastBlipTime = now;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    const base = 420 + Math.random() * 140;
    osc.frequency.setValueAtTime(base, now);
    gain.gain.setValueAtTime(0.022, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.028);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.032);
  }

  /** Gold invariant-locked harmonic chime */
  playInvariantLock() {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99]; // C5, E5, G5
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      const t = now + idx * 0.055;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.065, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.3);
    });
  }

  /** Emerald verification success chord */
  playSuccess() {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5]; // C5 E5 G5 C6
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      const t = now + idx * 0.075;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.08, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.48);
    });
  }

  /** Crimson error pulse */
  playError() {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [190, 155].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sawtooth";
      const t = now + idx * 0.09;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.06, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.15);
    });
  }

  /** Golden lineage energy surge */
  playEnergyPulse() {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [392.0, 493.88, 587.33, 783.99, 987.77, 1174.66];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      const t = now + idx * 0.07;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.075, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.58);
    });
  }

  // ==================== INTRO CUTSCENE PROCEDURAL SFX ENGINE ====================

  /** Fade out and cleanly dispose all active cutscene soundscape nodes & timers */
  stopCutsceneAudio(fadeSec = 0.25) {
    this._cutsceneTimers.forEach((id) => clearTimeout(id));
    this._cutsceneTimers = [];

    if (!this.ctx) {
      this._cutsceneNodes = [];
      this._cutsceneMaster = null;
      return;
    }

    const now = this.ctx.currentTime;
    const oldMaster = this._cutsceneMaster;
    const oldNodes = this._cutsceneNodes;
    this._cutsceneMaster = null;
    this._cutsceneNodes = [];

    if (oldMaster) {
      try {
        oldMaster.gain.cancelScheduledValues(now);
        oldMaster.gain.setValueAtTime(Math.max(0.0001, oldMaster.gain.value), now);
        oldMaster.gain.exponentialRampToValueAtTime(0.0001, now + Math.max(0.02, fadeSec));
      } catch (_) {}
    }

    const cleanupMs = Math.ceil((fadeSec + 0.12) * 1000);
    setTimeout(() => {
      oldNodes.forEach((node) => {
        try {
          if (typeof node.stop === "function") node.stop();
        } catch (_) {}
        try {
          if (typeof node.disconnect === "function") node.disconnect();
        } catch (_) {}
      });
      if (oldMaster) {
        try { oldMaster.disconnect(); } catch (_) {}
      }
    }, cleanupMs);
  }

  _createCutsceneMaster(ctx) {
    const master = ctx.createGain();
    master.gain.setValueAtTime(1.0, ctx.currentTime);
    master.connect(ctx.destination);
    this._cutsceneMaster = master;
    return master;
  }

  /** Smoothly duck ambient cutscene SFX while a character voice-over line speaks */
  setCutsceneDuck(isDucking) {
    if (!this.ctx || !this._cutsceneMaster) return;
    const now = this.ctx.currentTime;
    const targetGain = isDucking ? 0.54 : 0.95;
    try {
      this._cutsceneMaster.gain.cancelScheduledValues(now);
      this._cutsceneMaster.gain.setValueAtTime(this._cutsceneMaster.gain.value, now);
      this._cutsceneMaster.gain.linearRampToValueAtTime(targetGain, now + 0.25);
    } catch (_) {}
  }

  _trackCutsceneNode(node) {
    this._cutsceneNodes.push(node);
    return node;
  }

  _scheduleCutsceneTimer(fn, delayMs) {
    const id = setTimeout(fn, delayMs);
    this._cutsceneTimers.push(id);
    return id;
  }

  /** Deep resonant brass transition swell when clicking PLAY → Fade to Black */
  playPlayTransition() {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Warm golden fifth chord fading into deep mystery
    const freqs = [130.81, 196.0, 261.63, 392.0];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = idx < 2 ? "triangle" : "sine";
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.exponentialRampToValueAtTime(f * 0.96, now + 1.35);
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(1400, now);
      filter.frequency.exponentialRampToValueAtTime(240, now + 1.35);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.055 - idx * 0.008, now + 0.12);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 1.45);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 1.5);
    });
  }

  /** Subtle mechanical brass advance tick when pressing Enter */
  playCutsceneAdvance() {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [587.33, 880.0];
    notes.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      const t = now + i * 0.04;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.055, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.1);
    });
  }

  /** Clean wind-down sound when skipping cutscene */
  playCutsceneSkip() {
    this.stopCutsceneAudio(0.18);
    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(220, now + 0.22);
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.26);
  }

  /**
   * SCENE 1 SFX:
   * Soft wind, gentle ticking of distant brass gears, warm orchestral swell.
   */
  playCutsceneScene1() {
    this.stopCutsceneAudio(0.2);
    const ctx = this._ensureContext();
    if (!ctx) return;
    const master = this._createCutsceneMaster(ctx);
    const now = ctx.currentTime;

    // 1. Soft high-altitude wind bed (filtered pink noise with slow LFO sweep)
    const windSrc = this._trackCutsceneNode(ctx.createBufferSource());
    windSrc.buffer = this._getNoiseBuffer(ctx);
    windSrc.loop = true;

    const windFilter = ctx.createBiquadFilter();
    windFilter.type = "bandpass";
    windFilter.frequency.setValueAtTime(340, now);
    windFilter.Q.setValueAtTime(1.1, now);

    const windLfo = this._trackCutsceneNode(ctx.createOscillator());
    const windLfoGain = ctx.createGain();
    windLfo.frequency.setValueAtTime(0.16, now);
    windLfoGain.gain.setValueAtTime(135, now);
    windLfo.connect(windLfoGain);
    windLfoGain.connect(windFilter.frequency);

    const windGain = ctx.createGain();
    windGain.gain.setValueAtTime(0.001, now);
    windGain.gain.linearRampToValueAtTime(0.16, now + 1.8);

    windSrc.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(master);
    windSrc.start(now);
    windLfo.start(now);

    // 2. Warm orchestral swell (layered detuned Cmaj9 strings through warm LPF)
    const chord = [130.81, 196.0, 246.94, 293.66, 329.63, 392.0, 523.25];
    const orchFilter = ctx.createBiquadFilter();
    orchFilter.type = "lowpass";
    orchFilter.frequency.setValueAtTime(280, now);
    orchFilter.frequency.exponentialRampToValueAtTime(1550, now + 4.8);
    orchFilter.Q.setValueAtTime(0.7, now);

    const orchGain = ctx.createGain();
    orchGain.gain.setValueAtTime(0.0005, now);
    orchGain.gain.linearRampToValueAtTime(0.095, now + 3.6);
    orchGain.gain.linearRampToValueAtTime(0.072, now + 8.5);
    orchFilter.connect(orchGain);
    orchGain.connect(master);

    chord.forEach((freq, idx) => {
      [-3.5, 3.5].forEach((detune) => {
        const osc = this._trackCutsceneNode(ctx.createOscillator());
        const vGain = ctx.createGain();
        osc.type = idx < 2 ? "triangle" : "sawtooth";
        osc.frequency.setValueAtTime(freq, now);
        osc.detune.setValueAtTime(detune, now);
        vGain.gain.setValueAtTime(idx < 2 ? 0.22 : 0.11, now);
        osc.connect(vGain);
        vGain.connect(orchFilter);
        osc.start(now);
      });
    });

    // 3. Gentle distant ticking of brass clockwork gears
    let tickStep = 0;
    const scheduleTick = () => {
      if (this._cutsceneMaster !== master || !this.enabled) return;
      const t = ctx.currentTime;
      const isTock = tickStep % 2 === 1;
      tickStep++;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(isTock ? 1040 : 1380, t);
      osc.frequency.exponentialRampToValueAtTime(isTock ? 420 : 560, t + 0.022);
      gain.gain.setValueAtTime(0.028, t);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.032);
      osc.connect(gain);
      gain.connect(master);
      osc.start(t);
      osc.stop(t + 0.038);

      this._scheduleCutsceneTimer(scheduleTick, 640);
    };
    this._scheduleCutsceneTimer(scheduleTick, 350);
  }

  /**
   * SCENE 2 SFX:
   * Sudden deep rumble. Music cuts. Sharp crackle of violet static.
   * Plus signature "THE SKEW" dimensional sky-tear warp horn & shuddering bridge strain.
   */
  playCutsceneScene2() {
    // Hard abrupt cut of Scene 1 warm orchestral swell!
    this.stopCutsceneAudio(0.03);
    const ctx = this._ensureContext();
    if (!ctx) return;
    const master = this._createCutsceneMaster(ctx);
    const now = ctx.currentTime;

    // 1. Sudden deep seismic impact & sub-bass rumble
    const subOsc = this._trackCutsceneNode(ctx.createOscillator());
    const subGain = ctx.createGain();
    subOsc.type = "sine";
    subOsc.frequency.setValueAtTime(116, now);
    subOsc.frequency.exponentialRampToValueAtTime(31, now + 1.25);
    subGain.gain.setValueAtTime(0.34, now);
    subGain.gain.exponentialRampToValueAtTime(0.085, now + 1.6);
    subGain.gain.linearRampToValueAtTime(0.055, now + 6.5);
    subOsc.connect(subGain);
    subGain.connect(master);
    subOsc.start(now);

    // Filtered noise earthquake rumble bed
    const rumbleSrc = this._trackCutsceneNode(ctx.createBufferSource());
    rumbleSrc.buffer = this._getNoiseBuffer(ctx);
    rumbleSrc.loop = true;
    const rumbleLpf = ctx.createBiquadFilter();
    rumbleLpf.type = "lowpass";
    rumbleLpf.frequency.setValueAtTime(175, now);
    rumbleLpf.frequency.exponentialRampToValueAtTime(88, now + 2.6);
    const rumbleGain = ctx.createGain();
    rumbleGain.gain.setValueAtTime(0.38, now);
    rumbleGain.gain.exponentialRampToValueAtTime(0.14, now + 2.5);
    rumbleSrc.connect(rumbleLpf);
    rumbleLpf.connect(rumbleGain);
    rumbleGain.connect(master);
    rumbleSrc.start(now);

    // 2. SIGNATURE "THE SKEW" SKY-TEAR RIP & DIMENSIONAL WARP HORN
    // High-altitude horizon tear swoosh (sweeping bandpass shockwave)
    const tearSrc = this._trackCutsceneNode(ctx.createBufferSource());
    tearSrc.buffer = this._getNoiseBuffer(ctx);
    const tearBp = ctx.createBiquadFilter();
    tearBp.type = "bandpass";
    tearBp.frequency.setValueAtTime(5200, now);
    tearBp.frequency.exponentialRampToValueAtTime(240, now + 1.15);
    tearBp.Q.setValueAtTime(2.8, now);
    const tearGain = ctx.createGain();
    tearGain.gain.setValueAtTime(0.001, now);
    tearGain.gain.linearRampToValueAtTime(0.32, now + 0.045);
    tearGain.gain.exponentialRampToValueAtTime(0.001, now + 1.25);
    tearSrc.connect(tearBp);
    tearBp.connect(tearGain);
    tearGain.connect(master);
    tearSrc.start(now, 0, 1.35);

    // Detuned gravity-warp brass "Skew Braaam" bending downward into a dissonant tritone
    const skewFilter = ctx.createBiquadFilter();
    skewFilter.type = "lowpass";
    skewFilter.frequency.setValueAtTime(1950, now + 0.04);
    skewFilter.frequency.exponentialRampToValueAtTime(260, now + 2.4);
    skewFilter.Q.setValueAtTime(2.6, now);

    const skewGain = ctx.createGain();
    skewGain.gain.setValueAtTime(0.001, now);
    skewGain.gain.linearRampToValueAtTime(0.16, now + 0.14);
    skewGain.gain.exponentialRampToValueAtTime(0.001, now + 2.7);
    skewFilter.connect(skewGain);
    skewGain.connect(master);

    [
      { start: 73.42, end: 51.91, type: "sawtooth", detune: -7 },
      { start: 146.83, end: 103.83, type: "sawtooth", detune: 8 },
      { start: 155.56, end: 110.0, type: "triangle", detune: -12 }
    ].forEach((voice) => {
      const osc = this._trackCutsceneNode(ctx.createOscillator());
      osc.type = voice.type;
      osc.detune.setValueAtTime(voice.detune, now);
      osc.frequency.setValueAtTime(voice.start, now + 0.04);
      osc.frequency.exponentialRampToValueAtTime(voice.end, now + 2.35);
      osc.connect(skewFilter);
      osc.start(now + 0.04);
      osc.stop(now + 2.75);
    });

    // Shuddering brass & stone bridge tension strain clanks
    [0.52, 1.22].forEach((delaySec, idx) => {
      this._scheduleCutsceneTimer(() => {
        if (this._cutsceneMaster !== master || !this.enabled) return;
        const t = ctx.currentTime;
        const metalOsc = ctx.createOscillator();
        const metalMod = ctx.createOscillator();
        const modG = ctx.createGain();
        const bp = ctx.createBiquadFilter();
        const g = ctx.createGain();

        metalOsc.type = "sawtooth";
        metalOsc.frequency.setValueAtTime(idx === 0 ? 186 : 142, t);
        metalOsc.frequency.exponentialRampToValueAtTime(idx === 0 ? 124 : 96, t + 0.72);
        metalMod.frequency.setValueAtTime(idx === 0 ? 279 : 211, t);
        modG.gain.setValueAtTime(55, t);
        modG.gain.exponentialRampToValueAtTime(10, t + 0.72);

        bp.type = "bandpass";
        bp.frequency.setValueAtTime(480, t);
        bp.Q.setValueAtTime(5.0, t);

        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(0.12, t + 0.06);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.78);

        metalMod.connect(modG);
        modG.connect(metalOsc.frequency);
        metalOsc.connect(bp);
        bp.connect(g);
        g.connect(master);
        metalOsc.start(t);
        metalMod.start(t);
        metalOsc.stop(t + 0.82);
        metalMod.stop(t + 0.82);
      }, Math.round(delaySec * 1000));
    });

    // 3. Sharp crackle of violet static (initial shockwave burst + intermittent arcs)
    const triggerStaticBurst = (intensity = 1.0) => {
      if (this._cutsceneMaster !== master || !this.enabled) return;
      const t = ctx.currentTime;
      const pops = Math.floor(4 + Math.random() * 5);
      for (let i = 0; i < pops; i++) {
        const offset = i * (0.025 + Math.random() * 0.045);
        const src = ctx.createBufferSource();
        src.buffer = this._getNoiseBuffer(ctx);
        const bp = ctx.createBiquadFilter();
        bp.type = "bandpass";
        bp.frequency.setValueAtTime(2200 + Math.random() * 3600, t + offset);
        bp.Q.setValueAtTime(3.2, t + offset);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.16 * intensity, t + offset);
        g.gain.exponentialRampToValueAtTime(0.001, t + offset + 0.045);
        src.connect(bp);
        bp.connect(g);
        g.connect(master);
        src.start(t + offset, Math.random() * 1.5, 0.055);
      }

      // Electric violet zap sweep
      const zap = ctx.createOscillator();
      const zGain = ctx.createGain();
      zap.type = "sawtooth";
      zap.frequency.setValueAtTime(1850 + Math.random() * 900, t);
      zap.frequency.exponentialRampToValueAtTime(280, t + 0.11);
      zGain.gain.setValueAtTime(0.055 * intensity, t);
      zGain.gain.exponentialRampToValueAtTime(0.0008, t + 0.12);
      zap.connect(zGain);
      zGain.connect(master);
      zap.start(t);
      zap.stop(t + 0.13);
    };

    triggerStaticBurst(1.2);
    this._scheduleCutsceneTimer(() => triggerStaticBurst(0.9), 290);
    this._scheduleCutsceneTimer(() => triggerStaticBurst(0.75), 780);

    const scheduleAmbientArc = () => {
      if (this._cutsceneMaster !== master || !this.enabled) return;
      triggerStaticBurst(0.45);
      this._scheduleCutsceneTimer(scheduleAmbientArc, 1700 + Math.random() * 1800);
    };
    this._scheduleCutsceneTimer(scheduleAmbientArc, 2200);
  }

  /**
   * SCENE 2B SFX (Layered cue when advancing to Beat 2B — "Hidden Damage of The Skew"):
   * Eerie geometric warp dissonance + distant stressed steel creak + violet static flutter.
   */
  playCutsceneScene2B() {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const target = this._cutsceneMaster || this._createCutsceneMaster(ctx);
    const now = ctx.currentTime;

    // 1. Warping geometric dissonance: pure fifth slowly bending out of true alignment
    const warpA = this._trackCutsceneNode(ctx.createOscillator());
    const warpB = this._trackCutsceneNode(ctx.createOscillator());
    const warpGain = ctx.createGain();

    warpA.type = "sine";
    warpB.type = "triangle";
    warpA.frequency.setValueAtTime(293.66, now); // D4
    warpA.frequency.linearRampToValueAtTime(279.0, now + 3.2); // Slumps downward off-pitch
    warpB.frequency.setValueAtTime(440.0, now); // A4
    warpB.frequency.linearRampToValueAtTime(415.3, now + 3.2); // Warps into eerie tritone tension

    warpGain.gain.setValueAtTime(0.001, now);
    warpGain.gain.linearRampToValueAtTime(0.065, now + 0.55);
    warpGain.gain.exponentialRampToValueAtTime(0.001, now + 3.6);

    warpA.connect(warpGain);
    warpB.connect(warpGain);
    warpGain.connect(target);
    warpA.start(now);
    warpB.start(now);
    warpA.stop(now + 3.7);
    warpB.stop(now + 3.7);

    // 2. Subtle sub-harmonic dread pulse
    const pulse = this._trackCutsceneNode(ctx.createOscillator());
    const pGain = ctx.createGain();
    pulse.type = "sine";
    pulse.frequency.setValueAtTime(58, now);
    pulse.frequency.exponentialRampToValueAtTime(41, now + 1.4);
    pGain.gain.setValueAtTime(0.001, now);
    pGain.gain.linearRampToValueAtTime(0.14, now + 0.12);
    pGain.gain.exponentialRampToValueAtTime(0.001, now + 1.55);
    pulse.connect(pGain);
    pGain.connect(target);
    pulse.start(now);
    pulse.stop(now + 1.6);

    // 3. Crisp violet static crackle accent
    const src = ctx.createBufferSource();
    src.buffer = this._getNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(3200, now + 0.18);
    bp.Q.setValueAtTime(4.0, now + 0.18);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.09, now + 0.18);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
    src.connect(bp);
    bp.connect(g);
    g.connect(target);
    src.start(now + 0.18, 0.3, 0.18);
  }

  /**
   * SCENE 3 SFX:
   * Deep metallic groan. Crystal chimes fading out one by one (7 Sigils).
   */
  playCutsceneScene3() {
    this.stopCutsceneAudio(0.35);
    const ctx = this._ensureContext();
    if (!ctx) return;
    const master = this._createCutsceneMaster(ctx);
    const now = ctx.currentTime;

    // 1. Deep metallic structural groan (FM-modulated low brass/steel drone)
    const carrier = this._trackCutsceneNode(ctx.createOscillator());
    const mod = this._trackCutsceneNode(ctx.createOscillator());
    const modGain = ctx.createGain();
    const groanFilter = ctx.createBiquadFilter();
    const groanGain = ctx.createGain();

    carrier.type = "sawtooth";
    carrier.frequency.setValueAtTime(112, now);
    carrier.frequency.exponentialRampToValueAtTime(66, now + 3.4);

    mod.type = "sine";
    mod.frequency.setValueAtTime(167, now);
    mod.frequency.exponentialRampToValueAtTime(98, now + 3.4);
    modGain.gain.setValueAtTime(48, now);
    modGain.gain.exponentialRampToValueAtTime(12, now + 3.4);

    groanFilter.type = "bandpass";
    groanFilter.frequency.setValueAtTime(310, now);
    groanFilter.frequency.exponentialRampToValueAtTime(140, now + 3.6);
    groanFilter.Q.setValueAtTime(4.2, now);

    groanGain.gain.setValueAtTime(0.001, now);
    groanGain.gain.linearRampToValueAtTime(0.18, now + 0.55);
    groanGain.gain.exponentialRampToValueAtTime(0.032, now + 4.2);

    mod.connect(modGain);
    modGain.connect(carrier.frequency);
    carrier.connect(groanFilter);
    groanFilter.connect(groanGain);
    groanGain.connect(master);
    carrier.start(now);
    mod.start(now);

    // Somber sub-tone beneath the crystal tree
    const darkPad = this._trackCutsceneNode(ctx.createOscillator());
    const darkPadGain = ctx.createGain();
    darkPad.type = "triangle";
    darkPad.frequency.setValueAtTime(73.42, now); // D2
    darkPadGain.gain.setValueAtTime(0.001, now);
    darkPadGain.gain.linearRampToValueAtTime(0.07, now + 1.2);
    darkPad.connect(darkPadGain);
    darkPadGain.connect(master);
    darkPad.start(now);

    // 2. Seven luminous crystal chimes fading out one by one (representing the 7 Sigils)
    const sigilChimes = [1567.98, 1396.91, 1174.66, 1046.5, 880.0, 739.99, 587.33];
    sigilChimes.forEach((freq, idx) => {
      this._scheduleCutsceneTimer(() => {
        if (this._cutsceneMaster !== master || !this.enabled) return;
        const t = ctx.currentTime;
        const decayScale = 1 - idx * 0.1; // Gradually dims as each sigil goes dark

        // Fundamental + crystalline harmonic overtone
        [1, 2.756].forEach((ratio, hIdx) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = "sine";
          osc.frequency.setValueAtTime(freq * ratio, t);
          // Slight downward pitch wilt as the crystal dims
          osc.frequency.exponentialRampToValueAtTime(freq * ratio * 0.985, t + 1.25);
          const peak = (hIdx === 0 ? 0.075 : 0.028) * Math.max(0.28, decayScale);
          gain.gain.setValueAtTime(0.0005, t);
          gain.gain.linearRampToValueAtTime(peak, t + 0.015);
          gain.gain.exponentialRampToValueAtTime(0.0006, t + 1.35);
          osc.connect(gain);
          gain.connect(master);
          osc.start(t);
          osc.stop(t + 1.4);
        });
      }, 420 + idx * 480);
    });
  }

  /**
   * SCENE 4 SFX:
   * Phase A (0–1.05s): Brief radio static during Kaelen's 1-second silhouette flash.
   * Phase B (1.05s+): Crisp, hopeful mechanical boot-up chime as the Guild Blueprint appears.
   */
  playCutsceneScene4() {
    this.stopCutsceneAudio(0.25);
    const ctx = this._ensureContext();
    if (!ctx) return;
    const master = this._createCutsceneMaster(ctx);
    const now = ctx.currentTime;

    // Phase A: Brief radio static + ominous pulse (1.05 seconds)
    const radioSrc = this._trackCutsceneNode(ctx.createBufferSource());
    radioSrc.buffer = this._getNoiseBuffer(ctx);
    const radioBp = ctx.createBiquadFilter();
    radioBp.type = "bandpass";
    radioBp.frequency.setValueAtTime(1850, now);
    radioBp.Q.setValueAtTime(2.6, now);
    const radioGain = ctx.createGain();
    radioGain.gain.setValueAtTime(0.001, now);
    radioGain.gain.linearRampToValueAtTime(0.18, now + 0.05);
    radioGain.gain.setValueAtTime(0.14, now + 0.85);
    radioGain.gain.exponentialRampToValueAtTime(0.001, now + 1.06);
    radioSrc.connect(radioBp);
    radioBp.connect(radioGain);
    radioGain.connect(master);
    radioSrc.start(now, 0, 1.1);

    // Low tense whisper-pulse under Kaelen silhouette
    const tenseOsc = this._trackCutsceneNode(ctx.createOscillator());
    const tenseGain = ctx.createGain();
    tenseOsc.type = "sawtooth";
    tenseOsc.frequency.setValueAtTime(92, now);
    tenseGain.gain.setValueAtTime(0.04, now);
    tenseGain.gain.exponentialRampToValueAtTime(0.0008, now + 1.05);
    tenseOsc.connect(tenseGain);
    tenseGain.connect(master);
    tenseOsc.start(now);
    tenseOsc.stop(now + 1.08);

    // Phase B: Crisp, hopeful mechanical boot-up chime at 1.08s
    this._scheduleCutsceneTimer(() => {
      if (this._cutsceneMaster !== master || !this.enabled) return;
      const t = ctx.currentTime;

      // Mechanical relay snap
      const snap = ctx.createOscillator();
      const snapGain = ctx.createGain();
      snap.type = "triangle";
      snap.frequency.setValueAtTime(980, t);
      snap.frequency.exponentialRampToValueAtTime(420, t + 0.04);
      snapGain.gain.setValueAtTime(0.09, t);
      snapGain.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
      snap.connect(snapGain);
      snapGain.connect(master);
      snap.start(t);
      snap.stop(t + 0.055);

      // Rising hopeful Guild arpeggio (D major 9)
      const notes = [293.66, 369.99, 440.0, 587.33, 659.25, 880.0];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = idx < 3 ? "triangle" : "sine";
        const nt = t + 0.06 + idx * 0.085;
        osc.frequency.setValueAtTime(freq, nt);
        gain.gain.setValueAtTime(0.001, nt);
        gain.gain.linearRampToValueAtTime(0.075, nt + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, nt + 0.72);
        osc.connect(gain);
        gain.connect(master);
        osc.start(nt);
        osc.stop(nt + 0.76);
      });

      // Soft warm blueprint harmonic hum bed
      [146.83, 220.0, 293.66].forEach((freq) => {
        const pad = this._trackCutsceneNode(ctx.createOscillator());
        const pGain = ctx.createGain();
        pad.type = "sine";
        pad.frequency.setValueAtTime(freq, t + 0.15);
        pGain.gain.setValueAtTime(0.0005, t + 0.15);
        pGain.gain.linearRampToValueAtTime(0.026, t + 1.1);
        pad.connect(pGain);
        pGain.connect(master);
        pad.start(t + 0.15);
      });
    }, 1080);
  }

  /** Confident Guild Terminal crystalline chord (A major) */
  playVictoryFanfare() {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Triumphant brass & crystal fanfare arpeggio (D major -> A -> D5 -> F#5 -> A5 -> D6)
    const fanfare = [
      { f: 293.66, t: 0.0, d: 0.9, v: 0.075 },
      { f: 440.0, t: 0.12, d: 0.9, v: 0.075 },
      { f: 587.33, t: 0.24, d: 1.1, v: 0.08 },
      { f: 739.99, t: 0.38, d: 1.2, v: 0.085 },
      { f: 880.0, t: 0.52, d: 1.5, v: 0.085 },
      { f: 1174.66, t: 0.7, d: 2.2, v: 0.075 }
    ];
    fanfare.forEach((n) => {
      const osc = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const lpf = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = "triangle";
      osc2.type = "sine";
      osc.frequency.setValueAtTime(n.f, now + n.t);
      osc2.frequency.setValueAtTime(n.f * 2, now + n.t);
      lpf.type = "lowpass";
      lpf.frequency.setValueAtTime(2400, now + n.t);
      g.gain.setValueAtTime(0.001, now + n.t);
      g.gain.linearRampToValueAtTime(n.v, now + n.t + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0008, now + n.t + n.d);
      osc.connect(lpf);
      osc2.connect(lpf);
      lpf.connect(g);
      g.connect(ctx.destination);
      osc.start(now + n.t);
      osc2.start(now + n.t);
      osc.stop(now + n.t + n.d + 0.05);
      osc2.stop(now + n.t + n.d + 0.05);
    });
  }

  /**
   * SCENE 5 SFX:
   * Crisp holographic lock-in sound (Guild Terminal wireframe).
   */
  playCutsceneScene5() {
    this.stopCutsceneAudio(0.28);
    const ctx = this._ensureContext();
    if (!ctx) return;
    const master = this._createCutsceneMaster(ctx);
    const now = ctx.currentTime;

    // 1. Rapid precision cyan telemetry sweep
    const sweep = ctx.createOscillator();
    const sweepGain = ctx.createGain();
    sweep.type = "sine";
    sweep.frequency.setValueAtTime(320, now);
    sweep.frequency.exponentialRampToValueAtTime(1480, now + 0.24);
    sweepGain.gain.setValueAtTime(0.001, now);
    sweepGain.gain.linearRampToValueAtTime(0.07, now + 0.04);
    sweepGain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    sweep.connect(sweepGain);
    sweepGain.connect(master);
    sweep.start(now);
    sweep.stop(now + 0.3);

    // 2. Double crisp holographic lock-in clicks + resonant chord
    [0.22, 0.34].forEach((offset, idx) => {
      const click = ctx.createOscillator();
      const cGain = ctx.createGain();
      click.type = "triangle";
      click.frequency.setValueAtTime(idx === 0 ? 1120 : 1560, now + offset);
      click.frequency.exponentialRampToValueAtTime(640, now + offset + 0.045);
      cGain.gain.setValueAtTime(0.09, now + offset);
      cGain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.06);
      click.connect(cGain);
      cGain.connect(master);
      click.start(now + offset);
      click.stop(now + offset + 0.07);
    });

    // Confident Guild Terminal crystalline chord (A major)
    const lockChord = [220.0, 329.63, 440.0, 554.37, 659.25];
    lockChord.forEach((freq, idx) => {
      const osc = this._trackCutsceneNode(ctx.createOscillator());
      const gain = ctx.createGain();
      osc.type = idx < 2 ? "triangle" : "sine";
      const t = now + 0.34 + idx * 0.03;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(idx < 2 ? 0.042 : 0.032, t + 0.08);
      gain.gain.exponentialRampToValueAtTime(idx < 2 ? 0.018 : 0.008, t + 2.2);
      osc.connect(gain);
      gain.connect(master);
      osc.start(t);
    });
  }
};
