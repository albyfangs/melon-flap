/**
 * Melon Flap: Cloud Hop — Procedural Web Audio Synthesizer & BGM Engine (v3.1)
 * Includes zero-latency arcade SFX plus an original looping background track:
 *   "Not so far away" (inspired by the floating sky-city of Gonryun)
 *   86 BPM | 4/4 | G Major / E Minor pentatonic
 *   Layered Guzheng/Pipa plucks, breathy Dizi flute lead, warm sky piano pad,
 *   and delicate woodblock/shaker percussion with smooth fade & tab-visibility handling.
 */
(function (global) {
  'use strict';

  var MelonFlap = (global.MelonFlap = global.MelonFlap || {});

  // Exact equal-tempered frequencies (Hz) for G Major / E Minor floating-city arrangement
  var NOTE = {
    E2: 82.41,  FS2: 92.50, G2: 98.00,  A2: 110.00, B2: 123.47,
    C3: 130.81, D3: 146.83, E3: 164.81, FS3: 185.00, G3: 196.00, A3: 220.00, B3: 246.94,
    C4: 261.63, D4: 293.66, E4: 329.63, FS4: 369.99, G4: 392.00, A4: 440.00, B4: 493.88,
    C5: 523.25, D5: 587.33, E5: 659.25, FS5: 739.99, G5: 783.99, A5: 880.00, B5: 987.77,
    D6: 1174.66
  };

  // 8-bar harmonic progression (16th-note resolution: 8 bars x 16 steps = 128 steps per loop)
  // Serene floating sky-city cadence: Gmaj7 -> D/F# -> Em7 -> Bm7 -> Cmaj7 -> G/B -> Am7 -> D7sus4
  var CHORDS = [
    { bass: NOTE.G2,  pad: [NOTE.G3, NOTE.B3, NOTE.D4, NOTE.FS4], arp: [NOTE.G4, NOTE.B4, NOTE.D5, NOTE.A4, NOTE.G4, NOTE.D5, NOTE.B4, NOTE.A4] },
    { bass: NOTE.FS2, pad: [NOTE.FS3, NOTE.A3, NOTE.D4, NOTE.FS4], arp: [NOTE.D4, NOTE.A4, NOTE.D5, NOTE.FS5, NOTE.D5, NOTE.A4, NOTE.FS4, NOTE.A4] },
    { bass: NOTE.E2,  pad: [NOTE.E3, NOTE.G3, NOTE.B3, NOTE.D4],  arp: [NOTE.E4, NOTE.G4, NOTE.B4, NOTE.D5, NOTE.E5, NOTE.B4, NOTE.G4, NOTE.B4] },
    { bass: NOTE.B2,  pad: [NOTE.B3, NOTE.D4, NOTE.FS4, NOTE.A4], arp: [NOTE.B4, NOTE.D5, NOTE.FS5, NOTE.D5, NOTE.A4, NOTE.FS4, NOTE.D4, NOTE.A4] },
    { bass: NOTE.C3,  pad: [NOTE.C3, NOTE.E3, NOTE.G3, NOTE.B3],  arp: [NOTE.C4, NOTE.G4, NOTE.B4, NOTE.E5, NOTE.D5, NOTE.B4, NOTE.G4, NOTE.E4] },
    { bass: NOTE.B2,  pad: [NOTE.B3, NOTE.D4, NOTE.G4, NOTE.B4],  arp: [NOTE.G4, NOTE.B4, NOTE.D5, NOTE.G5, NOTE.D5, NOTE.B4, NOTE.G4, NOTE.D4] },
    { bass: NOTE.A2,  pad: [NOTE.A3, NOTE.C4, NOTE.E4, NOTE.G4],  arp: [NOTE.A4, NOTE.C5, NOTE.E5, NOTE.G5, NOTE.E5, NOTE.C5, NOTE.A4, NOTE.E4] },
    { bass: NOTE.D3,  pad: [NOTE.D3, NOTE.G3, NOTE.A3, NOTE.D4],  arp: [NOTE.D4, NOTE.A4, NOTE.D5, NOTE.E5, NOTE.FS5, NOTE.D5, NOTE.A4, NOTE.FS4] }
  ];

  // Expressive Dizi bamboo-flute melody (step index 0..127 -> [freq, durationInSteps, velocity])
  // Original pentatonic sky-temple theme inspired by Gonryun's gentle floating atmosphere
  var FLUTE_EVENTS = {
    // Bar 1 (Gmaj7)
    0:   [NOTE.D5, 6, 0.90],
    6:   [NOTE.E5, 2, 0.80],
    8:   [NOTE.G5, 4, 0.95],
    12:  [NOTE.E5, 4, 0.85],
    // Bar 2 (D/F#)
    16:  [NOTE.D5, 6, 0.88],
    22:  [NOTE.B4, 2, 0.78],
    24:  [NOTE.A4, 8, 0.85],
    // Bar 3 (Em7)
    32:  [NOTE.B4, 6, 0.90],
    38:  [NOTE.D5, 2, 0.82],
    40:  [NOTE.E5, 4, 0.92],
    44:  [NOTE.G5, 4, 0.96],
    // Bar 4 (Bm7)
    48:  [NOTE.FS5, 6, 0.90],
    54:  [NOTE.E5, 2, 0.82],
    56:  [NOTE.D5, 8, 0.86],
    // Bar 5 (Cmaj7)
    64:  [NOTE.E5, 6, 0.92],
    70:  [NOTE.G5, 2, 0.86],
    72:  [NOTE.A5, 4, 0.98],
    76:  [NOTE.G5, 4, 0.90],
    // Bar 6 (G/B)
    80:  [NOTE.D5, 6, 0.88],
    86:  [NOTE.E5, 2, 0.82],
    88:  [NOTE.B4, 6, 0.84],
    94:  [NOTE.D5, 2, 0.76],
    // Bar 7 (Am7)
    96:  [NOTE.E5, 4, 0.90],
    100: [NOTE.D5, 4, 0.84],
    104: [NOTE.B4, 4, 0.82],
    108: [NOTE.A4, 4, 0.80],
    // Bar 8 (D7sus4 -> gentle lift back to G)
    112: [NOTE.G4, 4, 0.82],
    116: [NOTE.A4, 4, 0.86],
    120: [NOTE.B4, 4, 0.88],
    124: [NOTE.D5, 4, 0.84]
  };

  var BGM_BPM = 86;
  var STEP_SECONDS = 60 / BGM_BPM / 4; // 16th note (~0.1744s)
  var TOTAL_STEPS = 128;
  var LOOKAHEAD_SECONDS = 0.14;
  var SCHEDULER_MS = 45;

  function SoundEngine() {
    this.ctx = null;
    this.muted = false;
    this.sfxEnabled = true;
    this.musicEnabled = true;
    this.unlocked = false;

    // BGM nodes & lookahead scheduler state
    this.bgmMaster = null;
    this.bgmDelay = null;
    this.bgmDelayFeedback = null;
    this.noiseBuffer = null;
    this.bgmPlaying = false;
    this.bgmSuspendedByTab = false;
    this.schedulerId = null;
    this.nextStepTime = 0;
    this.currentStep = 0;
  }

  SoundEngine.prototype.setMuted = function (muted) {
    this.muted = !!muted;
    this._syncBgmPlayback();
  };

  SoundEngine.prototype.isMuted = function () {
    return this.muted;
  };

  SoundEngine.prototype.setSfxEnabled = function (enabled) {
    this.sfxEnabled = !!enabled;
  };

  SoundEngine.prototype.isSfxEnabled = function () {
    return this.sfxEnabled;
  };

  SoundEngine.prototype.setMusicEnabled = function (enabled) {
    this.musicEnabled = !!enabled;
    this._syncBgmPlayback();
  };

  SoundEngine.prototype.isMusicEnabled = function () {
    return this.musicEnabled;
  };

  SoundEngine.prototype.setTabHidden = function (hidden) {
    this.bgmSuspendedByTab = !!hidden;
    this._syncBgmPlayback();
  };

  SoundEngine.prototype.unlock = function () {
    try {
      var AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return;
      if (!this.ctx) {
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
      if (!this.unlocked && this.ctx) {
        var buffer = this.ctx.createBuffer(1, 1, 22050);
        var source = this.ctx.createBufferSource();
        source.buffer = buffer;
        source.connect(this.ctx.destination);
        source.start(0);
        this.unlocked = true;
      }
      this._ensureBgmBus();
      this._syncBgmPlayback();
    } catch (_err) {
      // AudioContext unavailable or blocked
    }
  };

  SoundEngine.prototype._ensureCtx = function () {
    if (!this.ctx) {
      this.unlock();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      try {
        this.ctx.resume();
      } catch (_e) {
        return null;
      }
    }
    return this.ctx;
  };

  SoundEngine.prototype._ensureSfxCtx = function () {
    if (this.muted || !this.sfxEnabled) return null;
    return this._ensureCtx();
  };

  SoundEngine.prototype._ensureBgmBus = function () {
    if (!this.ctx || this.bgmMaster) return;

    var ctx = this.ctx;
    var master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, ctx.currentTime);
    master.connect(ctx.destination);

    // Subtle floating-city temple echo delay
    var delay = ctx.createDelay(0.6);
    delay.delayTime.setValueAtTime(STEP_SECONDS * 3, ctx.currentTime); // Dotted-eighth airy echo
    var feedback = ctx.createGain();
    feedback.gain.setValueAtTime(0.24, ctx.currentTime);
    var delayFilter = ctx.createBiquadFilter();
    delayFilter.type = 'lowpass';
    delayFilter.frequency.setValueAtTime(2200, ctx.currentTime);
    var wetGain = ctx.createGain();
    wetGain.gain.setValueAtTime(0.22, ctx.currentTime);

    delay.connect(delayFilter);
    delayFilter.connect(feedback);
    feedback.connect(delay);
    delayFilter.connect(wetGain);
    wetGain.connect(master);

    // Pre-generate tiny white noise buffer for gentle bamboo shaker percussion
    var len = Math.floor(ctx.sampleRate * 0.08);
    var nBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    var data = nBuf.getChannelData(0);
    for (var i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    this.bgmMaster = master;
    this.bgmDelay = delay;
    this.bgmDelayFeedback = feedback;
    this.noiseBuffer = nBuf;
  };

  SoundEngine.prototype._syncBgmPlayback = function () {
    var shouldPlay = this.unlocked && !this.muted && this.musicEnabled && !this.bgmSuspendedByTab;
    if (shouldPlay) {
      this._startBgm();
    } else {
      this._stopBgm();
    }
  };

  SoundEngine.prototype._startBgm = function () {
    if (this.bgmPlaying) return;
    var ctx = this._ensureCtx();
    if (!ctx) return;
    this._ensureBgmBus();

    var now = ctx.currentTime;
    this.bgmMaster.gain.cancelScheduledValues(now);
    this.bgmMaster.gain.setValueAtTime(Math.max(0.0001, this.bgmMaster.gain.value), now);
    this.bgmMaster.gain.linearRampToValueAtTime(0.24, now + 0.35);

    this.bgmPlaying = true;
    this.nextStepTime = now + 0.06;

    var self = this;
    clearInterval(this.schedulerId);
    this.schedulerId = setInterval(function () {
      self._scheduleBgmLoop();
    }, SCHEDULER_MS);
    this._scheduleBgmLoop();
  };

  SoundEngine.prototype._stopBgm = function () {
    if (this.schedulerId) {
      clearInterval(this.schedulerId);
      this.schedulerId = null;
    }
    if (this.bgmPlaying && this.ctx && this.bgmMaster) {
      var now = this.ctx.currentTime;
      this.bgmMaster.gain.cancelScheduledValues(now);
      this.bgmMaster.gain.setValueAtTime(Math.max(0.0001, this.bgmMaster.gain.value), now);
      this.bgmMaster.gain.linearRampToValueAtTime(0.0001, now + 0.18);
    }
    this.bgmPlaying = false;
  };

  SoundEngine.prototype.destroy = function () {
    this._stopBgm();
    if (this.ctx && typeof this.ctx.close === 'function') {
      try {
        this.ctx.close();
      } catch (_e) {
        // Ignore close error
      }
    }
  };

  // =========================================================================
  // "NOT SO FAR AWAY" — GONRYUN-INSPIRED PROCEDURAL BGM SCHEDULER
  // =========================================================================

  SoundEngine.prototype._scheduleBgmLoop = function () {
    if (!this.bgmPlaying || !this.ctx || this.ctx.state !== 'running') return;
    var horizon = this.ctx.currentTime + LOOKAHEAD_SECONDS;

    while (this.nextStepTime < horizon) {
      this._scheduleStep(this.currentStep, this.nextStepTime);
      this.nextStepTime += STEP_SECONDS;
      this.currentStep = (this.currentStep + 1) % TOTAL_STEPS;
    }
  };

  SoundEngine.prototype._scheduleStep = function (step, time) {
    var bar = Math.floor(step / 16);
    var beatStep = step % 16;
    var chord = CHORDS[bar];

    // 1. Warm Sky Piano / Pad Chord on beat 1 of each bar
    if (beatStep === 0) {
      this._playPadChord(chord.pad, time, STEP_SECONDS * 15.5);
      this._playSoftBass(chord.bass, time, STEP_SECONDS * 7.2);
    } else if (beatStep === 8) {
      this._playSoftBass(chord.bass, time, STEP_SECONDS * 6.5);
    }

    // 2. Guzheng / Pipa plucked pentatonic arpeggio on eighth notes
    if (beatStep % 2 === 0) {
      var arpIdx = beatStep / 2;
      var arpNote = chord.arp[arpIdx % chord.arp.length];
      var accent = (beatStep === 0 || beatStep === 6 || beatStep === 10) ? 1.0 : 0.68;
      this._playGuzhengPluck(arpNote, time, accent);
    }

    // 3. Expressive Dizi Bamboo Flute Melody
    var fluteEv = FLUTE_EVENTS[step];
    if (fluteEv) {
      this._playDiziFlute(fluteEv[0], time, fluteEv[1] * STEP_SECONDS, fluteEv[2]);
    }

    // 4. Delicate East-Asian Woodblock + Airy Shaker groove
    if (beatStep === 4 || beatStep === 12) {
      this._playWoodblock(time, beatStep === 4 ? 760 : 920);
    } else if (beatStep === 14) {
      this._playWoodblock(time, 640);
    }

    if (beatStep % 2 === 0) {
      this._playShaker(time, beatStep % 4 === 2 ? 0.055 : 0.028);
    }
  };

  SoundEngine.prototype._playGuzhengPluck = function (freq, time, velocity) {
    var ctx = this.ctx;
    var osc = ctx.createOscillator();
    var overtone = ctx.createOscillator();
    var filter = ctx.createBiquadFilter();
    var gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, time);
    overtone.type = 'sine';
    overtone.frequency.setValueAtTime(freq * 2, time);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(3400, time);
    filter.frequency.exponentialRampToValueAtTime(680, time + 0.55);

    var peak = 0.19 * (velocity || 1);
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peak, time + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.72);

    var overGain = ctx.createGain();
    overGain.gain.setValueAtTime(0.28, time);

    osc.connect(filter);
    overtone.connect(overGain);
    overGain.connect(filter);
    filter.connect(gain);
    gain.connect(this.bgmMaster);
    gain.connect(this.bgmDelay);

    osc.start(time);
    overtone.start(time);
    osc.stop(time + 0.76);
    overtone.stop(time + 0.76);
  };

  SoundEngine.prototype._playDiziFlute = function (freq, time, duration, velocity) {
    var ctx = this.ctx;
    var osc = ctx.createOscillator();
    var harmonic = ctx.createOscillator();
    var vibrato = ctx.createOscillator();
    var vibGain = ctx.createGain();
    var filter = ctx.createBiquadFilter();
    var gain = ctx.createGain();

    osc.type = 'sine';
    // Gentle grace slide into pitch like a real bamboo flute
    osc.frequency.setValueAtTime(freq * 0.988, time);
    osc.frequency.exponentialRampToValueAtTime(freq, time + 0.055);

    harmonic.type = 'triangle';
    harmonic.frequency.setValueAtTime(freq * 2, time);

    // Subtle expressive vibrato blooming after note attack
    vibrato.type = 'sine';
    vibrato.frequency.setValueAtTime(5.1, time);
    vibGain.gain.setValueAtTime(0.0, time);
    vibGain.gain.linearRampToValueAtTime(freq * 0.008, time + 0.22);
    vibrato.connect(vibGain);
    vibGain.connect(osc.frequency);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2600, time);

    var peak = 0.24 * (velocity || 0.9);
    var release = Math.min(0.22, duration * 0.35);
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peak, time + 0.075);
    gain.gain.setValueAtTime(peak * 0.86, time + Math.max(0.08, duration - release));
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration + 0.06);

    var hGain = ctx.createGain();
    hGain.gain.setValueAtTime(0.11, time);

    osc.connect(filter);
    harmonic.connect(hGain);
    hGain.connect(filter);
    filter.connect(gain);
    gain.connect(this.bgmMaster);
    gain.connect(this.bgmDelay);

    osc.start(time);
    harmonic.start(time);
    vibrato.start(time);
    osc.stop(time + duration + 0.09);
    harmonic.stop(time + duration + 0.09);
    vibrato.stop(time + duration + 0.09);
  };

  SoundEngine.prototype._playPadChord = function (notes, time, duration) {
    var ctx = this.ctx;
    var chordGain = ctx.createGain();
    chordGain.gain.setValueAtTime(0.0001, time);
    chordGain.gain.linearRampToValueAtTime(0.07, time + 0.28);
    chordGain.gain.setValueAtTime(0.055, time + duration - 0.4);
    chordGain.gain.exponentialRampToValueAtTime(0.0001, time + duration + 0.1);
    chordGain.connect(this.bgmMaster);

    for (var i = 0; i < notes.length; i++) {
      var osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(notes[i], time);
      osc.connect(chordGain);
      osc.start(time);
      osc.stop(time + duration + 0.14);
    }
  };

  SoundEngine.prototype._playSoftBass = function (freq, time, duration) {
    var ctx = this.ctx;
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, time);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(0.22, time + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    osc.connect(gain);
    gain.connect(this.bgmMaster);
    osc.start(time);
    osc.stop(time + duration + 0.04);
  };

  SoundEngine.prototype._playWoodblock = function (time, pitch) {
    var ctx = this.ctx;
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(pitch, time);
    osc.frequency.exponentialRampToValueAtTime(pitch * 0.72, time + 0.045);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(0.09, time + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.065);

    osc.connect(gain);
    gain.connect(this.bgmMaster);
    osc.start(time);
    osc.stop(time + 0.075);
  };

  SoundEngine.prototype._playShaker = function (time, volume) {
    if (!this.noiseBuffer) return;
    var ctx = this.ctx;
    var src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    var hp = ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.setValueAtTime(6200, time);
    hp.Q.setValueAtTime(1.4, time);

    var gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(volume || 0.03, time + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.055);

    src.connect(hp);
    hp.connect(gain);
    gain.connect(this.bgmMaster);
    src.start(time);
    src.stop(time + 0.065);
  };

  // =========================================================================
  // ARCADE SOUND EFFECTS (SFX)
  // =========================================================================

  SoundEngine.prototype.playFlap = function () {
    var ctx = this._ensureSfxCtx();
    if (!ctx) return;

    var now = ctx.currentTime;
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.085);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.16, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.12);

    var osc2 = ctx.createOscillator();
    var gain2 = ctx.createGain();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(420, now);
    osc2.frequency.exponentialRampToValueAtTime(760, now + 0.06);
    gain2.gain.setValueAtTime(0.06, now);
    gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    osc2.connect(gain2);
    gain2.connect(ctx.destination);
    osc2.start(now);
    osc2.stop(now + 0.08);
  };

  SoundEngine.prototype.playScore = function (streak) {
    var ctx = this._ensureSfxCtx();
    if (!ctx) return;

    var now = ctx.currentTime;
    var semitoneBoost = Math.min(streak || 0, 8);
    var baseFreq = 587.33 * Math.pow(2, semitoneBoost / 12);

    var notes = [baseFreq, baseFreq * 1.25];
    for (var i = 0; i < notes.length; i++) {
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      var start = now + i * 0.055;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(notes[i], start);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.15, start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.18);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.2);
    }
  };

  SoundEngine.prototype.playStar = function () {
    var ctx = this._ensureSfxCtx();
    if (!ctx) return;

    var now = ctx.currentTime;
    var freqs = [784, 987.77, 1174.66, 1567.98];
    for (var i = 0; i < freqs.length; i++) {
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      var start = now + i * 0.042;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freqs[i], start);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.12, start + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.16);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.18);
    }
  };

  SoundEngine.prototype.playLevelUp = function () {
    var ctx = this._ensureSfxCtx();
    if (!ctx) return;

    var now = ctx.currentTime;
    var notes = [523.25, 659.25, 783.99, 1046.5];
    for (var i = 0; i < notes.length; i++) {
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      var start = now + i * 0.09;
      var dur = i === notes.length - 1 ? 0.42 : 0.16;

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(notes[i], start);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.18, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + dur);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + dur + 0.02);
    }
  };

  SoundEngine.prototype.playVictory = function () {
    var ctx = this._ensureSfxCtx();
    if (!ctx) return;

    var now = ctx.currentTime;
    var sequence = [
      { f: 523.25, t: 0.00, d: 0.14 },
      { f: 659.25, t: 0.10, d: 0.14 },
      { f: 783.99, t: 0.20, d: 0.14 },
      { f: 1046.5, t: 0.30, d: 0.24 },
      { f: 987.77, t: 0.46, d: 0.12 },
      { f: 1046.5, t: 0.58, d: 0.55 }
    ];

    for (var i = 0; i < sequence.length; i++) {
      var item = sequence[i];
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      var start = now + item.t;

      osc.type = i === sequence.length - 1 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(item.f, start);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.18, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + item.d);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + item.d + 0.04);
    }
  };

  SoundEngine.prototype.playHit = function () {
    var ctx = this._ensureSfxCtx();
    if (!ctx) return;

    var now = ctx.currentTime;
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(62, now + 0.24);

    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.28);

    var thump = ctx.createOscillator();
    var tGain = ctx.createGain();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(135, now);
    thump.frequency.exponentialRampToValueAtTime(42, now + 0.16);
    tGain.gain.setValueAtTime(0.22, now);
    tGain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    thump.connect(tGain);
    tGain.connect(ctx.destination);
    thump.start(now);
    thump.stop(now + 0.2);
  };

  SoundEngine.prototype.playClick = function () {
    var ctx = this._ensureSfxCtx();
    if (!ctx) return;

    var now = ctx.currentTime;
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.exponentialRampToValueAtTime(860, now + 0.04);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.06);
  };

  MelonFlap.SoundEngine = SoundEngine;
})(window);
