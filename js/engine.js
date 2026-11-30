/**
 * Melon Flap: Cloud Hop — Core Game Engine & Mountable Controller (v3.0)
 * 120Hz fixed-timestep physics, HiDPI responsive scaling, 288 escalating levels
 * across 12 sky biomes, database-persisted Top 100 leaderboard & result data,
 * emoji-free crisp SVG/Fira Code UI, Settings with Fullscreen toggle, and
 * short UTM-free noindex pretty shareable hyperlinks.
 */
(function (global) {
  'use strict';

  var MelonFlap = (global.MelonFlap = global.MelonFlap || {});

  var instanceCounter = 0;

  // Crisp inline SVG icons (zero emoji dependencies, uniform cross-platform rendering)
  var SVG = {
    soundOn: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>',
    soundOff: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>',
    pause: '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>',
    play: '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><polygon points="6 4 20 12 6 20 6 4"/></svg>',
    fsEnter: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></svg>',
    fsExit: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="4 14 10 14 10 20"/><polyline points="20 10 14 10 14 4"/><line x1="14" y1="10" x2="21" y2="3"/><line x1="3" y1="21" x2="10" y2="14"/></svg>',
    settings: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
    close: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>'
  };

  function padLevel(lvl) {
    var s = String(Math.max(1, Math.min(288, Math.floor(lvl))));
    while (s.length < 3) s = '0' + s;
    return s;
  }

  function padRank(rank) {
    var s = String(rank);
    while (s.length < 3) s = '0' + s;
    return '#' + s;
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function slugifyUsername(raw) {
    var slug = String(raw || '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 14);
    return slug || 'player';
  }

  function detectDeviceType() {
    var w = global.innerWidth || 1024;
    var coarse = false;
    try {
      coarse = global.matchMedia && global.matchMedia('(pointer: coarse)').matches;
    } catch (_e) {
      coarse = false;
    }
    if (w <= 600) return 'mobile';
    if (w <= 1024 && coarse) return 'tablet';
    return 'desktop';
  }

  function MelonFlapGame(container, options) {
    if (!container) {
      throw new Error('MelonFlap.mount requires a valid DOM container element.');
    }

    this.id = 'mf-' + ++instanceCounter;
    this.container = container;
    this.options = options || {};
    this.isEmbedded = Boolean(this.options.embedded);

    this.cfg = MelonFlap.CONFIG;
    this.states = this.cfg.STATES;

    // Subsystems
    var self = this;
    this.storage = new MelonFlap.StorageManager(this.cfg.STORAGE_KEY);
    this.leaderboard = new MelonFlap.LeaderboardManager({
      storageKey: this.cfg.LEADERBOARD_STORAGE_KEY,
      apiUrl: this.options.leaderboardUrl || '',
      wpNonce: this.options.wpNonce || '',
      onChange: function () {
        self._updateDbStatusBadges();
      }
    });
    this.sound = new MelonFlap.SoundEngine();
    this.sky = new MelonFlap.SkyRenderer();
    this.melon = new MelonFlap.WatermelonAvatar();
    this.obstacles = new MelonFlap.ObstacleManager();
    this.particles = new MelonFlap.ParticleSystem();

    // Respect initial audio preferences or shortcode options
    var stats = this.storage.getStats();
    var initialMuted = stats.muted;
    var initialSfx = stats.sfxEnabled !== false;
    var initialMusic = stats.musicEnabled !== false;
    if (this.options.sound === 'off') initialMuted = true;
    if (this.options.music === 'off') initialMusic = false;
    this.sound.setSfxEnabled(initialSfx);
    this.sound.setMusicEnabled(initialMusic);
    this.sound.setMuted(initialMuted);

    // Accessibility & Settings preferences
    var osReducedMotion = false;
    try {
      osReducedMotion = global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch (_e) {
      osReducedMotion = false;
    }
    this.reducedMotion = typeof stats.reducedMotion === 'boolean' ? stats.reducedMotion : osReducedMotion;
    this.hapticsEnabled = stats.haptics !== false;
    this.allowFullscreen = this.options.fullscreen !== false;
    this.pseudoFullscreen = false;
    this.settingsOpen = false;

    // Parse incoming pretty challenge hyperlink (#beat/<user>-<score>-l<level> or ?beat=...)
    this.incomingChallenge = this._parseIncomingChallenge();
    this.challengeBeatenThisRun = false;
    this._syncShareNoIndexMeta();

    // Responsive coordinate state
    this.cssWidth = 480;
    this.cssHeight = 720;
    this.dpr = 1;
    this.scale = 1;
    this.logicalWidth = 480;
    this.canvasLogicalHeight = 720;
    this.playOffsetY = 0;

    // Gameplay state
    this.state = this.states.MENU;
    this.selectedStartLevel = this._clampLevel(this.options.startLevel || 1);
    this.level = this.selectedStartLevel;
    this.levelGates = 0;
    this.totalGates = 0;
    this.score = 0;
    this.starsCollected = 0;
    this.streak = 0;
    this.bestStreak = 0;
    this.perfects = 0;
    this.isNewBest = false;

    // End-of-game leaderboard tracking
    this.lastRunEntryId = null;
    this.lastRunRank = -1;
    this.lbFilterMode = 'all';
    this.activeShareUrl = '';

    // Juice & timing state
    this.accumulator = 0;
    this.lastFrameTime = 0;
    this.rafId = null;
    this.destroyed = false;
    this.levelBannerTimer = 0;
    this.hitStopTimer = 0;
    this.deathTimestamp = 0;
    this.shakeTimer = 0;
    this.shakeIntensity = 0;
    this.flashAlpha = 0;
    this.hasFocus = !this.isEmbedded;

    // Build DOM & bind events
    this._buildDOM();
    this._bindEvents();
    this._resize();
    this._selectStartLevel(this.selectedStartLevel);
    this._syncMenuUI();
    this._renderIncomingChallenge();
    this._updateDbStatusBadges();
    this._resetAvatarToCenter();
    this.sky.setLevelImmediate(this.selectedStartLevel);

    // Start main loop
    this._loop = this._loop.bind(this);
    this.lastFrameTime = performance.now();
    this.rafId = global.requestAnimationFrame(this._loop);
  }

  MelonFlapGame.prototype._clampLevel = function (n) {
    var parsed = parseInt(n, 10);
    if (isNaN(parsed)) return 1;
    return Math.max(1, Math.min(this.cfg.MAX_LEVELS, parsed));
  };

  MelonFlapGame.prototype._vibrate = function (pattern) {
    if (this.reducedMotion || !this.hapticsEnabled) return;
    try {
      if (navigator && typeof navigator.vibrate === 'function') {
        navigator.vibrate(pattern);
      }
    } catch (_e) {
      // Vibration unsupported
    }
  };

  /**
   * Keeps <meta name="robots" content="noindex, follow"> active on shareable
   * challenge links while leaving the canonical game page indexable.
   */
  MelonFlapGame.prototype._syncShareNoIndexMeta = function () {
    try {
      var head = document.head || document.getElementsByTagName('head')[0];
      if (!head) return;
      var existing = head.querySelector('meta[data-mf-robots="true"]');

      if (this.incomingChallenge) {
        if (!existing) {
          existing = document.createElement('meta');
          existing.setAttribute('name', 'robots');
          existing.setAttribute('data-mf-robots', 'true');
          head.appendChild(existing);
        }
        existing.setAttribute('content', 'noindex, follow');
      } else if (existing && existing.parentNode) {
        existing.parentNode.removeChild(existing);
      }
    } catch (_e) {
      // Ignore head restriction
    }
  };

  MelonFlapGame.prototype._parseIncomingChallenge = function () {
    try {
      var hash = global.location && global.location.hash ? global.location.hash : '';
      var match = hash.match(/^#?beat\/([a-z0-9-]+)-(\d+)-l(\d+)$/i);
      if (!match && global.location && global.location.search) {
        var params = new URLSearchParams(global.location.search);
        var beatParam = params.get('beat') || '';
        match = beatParam.match(/^([a-z0-9-]+)-(\d+)-l(\d+)$/i);
      }
      if (match) {
        var score = parseInt(match[2], 10);
        if (!isNaN(score) && score > 0) {
          var by = MelonFlap.sanitizeName ? MelonFlap.sanitizeName(match[1]) : match[1].toUpperCase();
          return {
            score: score,
            level: this._clampLevel(match[3]),
            by: by
          };
        }
      }
      return null;
    } catch (_err) {
      return null;
    }
  };

  /**
   * Builds a clean, short, UTM-free pretty shareable hyperlink:
   * <canonical-url>#beat/<username>-<score>-l<level>
   */
  MelonFlapGame.prototype._buildShareUrl = function () {
    var rawHref = (this.options.shareUrl && String(this.options.shareUrl).trim()) || (global.location ? global.location.href : '');
    if (!rawHref) return '';

    var playerName = this.storage.getStats().playerName || 'MELON_PRO';
    var userSlug = slugifyUsername(playerName);
    var prettyHash = this.score > 0 ? '#beat/' + userSlug + '-' + this.score + '-l' + this.level : '';

    try {
      var url = new URL(rawHref);
      url.pathname = url.pathname.replace(/\/index\.html?$/i, '/');

      var preserved = new URLSearchParams();
      if (url.searchParams.has('p')) preserved.set('p', url.searchParams.get('p'));
      if (url.searchParams.has('page_id')) preserved.set('page_id', url.searchParams.get('page_id'));
      var cleanQuery = preserved.toString();
      url.search = cleanQuery ? '?' + cleanQuery : '';
      url.hash = prettyHash;

      return url.toString();
    } catch (_err) {
      var cleanBase = rawHref.split('#')[0].split('?')[0].replace(/\/index\.html?$/i, '/');
      return cleanBase + prettyHash;
    }
  };

  MelonFlapGame.prototype._buildDOM = function () {
    var allowFs = this.allowFullscreen;
    var fsBtnHtml = allowFs
      ? '<button type="button" class="mf-icon-btn" data-mf="fullscreen" aria-label="Toggle Fullscreen" aria-pressed="false" title="Toggle Fullscreen (F)">' + SVG.fsEnter + '</button>'
      : '';
    var fsSettingRowHtml = allowFs
      ? '<div class="mf-setting-row">' +
          '<div class="mf-setting-copy">' +
            '<strong class="mf-setting-name">Fullscreen Mode</strong>' +
            '<span class="mf-setting-desc">Expand game to fill screen [F]</span>' +
          '</div>' +
          '<button type="button" class="mf-toggle-btn" data-mf="settingFullscreen" role="switch" aria-checked="false">OFF</button>' +
        '</div>'
      : '';

    this.container.classList.add('mf-game-shell');
    if (!this.container.hasAttribute('tabindex')) {
      this.container.setAttribute('tabindex', '0');
    }
    this.container.setAttribute('role', 'application');
    this.container.setAttribute('aria-label', 'Melon Flap: Cloud Hop — 288-Level Browser Game');

    this.container.innerHTML =
      '<div class="mf-stage" data-mf="stage">' +
        '<canvas class="mf-canvas" data-mf="canvas"></canvas>' +

        // Top HUD Bar
        '<header class="mf-hud mf-hud-menu" data-mf="hud" aria-live="polite">' +
          '<div class="mf-hud-left">' +
            '<div class="mf-pill mf-level-pill" data-mf="levelPill">' +
              '<span class="mf-level-tag" data-mf="levelTag">LV 001/288</span>' +
              '<span class="mf-level-name" data-mf="levelName">Sunny Cumulus</span>' +
            '</div>' +
            '<div class="mf-progress-wrap" data-mf="progressWrap" aria-label="Level gate progress">' +
              '<div class="mf-progress-track">' +
                '<div class="mf-progress-fill" data-mf="progressFill"></div>' +
              '</div>' +
              '<span class="mf-progress-label" data-mf="progressLabel">0/5</span>' +
            '</div>' +
          '</div>' +

          '<div class="mf-hud-center" data-mf="scoreWrap">' +
            '<div class="mf-score-value" data-mf="scoreValue">0</div>' +
            '<div class="mf-hud-badges">' +
              '<span class="mf-streak-badge mf-hidden" data-mf="streakBadge">STREAK x2</span>' +
              '<span class="mf-challenge-pill mf-hidden" data-mf="hudChallengePill">TARGET: 0</span>' +
            '</div>' +
          '</div>' +

          '<div class="mf-hud-right">' +
            '<button type="button" class="mf-icon-btn" data-mf="mute" aria-label="Toggle Sound" title="Sound (M)">' + SVG.soundOn + '</button>' +
            '<button type="button" class="mf-icon-btn mf-hidden" data-mf="pause" aria-label="Pause Game" title="Pause (P)">' + SVG.pause + '</button>' +
            fsBtnHtml +
            '<button type="button" class="mf-icon-btn" data-mf="settingsBtn" aria-label="Game Settings" title="Settings">' + SVG.settings + '</button>' +
          '</div>' +
        '</header>' +

        // Non-blocking Top-Center Level-Up Toast Banner
        '<div class="mf-banner mf-hidden" data-mf="levelBanner" aria-live="assertive">' +
          '<div class="mf-banner-badge" data-mf="bannerBadge">LEVEL UP</div>' +
          '<h2 class="mf-banner-title" data-mf="bannerTitle">LV 002 / 288</h2>' +
          '<p class="mf-banner-sub" data-mf="bannerSub">Sunny Cumulus | Faster Clouds</p>' +
        '</div>' +

        // Tap-to-Flap Ready Prompt
        '<div class="mf-ready-prompt mf-hidden" data-mf="readyPrompt">' +
          '<div class="mf-ready-pill">TAP / CLICK / SPACE TO FLAP</div>' +
        '</div>' +

        // Main Menu Overlay
        '<section class="mf-overlay" data-mf="menuOverlay">' +
          '<div class="mf-card mf-menu-card">' +
            '<div class="mf-brand-badge">288 LEVELS | TOP 100 RANKED</div>' +
            '<h1 class="mf-title">Melon Flap</h1>' +
            '<p class="mf-subtitle">Flap the animated smiley watermelon through 288 escalating cloud levels.</p>' +

            '<div class="mf-challenge-banner mf-hidden" data-mf="menuChallengeBanner"></div>' +

            '<div class="mf-username-row">' +
              '<label class="mf-field-label" for="' + this.id + '-name">GAME USERNAME</label>' +
              '<input id="' + this.id + '-name" type="text" class="mf-input" data-mf="menuNameInput" maxlength="14" autocomplete="nickname" spellcheck="false" placeholder="MELON_PRO" />' +
            '</div>' +

            '<div class="mf-level-picker">' +
              '<div class="mf-picker-head">' +
                '<span class="mf-field-label">START LEVEL (1-288)</span>' +
                '<span class="mf-tier-tag" data-mf="pickerTier">ROOKIE</span>' +
              '</div>' +
              '<div class="mf-picker-controls">' +
                '<button type="button" class="mf-step-btn" data-mf="lvDec10" aria-label="Decrease level by 10">-10</button>' +
                '<button type="button" class="mf-step-btn" data-mf="lvDec1" aria-label="Decrease level by 1">-1</button>' +
                '<div class="mf-lv-display">' +
                  '<input type="number" class="mf-lv-input" data-mf="lvInput" min="1" max="288" value="1" aria-label="Starting level number" />' +
                  '<span class="mf-lv-max">/288</span>' +
                '</div>' +
                '<button type="button" class="mf-step-btn" data-mf="lvInc1" aria-label="Increase level by 1">+1</button>' +
                '<button type="button" class="mf-step-btn" data-mf="lvInc10" aria-label="Increase level by 10">+10</button>' +
              '</div>' +
              '<div class="mf-picker-meta" data-mf="pickerMeta">Sunny Cumulus | 188px/s | Gap 182px</div>' +
            '</div>' +

            '<div class="mf-btn-stack">' +
              '<button type="button" class="mf-btn mf-btn-primary mf-btn-xl" data-mf="playBtn">PLAY NOW</button>' +
              '<div class="mf-btn-row mf-menu-subrow">' +
                '<button type="button" class="mf-btn mf-btn-secondary" data-mf="menuLeaderboardBtn">TOP 100</button>' +
                '<button type="button" class="mf-btn mf-btn-secondary" data-mf="menuSettingsBtn">SETTINGS</button>' +
              '</div>' +
            '</div>' +

            '<div class="mf-stats-row">' +
              '<div class="mf-stat-chip"><span class="mf-stat-k">BEST SCORE</span><strong class="mf-stat-v" data-mf="menuBestScore">0</strong></div>' +
              '<div class="mf-stat-chip"><span class="mf-stat-k">MAX LEVEL</span><strong class="mf-stat-v" data-mf="menuHighestLevel">1/288</strong></div>' +
              '<div class="mf-stat-chip"><span class="mf-stat-k">BEST STREAK</span><strong class="mf-stat-v" data-mf="menuBestStreak">0</strong></div>' +
            '</div>' +

            '<p class="mf-controls-hint">[SPACE/TAP] Flap | [F] Fullscreen | [P] Pause | [M] Mute</p>' +
          '</div>' +
        '</section>' +

        // Standalone Top 100 Modal (from Menu)
        '<section class="mf-overlay mf-hidden" data-mf="boardOverlay">' +
          '<div class="mf-card mf-result-card">' +
            '<div class="mf-result-head">' +
              '<div>' +
                '<h2 class="mf-card-heading">TOP 100 RANKING</h2>' +
                '<span class="mf-db-pill" data-mf="menuDbBadge">0 RUNS</span>' +
              '</div>' +
              '<button type="button" class="mf-icon-btn mf-close-btn" data-mf="closeBoardBtn" aria-label="Close Leaderboard">' + SVG.close + '</button>' +
            '</div>' +
            '<p class="mf-result-sub">All player runs are preserved. Climb 288 cloud levels to claim #001.</p>' +
            '<div class="mf-lb-table-wrap mf-lb-tall" data-mf="menuLbScroll">' +
              '<table class="mf-lb-table" aria-label="Top 100 Leaderboard">' +
                '<thead><tr><th>RNK</th><th>USERNAME</th><th>LVL</th><th>GTS</th><th class="mf-num">SCORE</th></tr></thead>' +
                '<tbody data-mf="menuLbBody"></tbody>' +
              '</table>' +
            '</div>' +
            '<button type="button" class="mf-btn mf-btn-primary" data-mf="boardPlayBtn">PLAY NOW</button>' +
          '</div>' +
        '</section>' +

        // Pause Overlay
        '<section class="mf-overlay mf-hidden" data-mf="pauseOverlay">' +
          '<div class="mf-card mf-compact-card">' +
            '<h2 class="mf-card-heading">PAUSED</h2>' +
            '<p class="mf-subtitle" data-mf="pauseInfo">LV 001/288 | Sunny Cumulus</p>' +
            '<div class="mf-btn-stack">' +
              '<button type="button" class="mf-btn mf-btn-primary" data-mf="resumeBtn">RESUME</button>' +
              '<button type="button" class="mf-btn mf-btn-secondary" data-mf="pauseSettingsBtn">SETTINGS</button>' +
              '<button type="button" class="mf-btn mf-btn-secondary" data-mf="pauseRestartBtn">RESTART</button>' +
              '<button type="button" class="mf-btn mf-btn-ghost" data-mf="pauseMenuBtn">MAIN MENU</button>' +
            '</div>' +
          '</div>' +
        '</section>' +

        // Settings Modal Overlay
        '<section class="mf-overlay mf-overlay-top mf-hidden" data-mf="settingsOverlay" role="dialog" aria-modal="true" aria-label="Game Settings">' +
          '<div class="mf-card mf-compact-card mf-settings-card">' +
            '<div class="mf-result-head">' +
              '<h2 class="mf-card-heading">SETTINGS</h2>' +
              '<button type="button" class="mf-icon-btn mf-close-btn" data-mf="closeSettingsBtn" aria-label="Close Settings">' + SVG.close + '</button>' +
            '</div>' +
            '<p class="mf-result-sub">Configure display, audio, and comfort preferences.</p>' +

            '<div class="mf-settings-list">' +
              fsSettingRowHtml +
              '<div class="mf-setting-row">' +
                '<div class="mf-setting-copy">' +
                  '<strong class="mf-setting-name">Background Music</strong>' +
                  '<span class="mf-setting-desc">Not so far away (Gonryun BGM)</span>' +
                '</div>' +
                '<button type="button" class="mf-toggle-btn" data-mf="settingMusic" role="switch" aria-checked="true">ON</button>' +
              '</div>' +
              '<div class="mf-setting-row">' +
                '<div class="mf-setting-copy">' +
                  '<strong class="mf-setting-name">Sound Effects</strong>' +
                  '<span class="mf-setting-desc">Procedural arcade SFX [M]</span>' +
                '</div>' +
                '<button type="button" class="mf-toggle-btn" data-mf="settingSound" role="switch" aria-checked="true">ON</button>' +
              '</div>' +
              '<div class="mf-setting-row">' +
                '<div class="mf-setting-copy">' +
                  '<strong class="mf-setting-name">Screen Shake</strong>' +
                  '<span class="mf-setting-desc">Impact shake and hit flash</span>' +
                '</div>' +
                '<button type="button" class="mf-toggle-btn" data-mf="settingMotion" role="switch" aria-checked="true">ON</button>' +
              '</div>' +
              '<div class="mf-setting-row">' +
                '<div class="mf-setting-copy">' +
                  '<strong class="mf-setting-name">Haptic Vibration</strong>' +
                  '<span class="mf-setting-desc">Mobile tactile flap feedback</span>' +
                '</div>' +
                '<button type="button" class="mf-toggle-btn" data-mf="settingHaptics" role="switch" aria-checked="true">ON</button>' +
              '</div>' +
            '</div>' +

            '<button type="button" class="mf-btn mf-btn-primary" data-mf="settingsDoneBtn">DONE</button>' +
          '</div>' +
        '</section>' +

        // End-of-Game Result Page (Saved Stats + Pretty Share Link + Live DB Top 100 Leaderboard)
        '<section class="mf-overlay mf-hidden" data-mf="resultOverlay">' +
          '<div class="mf-card mf-result-card">' +
            '<div class="mf-result-top">' +
              '<div class="mf-tier-emblem" data-mf="resultTierBadge">MELON</div>' +
              '<div class="mf-result-titles">' +
                '<div class="mf-result-badges">' +
                  '<span class="mf-rank-badge" data-mf="resultRankBadge">RANK #001</span>' +
                  '<span class="mf-new-best mf-hidden" data-mf="newBestBadge">NEW BEST</span>' +
                '</div>' +
                '<h2 class="mf-card-heading" data-mf="resultHeading">RUN COMPLETE</h2>' +
                '<p class="mf-result-sub" data-mf="resultSub">LV 001/288 | Sunny Cumulus</p>' +
              '</div>' +
            '</div>' +

            '<div class="mf-score-grid mf-score-grid-6">' +
              '<div class="mf-score-box"><span class="mf-stat-k">SCORE</span><strong class="mf-big-num" data-mf="resScore">0</strong></div>' +
              '<div class="mf-score-box"><span class="mf-stat-k">BEST</span><strong class="mf-big-num" data-mf="resBest">0</strong></div>' +
              '<div class="mf-score-box"><span class="mf-stat-k">LEVEL</span><strong class="mf-big-num" data-mf="resLevel">1</strong></div>' +
              '<div class="mf-score-box"><span class="mf-stat-k">GATES</span><strong class="mf-big-num" data-mf="resGates">0</strong></div>' +
              '<div class="mf-score-box"><span class="mf-stat-k">STARS</span><strong class="mf-big-num" data-mf="resStars">0</strong></div>' +
              '<div class="mf-score-box"><span class="mf-stat-k">STREAK</span><strong class="mf-big-num" data-mf="resStreak">0</strong></div>' +
            '</div>' +

            // Shareable Hyperlink Box
            '<div class="mf-share-box">' +
              '<div class="mf-share-label">SHAREABLE LINK</div>' +
              '<div class="mf-share-link-row">' +
                '<a class="mf-share-href" data-mf="shareHref" href="#" target="_blank" rel="noopener noreferrer nofollow"></a>' +
                '<button type="button" class="mf-copy-btn" data-mf="copyLinkBtn" title="Copy shareable hyperlink">COPY</button>' +
              '</div>' +
            '</div>' +

            // Database-Persisted Top 100 Ranking Leaderboard
            '<div class="mf-lb-section">' +
              '<div class="mf-lb-toolbar">' +
                '<span class="mf-lb-title" data-mf="lbTitle">TOP 100 RANKING</span>' +
                '<div class="mf-lb-tabs">' +
                  '<button type="button" class="mf-tab-btn mf-active" data-mf="lbTabAll">ALL 100</button>' +
                  '<button type="button" class="mf-tab-btn" data-mf="lbTabTop10">TOP 10</button>' +
                  '<button type="button" class="mf-tab-btn" data-mf="lbTabMine">MY RANK</button>' +
                '</div>' +
              '</div>' +

              '<div class="mf-lb-name-bar">' +
                '<label class="mf-field-label" for="' + this.id + '-res-name">GAME USERNAME</label>' +
                '<input id="' + this.id + '-res-name" type="text" class="mf-input mf-input-sm" data-mf="resNameInput" maxlength="14" autocomplete="nickname" spellcheck="false" aria-label="Game username" />' +
                '<button type="button" class="mf-mini-btn" data-mf="saveNameBtn">SAVE</button>' +
              '</div>' +

              '<div class="mf-lb-table-wrap" data-mf="resLbScroll">' +
                '<table class="mf-lb-table" aria-label="Top 100 Ranking Leaderboard">' +
                  '<thead><tr><th>RNK</th><th>USERNAME</th><th>LVL</th><th>GTS</th><th class="mf-num">SCORE</th></tr></thead>' +
                  '<tbody data-mf="resLbBody"></tbody>' +
                '</table>' +
              '</div>' +
            '</div>' +

            '<div class="mf-btn-stack mf-result-actions">' +
              '<button type="button" class="mf-btn mf-btn-primary" data-mf="retryBtn">PLAY AGAIN [SPACE]</button>' +
              '<div class="mf-btn-row">' +
                '<button type="button" class="mf-btn mf-btn-viral" data-mf="shareBtn">SHARE LINK</button>' +
                '<button type="button" class="mf-btn mf-btn-secondary" data-mf="menuBtn">MENU</button>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</section>' +

        '<div class="mf-toast mf-hidden" data-mf="toast" role="status" aria-live="polite"></div>' +
      '</div>';

    this.el = {};
    var nodes = this.container.querySelectorAll('[data-mf]');
    for (var i = 0; i < nodes.length; i++) {
      this.el[nodes[i].getAttribute('data-mf')] = nodes[i];
    }

    this.canvas = this.el.canvas;
    this.ctx = this.canvas.getContext('2d', { alpha: false });
    this._updateMuteIcon();
    this._syncSettingsUI();
  };

  MelonFlapGame.prototype._bindEvents = function () {
    var self = this;

    if (typeof global.ResizeObserver !== 'undefined') {
      this._resizeObserver = new global.ResizeObserver(function () {
        self._resize();
      });
      this._resizeObserver.observe(this.el.stage);
    }
    this._onWindowResize = function () {
      self._resize();
    };
    global.addEventListener('resize', this._onWindowResize);

    this._onStagePointerDown = function (e) {
      self.hasFocus = true;
      self.sound.unlock();
      if (
        e.target &&
        e.target.closest(
          'button, a, input, label, [data-mf="menuOverlay"], [data-mf="boardOverlay"], [data-mf="pauseOverlay"], [data-mf="settingsOverlay"], [data-mf="resultOverlay"]'
        )
      ) {
        return;
      }
      if (e.button !== undefined && e.button !== 0) return;
      e.preventDefault();
      self._handlePrimaryAction();
    };
    this.el.stage.addEventListener('pointerdown', this._onStagePointerDown, { passive: false });

    this._onFocusIn = function () {
      self.hasFocus = true;
    };
    this._onDocPointerDown = function (e) {
      if (self.isEmbedded) {
        self.hasFocus = self.container.contains(e.target);
      }
    };
    this.container.addEventListener('focusin', this._onFocusIn);
    document.addEventListener('pointerdown', this._onDocPointerDown);

    this._onKeyDown = function (e) {
      if (self.isEmbedded && !self.hasFocus) return;
      var active = document.activeElement;
      if (active && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA' || active.isContentEditable)) {
        return;
      }
      if (e.repeat) return;

      var code = e.code || e.key;
      if (self.settingsOpen) {
        if (code === 'Escape') {
          e.preventDefault();
          self.closeSettings();
        } else if (code === 'KeyF' && self.allowFullscreen) {
          e.preventDefault();
          self.toggleFullscreen();
        } else if (code === 'KeyM') {
          e.preventDefault();
          self.toggleMute();
        }
        return;
      }

      if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW' || code === ' ') {
        if (self.state === self.states.PLAYING || self.state === self.states.READY) {
          e.preventDefault();
          self._handlePrimaryAction();
        } else if (self.state === self.states.GAME_OVER || self.state === self.states.VICTORY) {
          if (performance.now() - self.deathTimestamp >= self.cfg.DEATH_INPUT_LOCK_MS) {
            e.preventDefault();
            self.startRun(self.selectedStartLevel);
          }
        }
      } else if (code === 'Escape' && self.pseudoFullscreen && self.state !== self.states.PLAYING) {
        e.preventDefault();
        self.setFullscreen(false);
      } else if (code === 'KeyP' || code === 'Escape') {
        if (self.state === self.states.PLAYING || self.state === self.states.PAUSED) {
          e.preventDefault();
          self.togglePause();
        }
      } else if (code === 'KeyM') {
        e.preventDefault();
        self.toggleMute();
      } else if (code === 'KeyR') {
        if (self.state !== self.states.MENU) {
          e.preventDefault();
          self.startRun(self.selectedStartLevel);
        }
      } else if (code === 'KeyF' && self.allowFullscreen) {
        e.preventDefault();
        self.toggleFullscreen();
      }
    };
    global.addEventListener('keydown', this._onKeyDown);

    this._onVisibilityChange = function () {
      self.sound.setTabHidden(document.hidden);
      if (document.hidden && self.state === self.states.PLAYING) {
        self.setPaused(true);
      }
    };
    document.addEventListener('visibilitychange', this._onVisibilityChange);

    this._onHashChange = function () {
      self.incomingChallenge = self._parseIncomingChallenge();
      self._syncShareNoIndexMeta();
      self._renderIncomingChallenge();
    };
    global.addEventListener('hashchange', this._onHashChange);

    this._onFullscreenChange = function () {
      self._syncFullscreenUI();
      self._resize();
    };
    document.addEventListener('fullscreenchange', this._onFullscreenChange);
    document.addEventListener('webkitfullscreenchange', this._onFullscreenChange);

    // Menu inputs & level picker
    this.el.menuNameInput.addEventListener('change', function () {
      var clean = self.storage.setPlayerName(self.el.menuNameInput.value);
      self.el.menuNameInput.value = clean;
    });
    this.el.lvDec10.addEventListener('click', function () {
      self.sound.unlock();
      self.sound.playClick();
      self._selectStartLevel(self.selectedStartLevel - 10);
    });
    this.el.lvDec1.addEventListener('click', function () {
      self.sound.unlock();
      self.sound.playClick();
      self._selectStartLevel(self.selectedStartLevel - 1);
    });
    this.el.lvInc1.addEventListener('click', function () {
      self.sound.unlock();
      self.sound.playClick();
      self._selectStartLevel(self.selectedStartLevel + 1);
    });
    this.el.lvInc10.addEventListener('click', function () {
      self.sound.unlock();
      self.sound.playClick();
      self._selectStartLevel(self.selectedStartLevel + 10);
    });
    this.el.lvInput.addEventListener('change', function () {
      self._selectStartLevel(self.el.lvInput.value);
    });

    // Menu buttons
    this.el.playBtn.addEventListener('click', function () {
      self.sound.unlock();
      self.sound.playClick();
      var clean = self.storage.setPlayerName(self.el.menuNameInput.value);
      self.el.menuNameInput.value = clean;
      self.startRun(self.selectedStartLevel);
    });
    this.el.menuLeaderboardBtn.addEventListener('click', function () {
      self.sound.unlock();
      self.sound.playClick();
      self._openMenuLeaderboard();
    });
    this.el.menuSettingsBtn.addEventListener('click', function () {
      self.sound.unlock();
      self.sound.playClick();
      self.openSettings();
    });
    this.el.closeBoardBtn.addEventListener('click', function () {
      self.sound.playClick();
      self.el.boardOverlay.classList.add('mf-hidden');
      self.el.menuOverlay.classList.remove('mf-hidden');
    });
    this.el.boardPlayBtn.addEventListener('click', function () {
      self.sound.unlock();
      self.sound.playClick();
      self.startRun(self.selectedStartLevel);
    });

    // HUD buttons
    this.el.mute.addEventListener('click', function () {
      self.toggleMute();
    });
    this.el.pause.addEventListener('click', function () {
      self.sound.playClick();
      self.togglePause();
    });
    if (this.el.fullscreen) {
      this.el.fullscreen.addEventListener('click', function () {
        self.sound.playClick();
        self.toggleFullscreen();
      });
    }
    this.el.settingsBtn.addEventListener('click', function () {
      self.sound.unlock();
      self.sound.playClick();
      if (self.settingsOpen) {
        self.closeSettings();
      } else {
        self.openSettings();
      }
    });

    // Pause buttons
    this.el.resumeBtn.addEventListener('click', function () {
      self.sound.playClick();
      self.setPaused(false);
    });
    this.el.pauseSettingsBtn.addEventListener('click', function () {
      self.sound.playClick();
      self.openSettings();
    });
    this.el.pauseRestartBtn.addEventListener('click', function () {
      self.sound.playClick();
      self.startRun(self.selectedStartLevel);
    });
    this.el.pauseMenuBtn.addEventListener('click', function () {
      self.sound.playClick();
      self.returnToMenu();
    });

    // Settings modal handlers
    this.el.closeSettingsBtn.addEventListener('click', function () {
      self.sound.playClick();
      self.closeSettings();
    });
    this.el.settingsDoneBtn.addEventListener('click', function () {
      self.sound.playClick();
      self.closeSettings();
    });
    this.el.settingsOverlay.addEventListener('click', function (e) {
      if (e.target === self.el.settingsOverlay) {
        self.sound.playClick();
        self.closeSettings();
      }
    });
    if (this.el.settingFullscreen) {
      this.el.settingFullscreen.addEventListener('click', function () {
        self.sound.playClick();
        self.toggleFullscreen();
      });
    }
    this.el.settingMusic.addEventListener('click', function () {
      self.toggleMusic();
    });
    this.el.settingSound.addEventListener('click', function () {
      self.toggleSfx();
    });
    this.el.settingMotion.addEventListener('click', function () {
      self.sound.playClick();
      self.reducedMotion = !self.reducedMotion;
      self.storage.setReducedMotion(self.reducedMotion);
      self._syncSettingsUI();
    });
    this.el.settingHaptics.addEventListener('click', function () {
      self.sound.playClick();
      self.hapticsEnabled = !self.hapticsEnabled;
      self.storage.setHaptics(self.hapticsEnabled);
      self._syncSettingsUI();
    });

    // Result page buttons
    this.el.retryBtn.addEventListener('click', function () {
      self.sound.unlock();
      self.sound.playClick();
      self.startRun(self.selectedStartLevel);
    });
    this.el.menuBtn.addEventListener('click', function () {
      self.sound.playClick();
      self.returnToMenu();
    });
    this.el.shareBtn.addEventListener('click', function () {
      self.sound.playClick();
      self._shareScore();
    });
    this.el.copyLinkBtn.addEventListener('click', function () {
      self.sound.playClick();
      self._copyShareableLinkOnly();
    });

    this.el.saveNameBtn.addEventListener('click', function () {
      self.sound.playClick();
      self._applyResultUsername();
    });
    this.el.resNameInput.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') {
        e.preventDefault();
        self._applyResultUsername();
      }
    });

    this.el.lbTabAll.addEventListener('click', function () {
      self.sound.playClick();
      self.lbFilterMode = 'all';
      self._renderResultLeaderboard(false);
    });
    this.el.lbTabTop10.addEventListener('click', function () {
      self.sound.playClick();
      self.lbFilterMode = 'top10';
      self._renderResultLeaderboard(false);
    });
    this.el.lbTabMine.addEventListener('click', function () {
      self.sound.playClick();
      self.lbFilterMode = 'all';
      self._renderResultLeaderboard(true);
    });
  };

  MelonFlapGame.prototype._updateDbStatusBadges = function () {
    if (!this.el) return;
    var total = this.leaderboard.getTotalRuns();
    var isLive = this.leaderboard.isRemoteConnected();
    var runsLabel = total.toLocaleString() + (total === 1 ? ' RUN' : ' RUNS');

    if (this.el.menuDbBadge) {
      this.el.menuDbBadge.textContent = runsLabel;
      this.el.menuDbBadge.classList.toggle('mf-db-live', isLive);
    }
    if (this.el.lbTitle) {
      this.el.lbTitle.textContent = 'TOP 100 RANKING';
    }
    if (this.el.boardOverlay && !this.el.boardOverlay.classList.contains('mf-hidden')) {
      this._populateLeaderboardBody(this.el.menuLbBody, this.leaderboard.getEntries(), this.lastRunEntryId, 100);
    }
  };

  MelonFlapGame.prototype._applyResultUsername = function () {
    var self = this;
    var clean = this.storage.setPlayerName(this.el.resNameInput.value);
    this.el.resNameInput.value = clean;
    this.el.menuNameInput.value = clean;
    if (this.lastRunEntryId) {
      this.leaderboard.updateEntryName(this.lastRunEntryId, clean, function () {
        self._updateDbStatusBadges();
        self._renderResultLeaderboard(true);
      });
    }
    this._refreshShareLinkDisplay();
    this._renderResultLeaderboard(true);
    this._showToast('Game username saved: ' + clean);
  };

  MelonFlapGame.prototype._selectStartLevel = function (lvl) {
    this.selectedStartLevel = this._clampLevel(lvl);
    var cfg = this.cfg.getLevelConfig(this.selectedStartLevel);

    this.el.lvInput.value = String(this.selectedStartLevel);
    this.el.pickerTier.textContent = cfg.tier;
    this.el.pickerTier.style.background = cfg.palette.badgeBg;
    this.el.pickerMeta.textContent =
      cfg.name +
      ' | ' + cfg.scrollSpeed + 'px/s' +
      ' | Gap ' + cfg.gapHeight + 'px' +
      (cfg.movingGateChance > 0 ? ' | Moving ' + Math.round(cfg.movingGateChance * 100) + '%' : ' | Static');

    this.level = this.selectedStartLevel;
    this._updateHUD();
  };

  MelonFlapGame.prototype._renderIncomingChallenge = function () {
    var ch = this.incomingChallenge;
    if (!ch) {
      this.el.menuChallengeBanner.classList.add('mf-hidden');
      this.el.hudChallengePill.classList.add('mf-hidden');
      return;
    }

    this.el.menuChallengeBanner.innerHTML =
      '<strong>CHALLENGE FROM ' + escapeHtml(ch.by) + '</strong>' +
      '<span>Beat ' + ch.score.toLocaleString() + ' pts (LV ' + padLevel(ch.level) + ')</span>';
    this.el.menuChallengeBanner.classList.remove('mf-hidden');

    this.el.hudChallengePill.textContent = 'TARGET: ' + ch.score.toLocaleString();
    this.el.hudChallengePill.classList.remove('mf-hidden');
  };

  MelonFlapGame.prototype._openMenuLeaderboard = function () {
    var self = this;
    this.el.menuOverlay.classList.add('mf-hidden');
    this.el.boardOverlay.classList.remove('mf-hidden');
    this._updateDbStatusBadges();
    this._populateLeaderboardBody(this.el.menuLbBody, this.leaderboard.getEntries(), this.lastRunEntryId, 100);
    this.leaderboard.syncFromRemote(function (entries) {
      self._updateDbStatusBadges();
      self._populateLeaderboardBody(self.el.menuLbBody, entries, self.lastRunEntryId, 100);
    });
  };

  MelonFlapGame.prototype._resize = function () {
    var rect = this.el.stage.getBoundingClientRect();
    var cssW = Math.max(260, Math.round(rect.width));
    var cssH = Math.max(320, Math.round(rect.height));

    this.cssWidth = cssW;
    this.cssHeight = cssH;
    this.dpr = Math.min(global.devicePixelRatio || 1, 2);

    this.canvas.width = Math.round(cssW * this.dpr);
    this.canvas.height = Math.round(cssH * this.dpr);

    var aspect = cssW / cssH;
    var minAspect = this.cfg.MIN_LOGICAL_WIDTH / this.cfg.LOGICAL_HEIGHT;

    if (aspect < minAspect) {
      this.scale = cssW / this.cfg.MIN_LOGICAL_WIDTH;
      this.logicalWidth = this.cfg.MIN_LOGICAL_WIDTH;
      this.canvasLogicalHeight = cssH / this.scale;
      this.playOffsetY = (this.canvasLogicalHeight - this.cfg.LOGICAL_HEIGHT) * 0.5;
    } else {
      this.scale = cssH / this.cfg.LOGICAL_HEIGHT;
      this.logicalWidth = cssW / this.scale;
      this.canvasLogicalHeight = this.cfg.LOGICAL_HEIGHT;
      this.playOffsetY = 0;
    }

    var targetPlayerX = this._getPlayerAnchorX();
    if (this.state === this.states.MENU || this.state === this.states.READY) {
      this.melon.x = targetPlayerX;
    } else {
      this.melon.x = Math.max(90, targetPlayerX);
    }
  };

  MelonFlapGame.prototype._getPlayerAnchorX = function () {
    return Math.round(Math.max(106, Math.min(this.logicalWidth * 0.27, 230)));
  };

  MelonFlapGame.prototype._resetAvatarToCenter = function () {
    var usableH = this.cfg.LOGICAL_HEIGHT - this.cfg.GROUND_HEIGHT;
    this.melon.reset(this._getPlayerAnchorX(), usableH * 0.46);
  };

  MelonFlapGame.prototype.startRun = function (startLevel) {
    this.sound.unlock();
    this.level = this._clampLevel(startLevel || 1);
    this.levelGates = 0;
    this.totalGates = 0;
    this.score = 0;
    this.starsCollected = 0;
    this.streak = 0;
    this.bestStreak = 0;
    this.perfects = 0;
    this.isNewBest = false;
    this.challengeBeatenThisRun = false;
    this.levelBannerTimer = 0;
    this.hitStopTimer = 0;
    this.shakeTimer = 0;
    this.flashAlpha = 0;

    this.obstacles.reset();
    this.particles.reset();
    this.sky.setLevelImmediate(this.level);
    this._resetAvatarToCenter();

    this.state = this.states.READY;
    this._hideAllOverlays();
    this.el.readyPrompt.classList.remove('mf-hidden');
    this.el.pause.classList.remove('mf-hidden');
    this.el.pause.innerHTML = SVG.pause;
    this.el.hud.classList.remove('mf-hud-menu');
    this._renderIncomingChallenge();
    this._updateHUD();
  };

  MelonFlapGame.prototype.returnToMenu = function () {
    this.state = this.states.MENU;
    this.level = this.selectedStartLevel;
    this.obstacles.reset();
    this.particles.reset();
    this._resetAvatarToCenter();

    this._hideAllOverlays();
    this.el.menuOverlay.classList.remove('mf-hidden');
    this.el.pause.classList.add('mf-hidden');
    this.el.hud.classList.add('mf-hud-menu');
    this._syncMenuUI();
    this._updateHUD();
  };

  MelonFlapGame.prototype._handlePrimaryAction = function () {
    this.sound.unlock();
    var levelCfg = this.cfg.getLevelConfig(this.level);

    if (this.state === this.states.READY) {
      this.state = this.states.PLAYING;
      this.el.readyPrompt.classList.add('mf-hidden');
      this._performFlap(levelCfg.flapImpulse);
    } else if (this.state === this.states.PLAYING) {
      this._performFlap(levelCfg.flapImpulse);
    }
  };

  MelonFlapGame.prototype._performFlap = function (impulse) {
    if (this.melon.flap(impulse)) {
      this.sound.playFlap();
      this._vibrate(8);
      this.particles.spawnFlapBurst(this.melon.x, this.melon.y);
    }
  };

  MelonFlapGame.prototype.togglePause = function () {
    if (this.state === this.states.PLAYING) {
      this.setPaused(true);
    } else if (this.state === this.states.PAUSED) {
      this.setPaused(false);
    }
  };

  MelonFlapGame.prototype.setPaused = function (paused) {
    if (paused && this.state === this.states.PLAYING) {
      this.state = this.states.PAUSED;
      var lvlCfg = this.cfg.getLevelConfig(this.level);
      this.el.pauseInfo.textContent = 'LV ' + padLevel(this.level) + '/' + this.cfg.MAX_LEVELS + ' | ' + lvlCfg.name;
      this.el.pauseOverlay.classList.remove('mf-hidden');
      this.el.pause.innerHTML = SVG.play;
    } else if (!paused && this.state === this.states.PAUSED) {
      this.state = this.states.PLAYING;
      this.el.pauseOverlay.classList.add('mf-hidden');
      this.el.pause.innerHTML = SVG.pause;
      this.lastFrameTime = performance.now();
    }
  };

  MelonFlapGame.prototype.toggleMute = function () {
    var nextMuted = !this.sound.isMuted();
    if (!nextMuted && !this.sound.isSfxEnabled() && !this.sound.isMusicEnabled()) {
      this.sound.setSfxEnabled(true);
      this.storage.setSfxEnabled(true);
    }
    this.sound.setMuted(nextMuted);
    this.storage.setMuted(nextMuted);
    if (!nextMuted) {
      this.sound.unlock();
      this.sound.playClick();
    }
    this._updateMuteIcon();
  };

  MelonFlapGame.prototype.toggleSfx = function () {
    var nextSfx = !(!this.sound.isMuted() && this.sound.isSfxEnabled());
    this.sound.setSfxEnabled(nextSfx);
    this.storage.setSfxEnabled(nextSfx);
    if (nextSfx && this.sound.isMuted()) {
      this.sound.setMuted(false);
      this.storage.setMuted(false);
    }
    if (nextSfx) {
      this.sound.unlock();
      this.sound.playClick();
    }
    this._updateMuteIcon();
  };

  MelonFlapGame.prototype.toggleMusic = function () {
    var nextMusic = !(!this.sound.isMuted() && this.sound.isMusicEnabled());
    this.sound.setMusicEnabled(nextMusic);
    this.storage.setMusicEnabled(nextMusic);
    if (nextMusic && this.sound.isMuted()) {
      this.sound.setMuted(false);
      this.storage.setMuted(false);
    }
    if (nextMusic) {
      this.sound.unlock();
      this.sound.playClick();
      this._showToast('BGM ON: Not so far away');
    } else {
      this.sound.playClick();
      this._showToast('Background Music OFF');
    }
    this._updateMuteIcon();
  };

  MelonFlapGame.prototype._updateMuteIcon = function () {
    var effectivelySilent = this.sound.isMuted() || (!this.sound.isSfxEnabled() && !this.sound.isMusicEnabled());
    this.el.mute.innerHTML = effectivelySilent ? SVG.soundOff : SVG.soundOn;
    this.el.mute.setAttribute('aria-pressed', String(effectivelySilent));
    this._syncSettingsUI();
  };

  MelonFlapGame.prototype._isNativeFullscreen = function () {
    var fsEl = document.fullscreenElement || document.webkitFullscreenElement;
    return Boolean(fsEl && (fsEl === this.container || fsEl.contains(this.container)));
  };

  MelonFlapGame.prototype.isFullscreen = function () {
    return this._isNativeFullscreen() || this.pseudoFullscreen;
  };

  MelonFlapGame.prototype._setPseudoFullscreen = function (enable) {
    this.pseudoFullscreen = Boolean(enable);
    this.container.classList.toggle('mf-pseudo-fullscreen', this.pseudoFullscreen);
    if (document.body) {
      document.body.classList.toggle('mf-body-fs-lock', this.pseudoFullscreen);
    }
    this._syncFullscreenUI();
    this._resize();
  };

  MelonFlapGame.prototype.setFullscreen = function (enable) {
    if (!this.allowFullscreen) return;
    var self = this;

    if (enable) {
      if (this.isFullscreen()) return;
      var req = this.container.requestFullscreen || this.container.webkitRequestFullscreen;
      if (typeof req === 'function') {
        try {
          var result = req.call(this.container);
          if (result && typeof result.then === 'function') {
            result.then(
              function () {
                self._syncFullscreenUI();
                self._resize();
                self._showToast('Fullscreen ON');
              },
              function () {
                self._setPseudoFullscreen(true);
                self._showToast('Fullscreen ON');
              }
            );
            return;
          }
          this._syncFullscreenUI();
          this._resize();
          this._showToast('Fullscreen ON');
          return;
        } catch (_err) {
          // Fall through to viewport fullscreen fallback
        }
      }
      this._setPseudoFullscreen(true);
      this._showToast('Fullscreen ON');
    } else {
      var wasPseudo = this.pseudoFullscreen;
      if (wasPseudo) {
        this._setPseudoFullscreen(false);
      }
      if (this._isNativeFullscreen()) {
        var exitFn = document.exitFullscreen || document.webkitExitFullscreen;
        if (typeof exitFn === 'function') {
          try {
            var exitRes = exitFn.call(document);
            if (exitRes && typeof exitRes.then === 'function') {
              exitRes.then(
                function () {
                  self._syncFullscreenUI();
                  self._resize();
                  self._showToast('Fullscreen OFF');
                },
                function () {
                  self._syncFullscreenUI();
                  self._resize();
                }
              );
              return;
            }
          } catch (_e) {
            // Ignore exit error
          }
        }
      }
      this._syncFullscreenUI();
      this._resize();
      if (wasPseudo) {
        this._showToast('Fullscreen OFF');
      }
    }
  };

  MelonFlapGame.prototype.toggleFullscreen = function () {
    if (!this.allowFullscreen) return;
    this.setFullscreen(!this.isFullscreen());
  };

  MelonFlapGame.prototype._syncFullscreenUI = function () {
    var active = this.isFullscreen();
    if (this.el && this.el.fullscreen) {
      this.el.fullscreen.innerHTML = active ? SVG.fsExit : SVG.fsEnter;
      this.el.fullscreen.classList.toggle('mf-icon-btn-active', active);
      this.el.fullscreen.setAttribute('aria-pressed', String(active));
      this.el.fullscreen.setAttribute('title', active ? 'Exit Fullscreen (F)' : 'Enter Fullscreen (F)');
    }
    if (this.el && this.el.settingFullscreen) {
      this._applyToggleVisual(this.el.settingFullscreen, active);
    }
  };

  MelonFlapGame.prototype._applyToggleVisual = function (btn, isOn) {
    if (!btn) return;
    btn.textContent = isOn ? 'ON' : 'OFF';
    btn.classList.toggle('mf-toggle-on', Boolean(isOn));
    btn.setAttribute('aria-checked', String(Boolean(isOn)));
  };

  MelonFlapGame.prototype._syncSettingsUI = function () {
    if (!this.el) return;
    this._syncFullscreenUI();
    var muted = this.sound.isMuted();
    this._applyToggleVisual(this.el.settingMusic, !muted && this.sound.isMusicEnabled());
    this._applyToggleVisual(this.el.settingSound, !muted && this.sound.isSfxEnabled());
    this._applyToggleVisual(this.el.settingMotion, !this.reducedMotion);
    this._applyToggleVisual(this.el.settingHaptics, this.hapticsEnabled);
  };

  MelonFlapGame.prototype.openSettings = function () {
    this.settingsOpen = true;
    this._syncSettingsUI();
    this.el.settingsOverlay.classList.remove('mf-hidden');
  };

  MelonFlapGame.prototype.closeSettings = function () {
    this.settingsOpen = false;
    this.el.settingsOverlay.classList.add('mf-hidden');
    this.lastFrameTime = performance.now();
  };

  MelonFlapGame.prototype._advanceLevel = function () {
    var prevBiome = this.cfg.getLevelConfig(this.level).biomeIndex;
    this.level += 1;
    this.levelGates = 0;

    var nextCfg = this.cfg.getLevelConfig(this.level);
    var biomeChanged = nextCfg.biomeIndex !== prevBiome;
    var bonus = this.cfg.SCORING.LEVEL_CLEAR_BASE_BONUS + this.level * this.cfg.SCORING.LEVEL_CLEAR_PER_LV;
    this.score += bonus;

    this.melon.setMood('starry', 1.25);
    this.melon.invulnerableTimer = 1.05;
    this.sound.playLevelUp();
    this._vibrate([15, 25, 20]);

    var confettiCount = biomeChanged || this.level % 10 === 0 ? 52 : 22;
    this.particles.spawnCelebration(this.logicalWidth, this.cfg.LOGICAL_HEIGHT, confettiCount);
    this.particles.spawnText(this.melon.x + 26, this.melon.y - 44, 'LV ' + this.level + ' +' + bonus, '#fde047', 1.12);

    this.el.bannerBadge.textContent = biomeChanged ? 'NEW SKY BIOME' : 'LEVEL UP';
    this.el.bannerTitle.textContent = 'LV ' + padLevel(this.level) + ' / ' + this.cfg.MAX_LEVELS;
    this.el.bannerSub.textContent = nextCfg.name + ' | ' + nextCfg.tier + ' (' + nextCfg.scrollSpeed + 'px/s)';
    this.el.levelBanner.classList.remove('mf-hidden');
    this.levelBannerTimer = this.cfg.LEVEL_BANNER_DURATION;

    this._checkChallengeProgress();
    this._updateHUD();
  };

  MelonFlapGame.prototype._checkChallengeProgress = function () {
    if (this.incomingChallenge && !this.challengeBeatenThisRun && this.score > this.incomingChallenge.score) {
      this.challengeBeatenThisRun = true;
      this.el.hudChallengePill.textContent = 'BEAT ' + this.incomingChallenge.by;
      this.particles.spawnCelebration(this.logicalWidth, this.cfg.LOGICAL_HEIGHT, 36);
      this.particles.spawnText(this.melon.x + 18, this.melon.y - 62, 'TARGET BEATEN', '#4ade80', 1.12);
    }
  };

  MelonFlapGame.prototype._triggerVictory = function () {
    this.score += this.cfg.SCORING.VICTORY_BONUS;
    this.state = this.states.VICTORY;
    this.deathTimestamp = performance.now();

    this.melon.setMood('starry', 0);
    this.sound.playVictory();
    this._vibrate([30, 30, 50, 30, 70]);
    this.particles.spawnCelebration(this.logicalWidth, this.cfg.LOGICAL_HEIGHT, 110);
    this.particles.spawnSparkles(this.melon.x, this.melon.y, '#fde047', 26);

    this._finalizeRun(true);
  };

  MelonFlapGame.prototype._triggerGameOver = function () {
    this.state = this.states.GAME_OVER;
    this.deathTimestamp = performance.now();
    this.hitStopTimer = this.reducedMotion ? 0 : this.cfg.HIT_STOP_DURATION;

    this.melon.setMood('bonked', 0);
    this.melon.vy = -210;
    this.sound.playHit();
    this._vibrate([35, 25, 45]);
    this.particles.spawnBonkBurst(this.melon.x, this.melon.y);

    if (!this.reducedMotion) {
      this.shakeTimer = 0.28;
      this.shakeIntensity = 9;
      this.flashAlpha = 0.52;
    }

    this._finalizeRun(false);
  };

  MelonFlapGame.prototype._finalizeRun = function (isVictory) {
    var saved = this.storage.recordRun({
      score: this.score,
      totalGates: this.totalGates,
      bestStreak: this.bestStreak,
      level: this.level,
      victory: isVictory
    });
    this.isNewBest = saved.isNewBest;

    var self = this;
    var lbResult = this.leaderboard.recordRun(
      {
        name: saved.stats.playerName,
        score: this.score,
        level: this.level,
        gates: this.totalGates,
        stars: this.starsCollected,
        bestStreak: this.bestStreak,
        perfects: this.perfects,
        victory: isVictory,
        deviceType: detectDeviceType()
      },
      function (remoteUpdate) {
        if (remoteUpdate.entryId) {
          self.lastRunEntryId = remoteUpdate.entryId;
        }
        self.lastRunRank = remoteUpdate.rank;
        self._updateDbStatusBadges();
        if (self.state === self.states.GAME_OVER || self.state === self.states.VICTORY) {
          self._updateRankBadge();
          self._refreshShareLinkDisplay();
          self._renderResultLeaderboard(true);
        }
      }
    );

    this.lastRunEntryId = lbResult.entryId;
    this.lastRunRank = lbResult.rank;
    this.lbFilterMode = 'all';

    this._showResultScreen(isVictory, saved.stats);
  };

  MelonFlapGame.prototype._updateRankBadge = function () {
    var total = Math.max(1, this.leaderboard.getTotalRuns());
    if (this.lastRunRank > 0 && this.lastRunRank <= 100) {
      this.el.resultRankBadge.textContent = 'RANK ' + padRank(this.lastRunRank) + ' / ' + total.toLocaleString();
      this.el.resultRankBadge.classList.remove('mf-rank-outside');
    } else if (this.lastRunRank > 100) {
      this.el.resultRankBadge.textContent = 'RANK #' + this.lastRunRank.toLocaleString() + ' / ' + total.toLocaleString();
      this.el.resultRankBadge.classList.add('mf-rank-outside');
    } else {
      var cutoff = this.leaderboard.getCutoffScore();
      this.el.resultRankBadge.textContent = 'OUTSIDE TOP 100 (NEED >' + cutoff.toLocaleString() + ')';
      this.el.resultRankBadge.classList.add('mf-rank-outside');
    }
  };

  MelonFlapGame.prototype._refreshShareLinkDisplay = function () {
    this.activeShareUrl = this._buildShareUrl();
    this.el.shareHref.href = this.activeShareUrl;
    this.el.shareHref.textContent = this.activeShareUrl;
  };

  MelonFlapGame.prototype._showResultScreen = function (isVictory, stats) {
    this._hideAllOverlays();
    this.el.pause.classList.add('mf-hidden');

    var medal = this._computeMedal(isVictory);
    var lvlCfg = this.cfg.getLevelConfig(this.level);

    if (medal) {
      this.el.resultTierBadge.textContent = medal.code;
      this.el.resultTierBadge.style.background = medal.bg;
      this.el.resultTierBadge.style.color = medal.fg;
    } else {
      this.el.resultTierBadge.textContent = 'MELON';
      this.el.resultTierBadge.style.background = '#16a34a';
      this.el.resultTierBadge.style.color = '#ffffff';
    }

    this.el.newBestBadge.classList.toggle('mf-hidden', !this.isNewBest);
    this._updateRankBadge();
    this._updateDbStatusBadges();

    if (isVictory) {
      this.el.resultHeading.textContent = '288/288 SKY LEGEND';
      this.el.resultSub.textContent = 'Cleared all 288 levels | ' + lvlCfg.name;
      this.el.retryBtn.textContent = 'PLAY AGAIN [SPACE]';
    } else {
      this.el.resultHeading.textContent = medal ? medal.name.toUpperCase() : 'RUN COMPLETE';
      this.el.resultSub.textContent = 'LV ' + padLevel(this.level) + '/288 | ' + lvlCfg.name + ' (' + lvlCfg.tier + ')';
      this.el.retryBtn.textContent = 'PLAY AGAIN [SPACE]';
    }

    this.el.resScore.textContent = this.score.toLocaleString();
    this.el.resBest.textContent = stats.bestScore.toLocaleString();
    this.el.resLevel.textContent = this.level + '/288';
    this.el.resGates.textContent = String(this.totalGates);
    this.el.resStars.textContent = String(this.starsCollected);
    this.el.resStreak.textContent = String(this.bestStreak);
    this.el.resNameInput.value = stats.playerName;

    this._refreshShareLinkDisplay();
    this.el.resultOverlay.classList.remove('mf-hidden');
    this._renderResultLeaderboard(true);
  };

  MelonFlapGame.prototype._renderResultLeaderboard = function (scrollToPlayer) {
    this.el.lbTabAll.classList.toggle('mf-active', this.lbFilterMode === 'all');
    this.el.lbTabTop10.classList.toggle('mf-active', this.lbFilterMode === 'top10');

    var limit = this.lbFilterMode === 'top10' ? 10 : 100;
    this._populateLeaderboardBody(this.el.resLbBody, this.leaderboard.getEntries(), this.lastRunEntryId, limit);

    if (scrollToPlayer && this.lastRunEntryId) {
      var activeRow = this.el.resLbBody.querySelector('.mf-lb-row-me');
      if (activeRow && typeof activeRow.scrollIntoView === 'function') {
        activeRow.scrollIntoView({ block: 'center', behavior: this.reducedMotion ? 'auto' : 'smooth' });
      }
    }
  };

  MelonFlapGame.prototype._populateLeaderboardBody = function (tbody, entries, highlightId, limit) {
    if (!entries || entries.length === 0) {
      tbody.innerHTML = '<tr><td colspan="5" class="mf-lb-empty">No scores recorded yet. Play a round to claim #001.</td></tr>';
      return;
    }

    var maxRows = Math.min(entries.length, limit || 100);
    var rows = [];
    for (var i = 0; i < maxRows; i++) {
      var item = entries[i];
      var rank = i + 1;
      var isMe = highlightId && item.id === highlightId;
      var rankClass = rank === 1 ? 'mf-lb-rank mf-rk-1' : (rank === 2 ? 'mf-lb-rank mf-rk-2' : (rank === 3 ? 'mf-lb-rank mf-rk-3' : 'mf-lb-rank'));
      var rowClass = isMe ? 'mf-lb-row-me' : '';

      rows.push(
        '<tr class="' + rowClass + '">' +
          '<td class="' + rankClass + '">' + padRank(rank) + '</td>' +
          '<td class="mf-lb-name">' + escapeHtml(item.name) + (isMe ? ' [YOU]' : '') + '</td>' +
          '<td class="mf-lb-lvl">' + padLevel(item.level) + '</td>' +
          '<td class="mf-lb-gates">' + item.gates + '</td>' +
          '<td class="mf-lb-score mf-num">' + Number(item.score).toLocaleString() + '</td>' +
        '</tr>'
      );
    }
    tbody.innerHTML = rows.join('');
  };

  MelonFlapGame.prototype._computeMedal = function (isVictory) {
    if (isVictory) return this.cfg.MEDALS[0];
    for (var i = 0; i < this.cfg.MEDALS.length; i++) {
      if (this.level >= this.cfg.MEDALS[i].minLevel) {
        return this.cfg.MEDALS[i];
      }
    }
    return null;
  };

  MelonFlapGame.prototype._shareScore = function () {
    var shareUrl = this._buildShareUrl();
    this.activeShareUrl = shareUrl;
    var isVictory = this.state === this.states.VICTORY;
    var rankStr = this.lastRunRank > 0 ? 'Rank ' + padRank(this.lastRunRank) : 'Unranked';

    var shareText =
      'Melon Flap: Cloud Hop\n' +
      (isVictory
        ? '288/288 Sky Legend\n'
        : rankStr + ' | LV ' + padLevel(this.level) + '/288\n') +
      'Score: ' + this.score.toLocaleString() + ' | Gates: ' + this.totalGates + ' | Stars: ' + this.starsCollected + '\n' +
      'Challenge link: ' + shareUrl;

    var self = this;
    if (navigator.share) {
      navigator.share({
        title: 'Melon Flap: Cloud Hop — ' + this.score.toLocaleString() + ' pts',
        text: shareText,
        url: shareUrl
      }).catch(function () {
        self._copyToClipboard(shareText, 'Challenge text and link copied');
      });
    } else {
      this._copyToClipboard(shareText, 'Challenge text and link copied');
    }
  };

  MelonFlapGame.prototype._copyShareableLinkOnly = function () {
    var shareUrl = this._buildShareUrl();
    this.activeShareUrl = shareUrl;
    this._copyToClipboard(shareUrl, 'Shareable link copied');
  };

  MelonFlapGame.prototype._copyToClipboard = function (text, toastMsg) {
    var self = this;
    var successText = toastMsg || 'Copied to clipboard';
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(
        function () {
          self._showToast(successText);
        },
        function () {
          self._fallbackCopy(text, successText);
        }
      );
    } else {
      this._fallbackCopy(text, successText);
    }
  };

  MelonFlapGame.prototype._fallbackCopy = function (text, successText) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      this._showToast(successText);
    } catch (_e) {
      this._showToast('Copy the link displayed above');
    }
  };

  MelonFlapGame.prototype._showToast = function (msg) {
    var self = this;
    this.el.toast.textContent = msg;
    this.el.toast.classList.remove('mf-hidden');
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(function () {
      self.el.toast.classList.add('mf-hidden');
    }, 2400);
  };

  MelonFlapGame.prototype._hideAllOverlays = function () {
    this.el.menuOverlay.classList.add('mf-hidden');
    this.el.boardOverlay.classList.add('mf-hidden');
    this.el.pauseOverlay.classList.add('mf-hidden');
    this.el.settingsOverlay.classList.add('mf-hidden');
    this.el.resultOverlay.classList.add('mf-hidden');
    this.el.readyPrompt.classList.add('mf-hidden');
    this.el.levelBanner.classList.add('mf-hidden');
    this.settingsOpen = false;
  };

  MelonFlapGame.prototype._syncMenuUI = function () {
    var stats = this.storage.getStats();
    this.el.menuNameInput.value = stats.playerName;
    this.el.menuBestScore.textContent = stats.bestScore.toLocaleString();
    this.el.menuHighestLevel.textContent = stats.highestLevel + '/288';
    this.el.menuBestStreak.textContent = String(stats.bestStreak);
  };

  MelonFlapGame.prototype._updateHUD = function () {
    var lvlCfg = this.cfg.getLevelConfig(this.level);
    var pct = Math.min(100, Math.round((this.levelGates / lvlCfg.gatesToClear) * 100));

    this.el.levelTag.textContent = 'LV ' + padLevel(this.level) + '/' + this.cfg.MAX_LEVELS;
    this.el.levelName.textContent = lvlCfg.name;
    this.el.levelPill.style.setProperty('--mf-badge', lvlCfg.palette.badgeBg);

    this.el.progressFill.style.width = pct + '%';
    this.el.progressLabel.textContent = this.levelGates + '/' + lvlCfg.gatesToClear;
    this.el.scoreValue.textContent = this.score.toLocaleString();

    if (this.streak >= 2 && this.state === this.states.PLAYING) {
      this.el.streakBadge.textContent = 'STREAK x' + this.streak;
      this.el.streakBadge.classList.remove('mf-hidden');
    } else {
      this.el.streakBadge.classList.add('mf-hidden');
    }
  };

  // =========================================================================
  // FIXED-TIMESTEP SIMULATION & RENDERING LOOP
  // =========================================================================

  MelonFlapGame.prototype._loop = function (now) {
    if (this.destroyed) return;

    var rawDt = (now - this.lastFrameTime) / 1000;
    this.lastFrameTime = now;
    var clampedDt = Math.min(Math.max(rawDt, 0), this.cfg.MAX_FRAME_DT);

    if (this.state !== this.states.PAUSED && !this.settingsOpen) {
      this.accumulator += clampedDt;
      var fixedDt = this.cfg.FIXED_DT;
      while (this.accumulator >= fixedDt) {
        this._step(fixedDt);
        this.accumulator -= fixedDt;
      }
    }

    this._render();
    this.rafId = global.requestAnimationFrame(this._loop);
  };

  MelonFlapGame.prototype._step = function (dt) {
    var levelCfg = this.cfg.getLevelConfig(this.level);
    var playH = this.cfg.LOGICAL_HEIGHT;
    var groundY = playH - this.cfg.GROUND_HEIGHT;
    var hitboxR = this.cfg.PLAYER.HITBOX_RADIUS;

    if (this.hitStopTimer > 0) {
      this.hitStopTimer = Math.max(0, this.hitStopTimer - dt);
      return;
    }

    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    }
    if (this.flashAlpha > 0) {
      this.flashAlpha = Math.max(0, this.flashAlpha - dt * 2.2);
    }
    if (this.levelBannerTimer > 0) {
      this.levelBannerTimer -= dt;
      if (this.levelBannerTimer <= 0) {
        this.el.levelBanner.classList.add('mf-hidden');
      }
    }

    if (this.state === this.states.MENU || this.state === this.states.READY) {
      this.sky.update(dt, levelCfg.scrollSpeed * 0.45, this.level, this.logicalWidth);
      this.melon.updateIdle(dt, groundY * 0.48);
      this.particles.update(dt, this.logicalWidth, playH, levelCfg.windStrength * 0.35);
      return;
    }

    if (this.state === this.states.PLAYING) {
      this.sky.update(dt, levelCfg.scrollSpeed, this.level, this.logicalWidth);
      this.melon.updatePhysics(dt, levelCfg.gravity);

      if (this.melon.y < this.cfg.CEILING_PADDING + hitboxR) {
        this.melon.y = this.cfg.CEILING_PADDING + hitboxR;
        if (this.melon.vy < 0) this.melon.vy = 0;
      }

      var canSpawn = true;
      if (this.level >= this.cfg.MAX_LEVELS) {
        var remaining = levelCfg.gatesToClear - this.levelGates;
        var activeUnpassed = 0;
        for (var i = 0; i < this.obstacles.gates.length; i++) {
          if (!this.obstacles.gates[i].passed) activeUnpassed++;
        }
        canSpawn = activeUnpassed < remaining;
      }

      this.obstacles.update(dt, levelCfg, this.logicalWidth, playH, canSpawn);
      this.particles.update(dt, this.logicalWidth, playH, levelCfg.windStrength);

      var self = this;
      this.obstacles.checkScoringAndPickups(this.melon.x, this.melon.y, hitboxR + 6, {
        onStar: function (sx, sy) {
          var starPts = levelCfg.starValue;
          self.starsCollected += 1;
          self.score += starPts;
          self.sound.playStar();
          self._vibrate(10);
          self.melon.setMood('starry', 0.45);
          self.particles.spawnSparkles(sx, sy, '#fde047', 14);
          self.particles.spawnText(sx, sy - 18, '+' + starPts + ' STAR', '#fef08a', 1.02);
          self._checkChallengeProgress();
          self._updateHUD();
        },
        onGatePass: function (_gate, isPerfect) {
          self.levelGates += 1;
          self.totalGates += 1;
          self.streak += 1;
          if (self.streak > self.bestStreak) self.bestStreak = self.streak;

          var pts = levelCfg.gateValue + Math.min(self.streak - 1, 15) * self.cfg.SCORING.STREAK_STEP_BONUS;
          if (isPerfect) {
            self.perfects += 1;
            pts += self.cfg.SCORING.PERFECT_BONUS;
            self.particles.spawnSparkles(self.melon.x + 12, self.melon.y, '#38bdf8', 10);
            self.particles.spawnText(self.melon.x + 16, self.melon.y - 34, 'PERFECT +' + pts, '#38bdf8', 1.02);
          } else {
            self.particles.spawnText(self.melon.x + 14, self.melon.y - 30, '+' + pts, '#ffffff', 0.92);
          }
          self.score += pts;
          self.sound.playScore(self.streak);
          self._checkChallengeProgress();
          self._updateHUD();

          if (self.levelGates >= levelCfg.gatesToClear) {
            if (self.level < self.cfg.MAX_LEVELS) {
              self._advanceLevel();
            } else {
              self._triggerVictory();
            }
          }
        }
      });

      if (this.state === this.states.PLAYING && this.melon.invulnerableTimer <= 0) {
        var hitGround = this.melon.y + hitboxR >= groundY + 4;
        var hitPillar = this.obstacles.checkCollision(this.melon.x, this.melon.y, hitboxR, playH);
        if (hitGround || hitPillar) {
          this._triggerGameOver();
        }
      }
      return;
    }

    if (this.state === this.states.GAME_OVER) {
      this.melon.updateFallOnly(dt, levelCfg.gravity, groundY - hitboxR + 4);
      this.particles.update(dt, this.logicalWidth, playH, 0);
      return;
    }

    if (this.state === this.states.VICTORY) {
      this.sky.update(dt, levelCfg.scrollSpeed * 0.35, this.cfg.MAX_LEVELS, this.logicalWidth);
      this.melon.updateIdle(dt, groundY * 0.44);
      this.particles.update(dt, this.logicalWidth, playH, 0.3);
    }
  };

  MelonFlapGame.prototype._render = function () {
    var ctx = this.ctx;
    var playH = this.cfg.LOGICAL_HEIGHT;
    var palette = this.sky.getActivePalette();

    ctx.save();
    ctx.setTransform(this.dpr * this.scale, 0, 0, this.dpr * this.scale, 0, 0);

    if (this.playOffsetY > 0) {
      ctx.fillStyle = palette.skyTop;
      ctx.fillRect(0, 0, this.logicalWidth, this.playOffsetY + 4);
      ctx.fillStyle = palette.groundBottom;
      ctx.fillRect(0, this.playOffsetY + playH - 4, this.logicalWidth, this.canvasLogicalHeight - (this.playOffsetY + playH) + 8);
    }

    var shakeX = 0;
    var shakeY = 0;
    if (this.shakeTimer > 0 && !this.reducedMotion) {
      var mag = this.shakeIntensity * (this.shakeTimer / 0.28);
      shakeX = (Math.random() - 0.5) * mag * 2;
      shakeY = (Math.random() - 0.5) * mag * 2;
    }

    ctx.translate(shakeX, this.playOffsetY + shakeY);

    this.sky.renderBackground(ctx, this.logicalWidth, playH, palette);
    this.obstacles.render(ctx, palette, playH);
    this.sky.renderGround(ctx, this.logicalWidth, playH, palette);
    this.particles.render(ctx);
    this.melon.render(ctx);

    if (this.flashAlpha > 0.01) {
      ctx.fillStyle = 'rgba(255, 255, 255, ' + this.flashAlpha.toFixed(3) + ')';
      ctx.fillRect(-20, -this.playOffsetY - 20, this.logicalWidth + 40, this.canvasLogicalHeight + 40);
    }

    ctx.restore();
  };

  MelonFlapGame.prototype.destroy = function () {
    this.destroyed = true;
    if (this.rafId) {
      global.cancelAnimationFrame(this.rafId);
    }
    if (this._resizeObserver) {
      this._resizeObserver.disconnect();
    }
    if (this.pseudoFullscreen) {
      this._setPseudoFullscreen(false);
    }
    if (this.sound && typeof this.sound.destroy === 'function') {
      this.sound.destroy();
    }
    global.removeEventListener('resize', this._onWindowResize);
    global.removeEventListener('hashchange', this._onHashChange);
    global.removeEventListener('keydown', this._onKeyDown);
    document.removeEventListener('visibilitychange', this._onVisibilityChange);
    document.removeEventListener('fullscreenchange', this._onFullscreenChange);
    document.removeEventListener('webkitfullscreenchange', this._onFullscreenChange);
    document.removeEventListener('pointerdown', this._onDocPointerDown);
    this.container.removeEventListener('focusin', this._onFocusIn);
    if (this.el && this.el.stage) {
      this.el.stage.removeEventListener('pointerdown', this._onStagePointerDown);
    }
    clearTimeout(this._toastTimer);
    this.container.innerHTML = '';
  };

  MelonFlap.mount = function (containerOrSelector, options) {
    var el =
      typeof containerOrSelector === 'string'
        ? document.querySelector(containerOrSelector)
        : containerOrSelector;
    if (!el) return null;
    return new MelonFlapGame(el, options);
  };

  MelonFlap.mountAll = function () {
    var nodes = document.querySelectorAll('[data-melon-flap-auto]');
    var instances = [];
    for (var i = 0; i < nodes.length; i++) {
      var node = nodes[i];
      if (node.getAttribute('data-mf-mounted') === 'true') continue;
      node.setAttribute('data-mf-mounted', 'true');
      var rawLv = parseInt(node.getAttribute('data-level') || '1', 10);
      var opts = {
        embedded: node.getAttribute('data-embedded') === 'true',
        startLevel: isNaN(rawLv) ? 1 : Math.max(1, Math.min(288, rawLv)),
        fullscreen: node.getAttribute('data-fullscreen') !== 'false',
        sound: node.getAttribute('data-sound') || 'on',
        music: node.getAttribute('data-music') || 'on',
        shareUrl: node.getAttribute('data-share-url') || '',
        leaderboardUrl: node.getAttribute('data-leaderboard-url') || '',
        wpNonce: node.getAttribute('data-wp-nonce') || ''
      };
      instances.push(new MelonFlapGame(node, opts));
    }
    return instances;
  };

  MelonFlap.Game = MelonFlapGame;
})(window);
