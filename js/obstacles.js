/**
 * Melon Flap: Cloud Hop — Cloud Gate Obstacle & Collectible Star Manager
 * Generates fair, smooth cloud pillar gates with Level 1 static clouds
 * and Level 2 moving storm-cloud gates + optional floating Sky Stars.
 */
(function (global) {
  'use strict';

  var MelonFlap = (global.MelonFlap = global.MelonFlap || {});

  function ObstacleManager() {
    this.gates = [];
    this.lastGapY = 300;
    this.spawnedInLevel = 0;
  }

  ObstacleManager.prototype.reset = function () {
    this.gates.length = 0;
    this.lastGapY = 300;
    this.spawnedInLevel = 0;
  };

  ObstacleManager.prototype.clearAll = function () {
    this.gates.length = 0;
  };

  /**
   * Spawn a cloud gate just past the right edge of the playable canvas.
   */
  ObstacleManager.prototype.spawnGate = function (spawnX, levelCfg, playHeight) {
    var cfg = MelonFlap.CONFIG;
    var ob = cfg.OBSTACLE;
    var usableHeight = playHeight - cfg.GROUND_HEIGHT;

    var halfGap = levelCfg.gapHeight * 0.5;
    var amp = levelCfg.movingAmplitude || 0;
    var isMoving = Math.random() < levelCfg.movingGateChance && this.spawnedInLevel > 0;
    var activeAmp = isMoving ? amp * (0.75 + Math.random() * 0.35) : 0;

    var minCenter = ob.MIN_MARGIN_TOP + halfGap + activeAmp;
    var maxCenter = usableHeight - ob.MIN_MARGIN_BOTTOM - halfGap - activeAmp;

    // Smooth step constraint so consecutive gaps stay physically fair across all 288 levels
    var maxDelta = Math.max(125, Math.min(175, Math.round(172 - (levelCfg.id / MelonFlap.CONFIG.MAX_LEVELS) * 38)));
    var low = Math.max(minCenter, this.lastGapY - maxDelta);
    var high = Math.min(maxCenter, this.lastGapY + maxDelta);
    if (low > high) {
      low = minCenter;
      high = maxCenter;
    }

    var baseGapY = low + Math.random() * (high - low);
    this.lastGapY = baseGapY;
    this.spawnedInLevel++;

    // Optional bonus Sky Star nestled inside or slightly offset in the gap
    var hasStar = Math.random() < levelCfg.starChance;
    var starOffsetY = (Math.random() - 0.5) * (levelCfg.gapHeight * 0.34);

    this.gates.push({
      x: spawnX,
      width: ob.WIDTH,
      baseGapY: baseGapY,
      gapY: baseGapY,
      gapHeight: levelCfg.gapHeight,
      moving: isMoving,
      moveAmp: activeAmp,
      moveSpeed: levelCfg.movingSpeed * (0.85 + Math.random() * 0.3),
      movePhase: Math.random() * Math.PI * 2,
      passed: false,
      levelId: levelCfg.id,
      star: hasStar
        ? {
            offsetY: starOffsetY,
            collected: false,
            pulse: Math.random() * Math.PI * 2
          }
        : null
    });
  };

  ObstacleManager.prototype.update = function (dt, levelCfg, worldWidth, playHeight, canSpawn) {
    var i;
    var speed = levelCfg.scrollSpeed;

    for (i = this.gates.length - 1; i >= 0; i--) {
      var g = this.gates[i];
      g.x -= speed * dt;

      if (g.moving) {
        g.movePhase += g.moveSpeed * dt;
        g.gapY = g.baseGapY + Math.sin(g.movePhase) * g.moveAmp;
      }
      if (g.star && !g.star.collected) {
        g.star.pulse += dt * 4.5;
      }

      if (g.x + g.width + 30 < 0) {
        this.gates.splice(i, 1);
      }
    }

    if (!canSpawn) return;

    // Ensure steady horizontal cadence regardless of screen aspect ratio
    var rightMostX = -9999;
    for (i = 0; i < this.gates.length; i++) {
      if (this.gates[i].x > rightMostX) {
        rightMostX = this.gates[i].x;
      }
    }

    var spawnEdge = worldWidth + 56;
    if (this.gates.length === 0) {
      this.spawnGate(Math.max(spawnEdge, 460), levelCfg, playHeight);
    } else if (spawnEdge - rightMostX >= levelCfg.gateSpacing) {
      this.spawnGate(rightMostX + levelCfg.gateSpacing, levelCfg, playHeight);
    }
  };

  /**
   * Exact Circle-vs-AABB collision check against top and bottom cloud pillars.
   */
  ObstacleManager.prototype.checkCollision = function (px, py, radius, playHeight) {
    var groundY = playHeight - MelonFlap.CONFIG.GROUND_HEIGHT;

    for (var i = 0; i < this.gates.length; i++) {
      var g = this.gates[i];
      var halfGap = g.gapHeight * 0.5;
      var topBottomY = g.gapY - halfGap;
      var bottomTopY = g.gapY + halfGap;

      // Slightly inset horizontal collision edge by 3px for generous feel
      var left = g.x + 3;
      var right = g.x + g.width - 3;

      if (circleIntersectsRect(px, py, radius, left, -400, right, topBottomY)) {
        return true;
      }
      if (circleIntersectsRect(px, py, radius, left, bottomTopY, right, groundY + 40)) {
        return true;
      }
    }
    return false;
  };

  /**
   * Check Sky Star pickups & gate scoring.
   */
  ObstacleManager.prototype.checkScoringAndPickups = function (px, py, pickupRadius, callbacks) {
    for (var i = 0; i < this.gates.length; i++) {
      var g = this.gates[i];
      var gateCenterX = g.x + g.width * 0.5;

      // Star pickup
      if (g.star && !g.star.collected) {
        var sx = gateCenterX;
        var sy = g.gapY + g.star.offsetY;
        var dx = px - sx;
        var dy = py - sy;
        if (dx * dx + dy * dy <= (pickupRadius + 18) * (pickupRadius + 18)) {
          g.star.collected = true;
          if (callbacks.onStar) {
            callbacks.onStar(sx, sy);
          }
        }
      }

      // Gate cleared!
      if (!g.passed && gateCenterX < px) {
        g.passed = true;
        var distFromCenter = Math.abs(py - g.gapY);
        var isPerfect = distFromCenter <= MelonFlap.CONFIG.OBSTACLE.PERFECT_CENTER_THRESHOLD;
        if (callbacks.onGatePass) {
          callbacks.onGatePass(g, isPerfect);
        }
      }
    }
  };

  /**
   * Render stylized fluffy cloud pillars + golden trims + floating Sky Stars.
   */
  ObstacleManager.prototype.render = function (ctx, palette, playHeight) {
    var cfg = MelonFlap.CONFIG;
    var ob = cfg.OBSTACLE;
    var groundY = playHeight - cfg.GROUND_HEIGHT;

    for (var i = 0; i < this.gates.length; i++) {
      var g = this.gates[i];
      var halfGap = g.gapHeight * 0.5;
      var topHeight = Math.max(0, g.gapY - halfGap);
      var bottomY = g.gapY + halfGap;
      var bottomHeight = Math.max(0, groundY - bottomY);

      // Draw Top Cloud Pillar
      if (topHeight > 0) {
        this._drawCloudPillar(ctx, g.x, 0, g.width, topHeight, true, palette, g.moving);
      }

      // Draw Bottom Cloud Pillar
      if (bottomHeight > 0) {
        this._drawCloudPillar(ctx, g.x, bottomY, g.width, bottomHeight, false, palette, g.moving);
      }

      // Draw Floating Sky Star if uncollected
      if (g.star && !g.star.collected) {
        var sx = g.x + g.width * 0.5;
        var sy = g.gapY + g.star.offsetY + Math.sin(g.star.pulse) * 5;
        this._drawSkyStar(ctx, sx, sy, g.star.pulse, palette.starColor);
      }
    }
  };

  ObstacleManager.prototype._drawCloudPillar = function (ctx, x, y, w, h, isTop, pal, isMoving) {
    var ob = MelonFlap.CONFIG.OBSTACLE;
    var capH = Math.min(ob.CAP_HEIGHT, h);
    var capX = x - ob.CAP_OVERHANG;
    var capW = w + ob.CAP_OVERHANG * 2;
    var capY = isTop ? y + h - capH : y;

    ctx.save();

    // Main pillar column with vertical soft cloud-column gradient
    var grad = ctx.createLinearGradient(x, 0, x + w, 0);
    grad.addColorStop(0, pal.pillarBodyTop);
    grad.addColorStop(0.55, pal.pillarBodyBottom);
    grad.addColorStop(1, pal.pillarShade);

    ctx.fillStyle = grad;
    ctx.strokeStyle = pal.pillarBorder;
    ctx.lineWidth = 2.6;
    ctx.fillRect(x, y, w, h);

    // Highlight stripe on left edge of column
    ctx.fillStyle = 'rgba(255, 255, 255, 0.52)';
    ctx.fillRect(x + 8, y, 10, h);

    // Decorative cloud scallops along column sides
    ctx.strokeRect(x, y, w, h);

    // Accent trim band near cap (amber/orange glow on moving Level 2 gates!)
    var bandY = isTop ? capY - 8 : capY + capH;
    if (h > capH + 10) {
      ctx.fillStyle = isMoving ? '#f97316' : pal.pillarAccent;
      ctx.fillRect(x + 1, bandY, w - 2, 7);
    }

    // Fluffy Cumulus Cloud Cap!
    ctx.fillStyle = pal.pillarCap;
    ctx.strokeStyle = pal.pillarBorder;
    ctx.lineWidth = 2.8;

    drawRoundedRect(ctx, capX, capY, capW, capH, 14);
    ctx.fill();
    ctx.stroke();

    // Fluffy cloud puffs bulging cleanly on the cap rim
    var puffBaseY = isTop ? capY + 6 : capY + capH - 6;
    var puffPositions = [0.16, 0.39, 0.62, 0.84];
    ctx.fillStyle = pal.pillarCap;
    for (var p = 0; p < puffPositions.length; p++) {
      var px = capX + capW * puffPositions[p];
      var pr = p === 1 || p === 2 ? 15 : 12;
      ctx.beginPath();
      ctx.arc(px, puffBaseY, pr, 0, Math.PI * 2);
      ctx.fill();
    }

    // Moving indicator arrows (subtle, readable cue in Level 2)
    if (isMoving && capH >= 24) {
      ctx.fillStyle = '#ea580c';
      var midX = capX + capW * 0.5;
      var midY = capY + capH * 0.5;
      ctx.beginPath();
      ctx.moveTo(midX, midY - 6);
      ctx.lineTo(midX - 5, midY - 1);
      ctx.lineTo(midX + 5, midY - 1);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(midX, midY + 6);
      ctx.lineTo(midX - 5, midY + 1);
      ctx.lineTo(midX + 5, midY + 1);
      ctx.closePath();
      ctx.fill();
    }

    ctx.restore();
  };

  ObstacleManager.prototype._drawSkyStar = function (ctx, x, y, pulse, color) {
    var scale = 1 + Math.sin(pulse * 1.4) * 0.12;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    // Outer glow
    ctx.fillStyle = 'rgba(253, 224, 71, 0.32)';
    ctx.beginPath();
    ctx.arc(0, 0, 21, 0, Math.PI * 2);
    ctx.fill();

    // Crisp 5-point golden star
    ctx.fillStyle = color || '#fde047';
    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 2.2;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    for (var i = 0; i < 10; i++) {
      var r = i % 2 === 0 ? 14 : 6.2;
      var ang = (i * Math.PI) / 5 - Math.PI / 2;
      var px = Math.cos(ang) * r;
      var py = Math.sin(ang) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Cute inner highlight
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-3, -3, 2.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  };

  function circleIntersectsRect(cx, cy, r, rx1, ry1, rx2, ry2) {
    var closestX = Math.max(rx1, Math.min(cx, rx2));
    var closestY = Math.max(ry1, Math.min(cy, ry2));
    var dx = cx - closestX;
    var dy = cy - closestY;
    return dx * dx + dy * dy < r * r;
  }

  function drawRoundedRect(ctx, x, y, w, h, r) {
    var radius = Math.min(r, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + w - radius, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
    ctx.lineTo(x + w, y + h - radius);
    ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
    ctx.lineTo(x + radius, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
  }

  MelonFlap.ObstacleManager = ObstacleManager;
})(window);
