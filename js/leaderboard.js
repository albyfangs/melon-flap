/**
 * Melon Flap: Cloud Hop — Persistent Database Leaderboard Client (v3.0)
 * Saves EVERY completed player run and full result-page stats to a real
 * relational database (SQLite via server.py, MySQL via WordPress REST API,
 * or custom API endpoint) with seamless localStorage offline preservation.
 */
(function (global) {
  'use strict';

  var MelonFlap = (global.MelonFlap = global.MelonFlap || {});

  var MAX_TOP_ENTRIES = 100;

  function sortRuns(list) {
    var copy = list.slice();
    copy.sort(function (a, b) {
      if (b.score !== a.score) return b.score - a.score;
      if (b.level !== a.level) return b.level - a.level;
      if (b.gates !== a.gates) return b.gates - a.gates;
      var ta = a.createdAt || '';
      var tb = b.createdAt || '';
      if (ta < tb) return -1;
      if (ta > tb) return 1;
      return 0;
    });
    return copy;
  }

  function detectDefaultApiUrl() {
    try {
      var proto = global.location && global.location.protocol;
      if (proto === 'http:' || proto === 'https:') {
        return '/api/leaderboard';
      }
    } catch (_e) {
      // file:// or restricted context
    }
    return '';
  }

  function LeaderboardManager(options) {
    var opts = options || {};
    this.storageKey = opts.storageKey || MelonFlap.CONFIG.LEADERBOARD_STORAGE_KEY;
    this.apiUrl = (opts.apiUrl && String(opts.apiUrl).trim()) || detectDefaultApiUrl();
    this.wpNonce = opts.wpNonce || '';
    this.onChange = typeof opts.onChange === 'function' ? opts.onChange : null;

    this.localRuns = this._loadLocalRuns();
    this.remoteEntries = null;
    this.totalRuns = this.localRuns.length;
    this.storageMode = 'local-db'; // 'sqlite-db' | 'wordpress-db' | 'remote-db' | 'local-db'
    this.editTokens = {};

    if (this.apiUrl) {
      this.syncFromRemote();
    }
  }

  LeaderboardManager.prototype._loadLocalRuns = function () {
    try {
      var raw = global.localStorage.getItem(this.storageKey);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          return sortRuns(parsed);
        }
      }
    } catch (_err) {
      // Ignore storage read failure
    }
    return [];
  };

  LeaderboardManager.prototype._saveLocalRuns = function (runs) {
    try {
      // Preserve full run history locally (capped only against localStorage quota at 2,000 runs)
      var toStore = runs.length > 2000 ? runs.slice(0, 2000) : runs;
      global.localStorage.setItem(this.storageKey, JSON.stringify(toStore));
    } catch (_err) {
      // Ignore quota or sandbox restriction
    }
  };

  LeaderboardManager.prototype.getEntries = function () {
    if (Array.isArray(this.remoteEntries)) {
      return this.remoteEntries.slice(0, MAX_TOP_ENTRIES);
    }
    return sortRuns(this.localRuns).slice(0, MAX_TOP_ENTRIES);
  };

  LeaderboardManager.prototype.getTotalRuns = function () {
    return this.totalRuns;
  };

  LeaderboardManager.prototype.getStorageMode = function () {
    return this.storageMode;
  };

  LeaderboardManager.prototype.isRemoteConnected = function () {
    return this.storageMode !== 'local-db';
  };

  LeaderboardManager.prototype.getCutoffScore = function () {
    var list = this.getEntries();
    if (list.length < MAX_TOP_ENTRIES) return 0;
    return list[list.length - 1].score;
  };

  LeaderboardManager.prototype.findRankById = function (entryId) {
    var list = this.getEntries();
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === entryId) return i + 1;
    }
    return -1;
  };

  /**
   * Persist a completed game run & all result-page fields to the database
   * (and locally as immediate durable fallback).
   */
  LeaderboardManager.prototype.recordRun = function (payload, onRemoteSync) {
    var cleanName = MelonFlap.sanitizeName
      ? MelonFlap.sanitizeName(payload.name)
      : String(payload.name || 'MELON_PRO').slice(0, 14);
    var entryId = 'run_' + Date.now() + '_' + Math.floor(Math.random() * 100000);
    var record = {
      id: entryId,
      name: cleanName,
      score: Math.max(0, Math.floor(Number(payload.score) || 0)),
      level: Math.max(1, Math.min(MelonFlap.CONFIG.MAX_LEVELS, Math.floor(Number(payload.level) || 1))),
      gates: Math.max(0, Math.floor(Number(payload.gates) || 0)),
      stars: Math.max(0, Math.floor(Number(payload.stars) || 0)),
      bestStreak: Math.max(0, Math.floor(Number(payload.bestStreak) || 0)),
      perfects: Math.max(0, Math.floor(Number(payload.perfects) || 0)),
      victory: Boolean(payload.victory),
      deviceType: String(payload.deviceType || 'desktop'),
      createdAt: new Date().toISOString()
    };

    // Immediately preserve locally so zero data is ever lost
    this.localRuns = sortRuns(this.localRuns.concat([record]));
    this._saveLocalRuns(this.localRuns);

    if (Array.isArray(this.remoteEntries)) {
      this.remoteEntries = sortRuns(this.remoteEntries.concat([record])).slice(0, MAX_TOP_ENTRIES);
      this.totalRuns += 1;
    } else {
      this.totalRuns = this.localRuns.length;
    }

    var localRank = this.findRankById(entryId);
    var immediateResult = {
      entryId: entryId,
      rank: localRank,
      madeTop100: localRank > 0 && localRank <= MAX_TOP_ENTRIES,
      totalRuns: this.totalRuns,
      storageMode: this.storageMode,
      entries: this.getEntries()
    };

    if (this.apiUrl) {
      this._postToRemote(record, onRemoteSync);
    }

    return immediateResult;
  };

  /**
   * Update the saved game username on a recorded run both locally and in the database.
   */
  LeaderboardManager.prototype.updateEntryName = function (entryId, newName, onRemoteSync) {
    var clean = MelonFlap.sanitizeName
      ? MelonFlap.sanitizeName(newName)
      : String(newName || 'MELON_PRO').slice(0, 14);
    var i;

    for (i = 0; i < this.localRuns.length; i++) {
      if (this.localRuns[i].id === entryId) {
        this.localRuns[i].name = clean;
        break;
      }
    }
    this._saveLocalRuns(this.localRuns);

    if (Array.isArray(this.remoteEntries)) {
      for (i = 0; i < this.remoteEntries.length; i++) {
        if (this.remoteEntries[i].id === entryId) {
          this.remoteEntries[i].name = clean;
          break;
        }
      }
    }

    var token = this.editTokens[entryId];
    if (this.apiUrl && token && typeof global.fetch === 'function') {
      var self = this;
      var headers = { 'Content-Type': 'application/json' };
      if (this.wpNonce) {
        headers['X-WP-Nonce'] = this.wpNonce;
      }
      var patchUrl = this.apiUrl.replace(/\/+$/, '') + '/' + encodeURIComponent(entryId);
      global.fetch(patchUrl, {
        method: 'PATCH',
        credentials: 'same-origin',
        headers: headers,
        body: JSON.stringify({
          editToken: token,
          name: clean
        })
      })
        .then(function (res) {
          return res.ok ? res.json() : null;
        })
        .then(function (data) {
          if (data && Array.isArray(data.entries)) {
            self.remoteEntries = sortRuns(data.entries).slice(0, MAX_TOP_ENTRIES);
            if (typeof data.totalRuns === 'number') self.totalRuns = data.totalRuns;
            if (data.storageMode) self.storageMode = data.storageMode;
            if (typeof onRemoteSync === 'function') {
              onRemoteSync({
                entries: self.getEntries(),
                totalRuns: self.totalRuns,
                storageMode: self.storageMode
              });
            }
          }
        })
        .catch(function () {
          // Local update already preserved
        });
    }

    return clean;
  };

  LeaderboardManager.prototype.syncFromRemote = function (onDone) {
    if (!this.apiUrl || typeof global.fetch !== 'function') return;
    var self = this;
    global.fetch(this.apiUrl, { method: 'GET', credentials: 'same-origin' })
      .then(function (res) {
        if (!res.ok) return null;
        var ct = res.headers.get('content-type') || '';
        if (ct.indexOf('application/json') === -1) return null;
        return res.json();
      })
      .then(function (data) {
        if (data && Array.isArray(data.entries)) {
          self.remoteEntries = sortRuns(data.entries).slice(0, MAX_TOP_ENTRIES);
          self.totalRuns = typeof data.totalRuns === 'number' ? data.totalRuns : self.remoteEntries.length;
          self.storageMode = data.storageMode || 'remote-db';
          if (typeof onDone === 'function') onDone(self.getEntries());
          if (self.onChange) self.onChange();
        }
      })
      .catch(function () {
        // Static/offline host without backend API: remain cleanly on local-db
      });
  };

  LeaderboardManager.prototype._postToRemote = function (record, onRemoteSync) {
    if (!this.apiUrl || typeof global.fetch !== 'function') return;
    var self = this;
    var headers = { 'Content-Type': 'application/json' };
    if (this.wpNonce) {
      headers['X-WP-Nonce'] = this.wpNonce;
    }

    global.fetch(this.apiUrl, {
      method: 'POST',
      credentials: 'same-origin',
      headers: headers,
      body: JSON.stringify(record)
    })
      .then(function (res) {
        if (!res.ok) return null;
        var ct = res.headers.get('content-type') || '';
        if (ct.indexOf('application/json') === -1) return null;
        return res.json();
      })
      .then(function (data) {
        if (data && Array.isArray(data.entries)) {
          var finalId = (data.entry && data.entry.id) || record.id;
          if (data.editToken) {
            self.editTokens[finalId] = data.editToken;
            self.editTokens[record.id] = data.editToken;
          }
          self.remoteEntries = sortRuns(data.entries).slice(0, MAX_TOP_ENTRIES);
          self.totalRuns = typeof data.totalRuns === 'number' ? data.totalRuns : self.remoteEntries.length;
          self.storageMode = data.storageMode || 'remote-db';

          if (typeof onRemoteSync === 'function') {
            onRemoteSync({
              entryId: finalId,
              rank: typeof data.rank === 'number' ? data.rank : self.findRankById(finalId),
              totalRuns: self.totalRuns,
              storageMode: self.storageMode,
              entries: self.getEntries()
            });
          }
          if (self.onChange) self.onChange();
        }
      })
      .catch(function () {
        // Local run preservation remains intact
      });
  };

  MelonFlap.LeaderboardManager = LeaderboardManager;
})(window);
