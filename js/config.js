/**
 * Melon Flap: Cloud Hop — Centralized Game Configuration (v3.0)
 * Supports 288 escalating levels across 12 distinct sky biomes,
 * Fira Code typography, Top 100 database ranking, and responsive physics.
 */
(function (global) {
  'use strict';

  var MelonFlap = (global.MelonFlap = global.MelonFlap || {});

  var MAX_LEVELS = 288;

  // 12 Sky Biomes x 24 Levels Each = 288 Total Levels
  var BIOMES = [
    {
      name: 'Sunny Cumulus',
      palette: {
        skyTop: '#2563eb', skyMid: '#60a5fa', skyBottom: '#dbeafe',
        sunCore: '#fef9c3', sunGlow: 'rgba(254, 240, 138, 0.5)',
        cloudFar: 'rgba(255, 255, 255, 0.52)', cloudMid: 'rgba(255, 255, 255, 0.82)', cloudNear: '#ffffff',
        pillarBodyTop: '#f0f9ff', pillarBodyBottom: '#bae6fd', pillarShade: '#7dd3fc',
        pillarBorder: '#0284c7', pillarCap: '#ffffff', pillarAccent: '#f59e0b',
        groundTop: '#ffffff', groundMid: '#e0f2fe', groundBottom: '#bae6fd',
        groundShadow: 'rgba(2, 132, 199, 0.28)', starColor: '#fde047', badgeBg: '#0284c7',
        starsAlpha: 0
      }
    },
    {
      name: 'Mint Breeze',
      palette: {
        skyTop: '#0d9488', skyMid: '#2dd4bf', skyBottom: '#ccfbf1',
        sunCore: '#fefce8', sunGlow: 'rgba(254, 249, 195, 0.45)',
        cloudFar: 'rgba(240, 253, 250, 0.5)', cloudMid: 'rgba(240, 253, 250, 0.8)', cloudNear: '#ffffff',
        pillarBodyTop: '#f0fdfa', pillarBodyBottom: '#99f6e4', pillarShade: '#5eead4',
        pillarBorder: '#0f766e', pillarCap: '#ffffff', pillarAccent: '#10b981',
        groundTop: '#f0fdfa', groundMid: '#ccfbf1', groundBottom: '#99f6e4',
        groundShadow: 'rgba(15, 118, 110, 0.25)', starColor: '#fde047', badgeBg: '#0d9488',
        starsAlpha: 0
      }
    },
    {
      name: 'Golden Meadow',
      palette: {
        skyTop: '#0284c7', skyMid: '#38bdf8', skyBottom: '#fef08a',
        sunCore: '#fffbeb', sunGlow: 'rgba(253, 224, 71, 0.55)',
        cloudFar: 'rgba(255, 251, 235, 0.52)', cloudMid: 'rgba(255, 251, 235, 0.82)', cloudNear: '#fffbeb',
        pillarBodyTop: '#fffbeb', pillarBodyBottom: '#fde68a', pillarShade: '#fcd34d',
        pillarBorder: '#d97706', pillarCap: '#ffffff', pillarAccent: '#f97316',
        groundTop: '#fffbeb', groundMid: '#fef3c7', groundBottom: '#fde68a',
        groundShadow: 'rgba(217, 119, 6, 0.25)', starColor: '#fef08a', badgeBg: '#d97706',
        starsAlpha: 0.08
      }
    },
    {
      name: 'Peach Horizon',
      palette: {
        skyTop: '#7c2d12', skyMid: '#f97316', skyBottom: '#fed7aa',
        sunCore: '#fef9c3', sunGlow: 'rgba(251, 146, 60, 0.56)',
        cloudFar: 'rgba(255, 237, 213, 0.44)', cloudMid: 'rgba(255, 237, 213, 0.74)', cloudNear: '#fff7ed',
        pillarBodyTop: '#fff7ed', pillarBodyBottom: '#fed7aa', pillarShade: '#fdba74',
        pillarBorder: '#c2410c', pillarCap: '#fff7ed', pillarAccent: '#ea580c',
        groundTop: '#fff7ed', groundMid: '#ffedd5', groundBottom: '#fed7aa',
        groundShadow: 'rgba(194, 65, 12, 0.28)', starColor: '#fef08a', badgeBg: '#ea580c',
        starsAlpha: 0.25
      }
    },
    {
      name: 'Berry Dusk',
      palette: {
        skyTop: '#4c0519', skyMid: '#db2777', skyBottom: '#fda4af',
        sunCore: '#fef08a', sunGlow: 'rgba(244, 114, 182, 0.52)',
        cloudFar: 'rgba(255, 228, 230, 0.36)', cloudMid: 'rgba(254, 205, 211, 0.68)', cloudNear: '#fff1f2',
        pillarBodyTop: '#fff1f2', pillarBodyBottom: '#fecdd3', pillarShade: '#fda4af',
        pillarBorder: '#be123c', pillarCap: '#fff1f2', pillarAccent: '#f43f5e',
        groundTop: '#fff1f2', groundMid: '#ffe4e6', groundBottom: '#fecdd3',
        groundShadow: 'rgba(190, 18, 60, 0.28)', starColor: '#fde047', badgeBg: '#db2777',
        starsAlpha: 0.48
      }
    },
    {
      name: 'Violet Stratosphere',
      palette: {
        skyTop: '#2e1065', skyMid: '#7c3aed', skyBottom: '#f472b6',
        sunCore: '#fef08a', sunGlow: 'rgba(192, 132, 252, 0.5)',
        cloudFar: 'rgba(243, 232, 255, 0.34)', cloudMid: 'rgba(233, 213, 255, 0.64)', cloudNear: '#faf5ff',
        pillarBodyTop: '#faf5ff', pillarBodyBottom: '#e9d5ff', pillarShade: '#c084fc',
        pillarBorder: '#7e22ce', pillarCap: '#faf5ff', pillarAccent: '#ec4899',
        groundTop: '#faf5ff', groundMid: '#f3e8ff', groundBottom: '#e9d5ff',
        groundShadow: 'rgba(126, 34, 206, 0.3)', starColor: '#fef08a', badgeBg: '#7c3aed',
        starsAlpha: 0.72
      }
    },
    {
      name: 'Aurora Drift',
      palette: {
        skyTop: '#064e3b', skyMid: '#059669', skyBottom: '#6ee7b7',
        sunCore: '#d1fae5', sunGlow: 'rgba(52, 211, 153, 0.45)',
        cloudFar: 'rgba(209, 250, 229, 0.32)', cloudMid: 'rgba(167, 243, 208, 0.62)', cloudNear: '#ecfdf5',
        pillarBodyTop: '#ecfdf5', pillarBodyBottom: '#a7f3d0', pillarShade: '#34d399',
        pillarBorder: '#047857', pillarCap: '#ecfdf5', pillarAccent: '#14b8a6',
        groundTop: '#ecfdf5', groundMid: '#d1fae5', groundBottom: '#a7f3d0',
        groundShadow: 'rgba(4, 120, 87, 0.3)', starColor: '#fef9c3', badgeBg: '#059669',
        starsAlpha: 0.85
      }
    },
    {
      name: 'Crimson Tempest',
      palette: {
        skyTop: '#450a0a', skyMid: '#b91c1c', skyBottom: '#fb923c',
        sunCore: '#fed7aa', sunGlow: 'rgba(248, 113, 113, 0.5)',
        cloudFar: 'rgba(254, 226, 226, 0.3)', cloudMid: 'rgba(254, 202, 202, 0.58)', cloudNear: '#fef2f2',
        pillarBodyTop: '#fef2f2', pillarBodyBottom: '#fecaca', pillarShade: '#f87171',
        pillarBorder: '#991b1b', pillarCap: '#fef2f2', pillarAccent: '#f97316',
        groundTop: '#fef2f2', groundMid: '#fee2e2', groundBottom: '#fecaca',
        groundShadow: 'rgba(153, 27, 27, 0.34)', starColor: '#fde047', badgeBg: '#dc2626',
        starsAlpha: 0.65
      }
    },
    {
      name: 'Cyber Nebula',
      palette: {
        skyTop: '#0f172a', skyMid: '#312e81', skyBottom: '#06b6d4',
        sunCore: '#cffafe', sunGlow: 'rgba(34, 211, 238, 0.45)',
        cloudFar: 'rgba(207, 250, 254, 0.28)', cloudMid: 'rgba(165, 243, 252, 0.55)', cloudNear: '#ecfeff',
        pillarBodyTop: '#ecfeff', pillarBodyBottom: '#a5f3fc', pillarShade: '#22d3ee',
        pillarBorder: '#0e7490', pillarCap: '#ecfeff', pillarAccent: '#e879f9',
        groundTop: '#ecfeff', groundMid: '#cffafe', groundBottom: '#a5f3fc',
        groundShadow: 'rgba(14, 116, 144, 0.34)', starColor: '#fde047', badgeBg: '#0891b2',
        starsAlpha: 0.95
      }
    },
    {
      name: 'Lunar Frost',
      palette: {
        skyTop: '#1e293b', skyMid: '#475569', skyBottom: '#cbd5e1',
        sunCore: '#f8fafc', sunGlow: 'rgba(226, 232, 240, 0.5)',
        cloudFar: 'rgba(241, 245, 249, 0.35)', cloudMid: 'rgba(226, 232, 240, 0.66)', cloudNear: '#f8fafc',
        pillarBodyTop: '#f8fafc', pillarBodyBottom: '#cbd5e1', pillarShade: '#94a3b8',
        pillarBorder: '#334155', pillarCap: '#ffffff', pillarAccent: '#38bdf8',
        groundTop: '#ffffff', groundMid: '#f1f5f9', groundBottom: '#cbd5e1',
        groundShadow: 'rgba(51, 65, 85, 0.3)', starColor: '#e0f2fe', badgeBg: '#475569',
        starsAlpha: 0.9
      }
    },
    {
      name: 'Solar Corona',
      palette: {
        skyTop: '#78350f', skyMid: '#ea580c', skyBottom: '#fde047',
        sunCore: '#ffffff', sunGlow: 'rgba(253, 224, 71, 0.65)',
        cloudFar: 'rgba(254, 249, 195, 0.35)', cloudMid: 'rgba(254, 240, 138, 0.68)', cloudNear: '#fefce8',
        pillarBodyTop: '#fefce8', pillarBodyBottom: '#fde047', pillarShade: '#facc15',
        pillarBorder: '#b45309', pillarCap: '#fffbeb', pillarAccent: '#ef4444',
        groundTop: '#fffbeb', groundMid: '#fef3c7', groundBottom: '#fde68a',
        groundShadow: 'rgba(180, 83, 9, 0.32)', starColor: '#ffffff', badgeBg: '#d97706',
        starsAlpha: 0.45
      }
    },
    {
      name: 'Celestial Apex',
      palette: {
        skyTop: '#020617', skyMid: '#1e1b4b', skyBottom: '#701a75',
        sunCore: '#fef08a', sunGlow: 'rgba(250, 204, 21, 0.55)',
        cloudFar: 'rgba(254, 240, 138, 0.24)', cloudMid: 'rgba(245, 208, 254, 0.5)', cloudNear: '#fdf4ff',
        pillarBodyTop: '#fefce8', pillarBodyBottom: '#fde68a', pillarShade: '#f59e0b',
        pillarBorder: '#ca8a04', pillarCap: '#fffbeb', pillarAccent: '#a855f7',
        groundTop: '#fdf4ff', groundMid: '#f5d0fe', groundBottom: '#e879f9',
        groundShadow: 'rgba(162, 28, 175, 0.36)', starColor: '#fde047', badgeBg: '#9333ea',
        starsAlpha: 1.0
      }
    }
  ];

  var levelCache = {};

  function getLevelConfig(rawLevel) {
    var level = Math.max(1, Math.min(MAX_LEVELS, Math.floor(Number(rawLevel) || 1)));
    if (levelCache[level]) {
      return levelCache[level];
    }

    var p = (level - 1) / (MAX_LEVELS - 1);
    var curve = Math.pow(p, 0.72);

    var biomeIndex = Math.min(BIOMES.length - 1, Math.floor((level - 1) / 24));
    var biome = BIOMES[biomeIndex];

    var gatesToClear = level <= 10 ? 5 : (level <= 50 ? 6 : (level <= 144 ? 7 : 8));
    var scrollSpeed = Math.round(188 + curve * 157);
    var gapHeight = Math.round(182 - curve * 64);
    var gateSpacing = Math.round(316 - curve * 72);
    var gravity = Math.round(1190 + curve * 370);
    var flapImpulse = -Math.round(418 * Math.sqrt(gravity / 1190));

    var movingGateChance = level === 1 ? 0 : Math.min(0.92, 0.16 + Math.pow((level - 1) / 287, 0.65) * 0.76);
    var movingAmplitude = level === 1 ? 0 : Math.round(22 + curve * 42);
    var movingSpeed = level === 1 ? 0 : Number((1.15 + curve * 1.8).toFixed(2));

    var starChance = Math.min(0.75, 0.42 + p * 0.33);
    var starValue = 50 + Math.floor((level - 1) / 12) * 10;
    var gateValue = 100 + Math.floor((level - 1) / 8) * 10;
    var windStrength = level <= 2 ? 0 : Number((0.25 + curve * 1.95).toFixed(2));

    var tierName =
      level <= 24 ? 'ROOKIE' :
      level <= 72 ? 'SKILLED' :
      level <= 144 ? 'VETERAN' :
      level <= 216 ? 'ELITE' :
      level <= 264 ? 'MASTER' : 'APEX';

    var cfg = {
      id: level,
      name: biome.name,
      tier: tierName,
      biomeIndex: biomeIndex,
      gatesToClear: gatesToClear,
      scrollSpeed: scrollSpeed,
      gravity: gravity,
      flapImpulse: flapImpulse,
      gapHeight: gapHeight,
      gateSpacing: gateSpacing,
      movingGateChance: movingGateChance,
      movingAmplitude: movingAmplitude,
      movingSpeed: movingSpeed,
      starChance: starChance,
      starValue: starValue,
      gateValue: gateValue,
      windStrength: windStrength,
      palette: biome.palette
    };

    levelCache[level] = cfg;
    return cfg;
  }

  var CONFIG = {
    VERSION: '3.1.0',
    GAME_TITLE: 'Melon Flap: Cloud Hop',
    FONT_FAMILY: '"Fira Code", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
    MAX_LEVELS: MAX_LEVELS,
    LEADERBOARD_SIZE: 100,

    LOGICAL_HEIGHT: 720,
    MIN_LOGICAL_WIDTH: 400,
    MAX_LOGICAL_WIDTH: 1080,
    GROUND_HEIGHT: 84,
    CEILING_PADDING: 28,

    FIXED_DT: 1 / 120,
    MAX_FRAME_DT: 0.05,

    PLAYER: {
      VISUAL_RADIUS: 27,
      HITBOX_RADIUS: 18.5,
      MAX_FALL_SPEED: 680,
      MIN_ROTATION: -0.46,
      MAX_ROTATION: 1.08,
      FLAP_COOLDOWN: 0.072,
      SQUASH_X: 0.84,
      SQUASH_Y: 1.18,
      SPRING_RECOVERY: 13.0
    },

    OBSTACLE: {
      WIDTH: 76,
      CAP_OVERHANG: 12,
      CAP_HEIGHT: 34,
      MIN_MARGIN_TOP: 90,
      MIN_MARGIN_BOTTOM: 102,
      PERFECT_CENTER_THRESHOLD: 26
    },

    SCORING: {
      PERFECT_BONUS: 30,
      STREAK_STEP_BONUS: 12,
      LEVEL_CLEAR_BASE_BONUS: 200,
      LEVEL_CLEAR_PER_LV: 15,
      VICTORY_BONUS: 10000
    },

    MEDALS: [
      { id: 'apex',    name: 'Apex Legend',  code: 'APEX',    minLevel: 288, bg: '#7c3aed', fg: '#fef08a' },
      { id: 'diamond', name: 'Diamond Tier', code: 'DIAMOND', minLevel: 144, bg: '#0284c7', fg: '#e0f2fe' },
      { id: 'gold',    name: 'Gold Tier',    code: 'GOLD',    minLevel: 48,  bg: '#ca8a04', fg: '#fef9c3' },
      { id: 'silver',  name: 'Silver Tier',  code: 'SILVER',  minLevel: 12,  bg: '#475569', fg: '#f1f5f9' },
      { id: 'bronze',  name: 'Bronze Tier',  code: 'BRONZE',  minLevel: 2,   bg: '#c2410c', fg: '#ffedd5' }
    ],

    BIOMES: BIOMES,
    getLevelConfig: getLevelConfig,

    STATES: {
      MENU: 'MENU',
      READY: 'READY',
      PLAYING: 'PLAYING',
      PAUSED: 'PAUSED',
      GAME_OVER: 'GAME_OVER',
      VICTORY: 'VICTORY'
    },

    STORAGE_KEY: 'melon_flap_cloud_hop_v3',
    LEADERBOARD_STORAGE_KEY: 'melon_flap_runs_v3',

    DEATH_INPUT_LOCK_MS: 360,
    HIT_STOP_DURATION: 0.048,
    LEVEL_BANNER_DURATION: 1.65,
    TRANSITION_SPEED: 1.35
  };

  MelonFlap.CONFIG = CONFIG;
})(window);
