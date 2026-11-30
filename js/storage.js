/**
 * Melon Flap: Cloud Hop — Safe Persistent Storage (v3.1)
 * Persists game username, high score, highest level (1..288),
 * best streak, crowns, SFX, BGM, haptics, and motion settings with safe fallback.
 */
(function (global) {
  'use strict';

  var MelonFlap = (global.MelonFlap = global.MelonFlap || {});

  var DEFAULT_STATS = {
    playerName: 'MELON_PRO',
    bestScore: 0,
    bestGates: 0,
    bestStreak: 0,
    highestLevel: 1,
    victories: 0,
    muted: false,
    sfxEnabled: true,
    musicEnabled: true,
    haptics: true,
    reducedMotion: null
  };

  function sanitizeName(raw) {
    var clean = String(raw || '')
      .toUpperCase()
      .replace(/[^A-Z0-9_\- ]/g, '')
      .trim()
      .slice(0, 14);
    return clean || 'MELON_PRO';
  }

  function StorageManager(key) {
    this.key = key || MelonFlap.CONFIG.STORAGE_KEY;
    this.memory = clone(DEFAULT_STATS);
    this.data = this._load();
  }

  StorageManager.prototype._load = function () {
    try {
      var raw = global.localStorage.getItem(this.key);
      if (!raw) return clone(DEFAULT_STATS);
      var parsed = JSON.parse(raw);
      return {
        playerName: sanitizeName(parsed.playerName),
        bestScore: Number(parsed.bestScore) || 0,
        bestGates: Number(parsed.bestGates) || 0,
        bestStreak: Number(parsed.bestStreak) || 0,
        highestLevel: Math.min(MelonFlap.CONFIG.MAX_LEVELS, Math.max(1, Number(parsed.highestLevel) || 1)),
        victories: Number(parsed.victories) || 0,
        muted: Boolean(parsed.muted),
        sfxEnabled: parsed.sfxEnabled === undefined ? true : Boolean(parsed.sfxEnabled),
        musicEnabled: parsed.musicEnabled === undefined ? true : Boolean(parsed.musicEnabled),
        haptics: parsed.haptics === undefined ? true : Boolean(parsed.haptics),
        reducedMotion: typeof parsed.reducedMotion === 'boolean' ? parsed.reducedMotion : null
      };
    } catch (_err) {
      return clone(this.memory);
    }
  };

  StorageManager.prototype._save = function () {
    this.memory = clone(this.data);
    try {
      global.localStorage.setItem(this.key, JSON.stringify(this.data));
    } catch (_err) {
      // Ignore storage quota or sandbox restrictions
    }
  };

  StorageManager.prototype.getStats = function () {
    return clone(this.data);
  };

  StorageManager.prototype.setPlayerName = function (name) {
    this.data.playerName = sanitizeName(name);
    this._save();
    return this.data.playerName;
  };

  StorageManager.prototype.setMuted = function (muted) {
    this.data.muted = Boolean(muted);
    this._save();
  };

  StorageManager.prototype.setSfxEnabled = function (enabled) {
    this.data.sfxEnabled = Boolean(enabled);
    this._save();
  };

  StorageManager.prototype.setMusicEnabled = function (enabled) {
    this.data.musicEnabled = Boolean(enabled);
    this._save();
  };

  StorageManager.prototype.setHaptics = function (enabled) {
    this.data.haptics = Boolean(enabled);
    this._save();
  };

  StorageManager.prototype.setReducedMotion = function (enabled) {
    this.data.reducedMotion = Boolean(enabled);
    this._save();
  };

  StorageManager.prototype.recordRun = function (run) {
    var isNewBest = false;
    if (run.score > this.data.bestScore) {
      this.data.bestScore = run.score;
      isNewBest = true;
    }
    if (run.totalGates > this.data.bestGates) {
      this.data.bestGates = run.totalGates;
    }
    if (run.bestStreak > this.data.bestStreak) {
      this.data.bestStreak = run.bestStreak;
    }
    if (run.level > this.data.highestLevel) {
      this.data.highestLevel = Math.min(MelonFlap.CONFIG.MAX_LEVELS, run.level);
    }
    if (run.victory) {
      this.data.victories += 1;
    }
    this._save();
    return {
      isNewBest: isNewBest,
      stats: this.getStats()
    };
  };

  function clone(obj) {
    var out = {};
    for (var k in obj) {
      if (Object.prototype.hasOwnProperty.call(obj, k)) {
        out[k] = obj[k];
      }
    }
    return out;
  }

  MelonFlap.sanitizeName = sanitizeName;
  MelonFlap.StorageManager = StorageManager;
})(window);
