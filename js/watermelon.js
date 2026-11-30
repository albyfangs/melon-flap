/**
 * Melon Flap: Cloud Hop — Animated Smiley Watermelon Avatar
 * Renders an adorable, expressive animated smiley watermelon slice
 * with flapping wings, squash-and-stretch physics, blinking glossy eyes,
 * juicy red flesh, striped green rind, seeds, and reactive emotions.
 */
(function (global) {
  'use strict';

  var MelonFlap = (global.MelonFlap = global.MelonFlap || {});

  function WatermelonAvatar() {
    this.x = 140;
    this.y = 320;
    this.vy = 0;
    this.rotation = 0;

    // Squash & stretch springs
    this.scaleX = 1;
    this.scaleY = 1;

    // Wing flap animation
    this.wingPhase = 0;
    this.flapBurstTimer = 0;
    this.flapCooldown = 0;

    // Expressive face state: 'happy' | 'excited' | 'starry' | 'bonked'
    this.mood = 'happy';
    this.moodTimer = 0;
    this.blinkTimer = 2.4;
    this.isBlinking = false;

    // Idle hover timer
    this.idleTime = 0;

    // Brief invulnerability shimmer during Level 2 transition
    this.invulnerableTimer = 0;
  }

  WatermelonAvatar.prototype.reset = function (x, y) {
    this.x = x;
    this.y = y;
    this.vy = 0;
    this.rotation = 0;
    this.scaleX = 1;
    this.scaleY = 1;
    this.wingPhase = 0;
    this.flapBurstTimer = 0;
    this.flapCooldown = 0;
    this.mood = 'happy';
    this.moodTimer = 0;
    this.blinkTimer = 1.8 + Math.random() * 2.2;
    this.isBlinking = false;
    this.idleTime = 0;
    this.invulnerableTimer = 0;
  };

  WatermelonAvatar.prototype.flap = function (impulse) {
    var cfg = MelonFlap.CONFIG.PLAYER;
    if (this.flapCooldown > 0) return false;

    this.vy = impulse;
    this.flapCooldown = cfg.FLAP_COOLDOWN;
    this.flapBurstTimer = 0.24;
    this.scaleX = cfg.SQUASH_X;
    this.scaleY = cfg.SQUASH_Y;
    this.rotation = cfg.MIN_ROTATION;

    if (this.mood !== 'starry' && this.mood !== 'bonked') {
      this.mood = 'excited';
      this.moodTimer = 0.28;
    }
    return true;
  };

  WatermelonAvatar.prototype.setMood = function (mood, duration) {
    this.mood = mood;
    this.moodTimer = duration || 0;
  };

  WatermelonAvatar.prototype.updateIdle = function (dt, baseY) {
    this.idleTime += dt;
    this.y = baseY + Math.sin(this.idleTime * 3.8) * 11;
    this.rotation = Math.sin(this.idleTime * 3.8 - 0.6) * 0.08;
    this.wingPhase += dt * 11.5;
    this._updateBlink(dt);
    this._recoverSquash(dt);
  };

  WatermelonAvatar.prototype.updatePhysics = function (dt, gravity) {
    var cfg = MelonFlap.CONFIG.PLAYER;

    if (this.flapCooldown > 0) {
      this.flapCooldown = Math.max(0, this.flapCooldown - dt);
    }
    if (this.invulnerableTimer > 0) {
      this.invulnerableTimer = Math.max(0, this.invulnerableTimer - dt);
    }

    this.vy = Math.min(cfg.MAX_FALL_SPEED, this.vy + gravity * dt);
    this.y += this.vy * dt;

    // Smooth pitch rotation tied to vertical velocity
    var targetRot;
    if (this.vy < -60) {
      targetRot = cfg.MIN_ROTATION;
    } else {
      var fallRatio = Math.max(0, Math.min(1, (this.vy + 60) / (cfg.MAX_FALL_SPEED * 0.88)));
      targetRot = cfg.MIN_ROTATION + (cfg.MAX_ROTATION - cfg.MIN_ROTATION) * fallRatio * fallRatio;
    }
    this.rotation += (targetRot - this.rotation) * Math.min(1, dt * 11);

    // Wing speed surges right after a flap, glides calmly during fall
    if (this.flapBurstTimer > 0) {
      this.flapBurstTimer = Math.max(0, this.flapBurstTimer - dt);
      this.wingPhase += dt * 28;
    } else if (this.vy < 120) {
      this.wingPhase += dt * 13;
    } else {
      this.wingPhase += dt * 5;
    }

    this._updateBlink(dt);
    this._recoverSquash(dt);

    if (this.moodTimer > 0) {
      this.moodTimer -= dt;
      if (this.moodTimer <= 0 && this.mood !== 'bonked') {
        this.mood = 'happy';
      }
    }
  };

  WatermelonAvatar.prototype.updateFallOnly = function (dt, gravity, floorY) {
    var cfg = MelonFlap.CONFIG.PLAYER;
    this.vy = Math.min(cfg.MAX_FALL_SPEED, this.vy + gravity * dt);
    this.y = Math.min(floorY, this.y + this.vy * dt);
    this.rotation = Math.min(Math.PI * 0.55, this.rotation + dt * 4.5);
    this._recoverSquash(dt);
  };

  WatermelonAvatar.prototype._recoverSquash = function (dt) {
    var k = Math.min(1, dt * MelonFlap.CONFIG.PLAYER.SPRING_RECOVERY);
    this.scaleX += (1 - this.scaleX) * k;
    this.scaleY += (1 - this.scaleY) * k;
  };

  WatermelonAvatar.prototype._updateBlink = function (dt) {
    if (this.mood === 'bonked' || this.mood === 'starry') {
      this.isBlinking = false;
      return;
    }
    this.blinkTimer -= dt;
    if (this.isBlinking) {
      if (this.blinkTimer <= 0) {
        this.isBlinking = false;
        this.blinkTimer = 2.0 + Math.random() * 2.8;
      }
    } else if (this.blinkTimer <= 0) {
      this.isBlinking = true;
      this.blinkTimer = 0.13;
    }
  };

  /**
   * Render the animated smiley watermelon with HiDPI crisp vector art!
   */
  WatermelonAvatar.prototype.render = function (ctx) {
    var r = MelonFlap.CONFIG.PLAYER.VISUAL_RADIUS;
    var wingAngle = Math.sin(this.wingPhase) * 0.72;

    ctx.save();
    ctx.translate(this.x, this.y);

    // Level-up golden aura shimmer
    if (this.invulnerableTimer > 0) {
      var pulse = 0.55 + 0.35 * Math.sin(this.invulnerableTimer * 22);
      ctx.save();
      ctx.fillStyle = 'rgba(253, 224, 71, ' + (pulse * 0.35).toFixed(3) + ')';
      ctx.beginPath();
      ctx.arc(0, 0, r + 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, ' + pulse.toFixed(3) + ')';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, r + 9, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    ctx.rotate(this.rotation);
    ctx.scale(this.scaleX, this.scaleY);

    // 1. Back flapping wing (behind melon body)
    this._drawWing(ctx, -6, -6, -wingAngle * 0.85 - 0.2, 0.82, '#16a34a', '#bbf7d0');

    // 2. Soft drop shadow glow
    ctx.save();
    ctx.shadowColor = 'rgba(15, 23, 42, 0.22)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 4;

    // 3. Outer dark emerald watermelon rind (plump happy half-melon / round-bottomed wedge)
    // Plump oval watermelon body with lush green rind on the bottom/back and juicy red face!
    ctx.beginPath();
    ctx.ellipse(0, 1, r + 2, r - 1, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#15803d';
    ctx.fill();
    ctx.restore();

    // Striped outer rind pattern (clipped to the outer body)
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(0, 1, r + 2, r - 1, 0, 0, Math.PI * 2);
    ctx.clip();

    // Bright green rind base
    var rindGrad = ctx.createLinearGradient(0, -r, 0, r);
    rindGrad.addColorStop(0, '#22c55e');
    rindGrad.addColorStop(1, '#15803d');
    ctx.fillStyle = rindGrad;
    ctx.fillRect(-r - 4, -r - 4, (r + 4) * 2, (r + 4) * 2);

    // Classic dark green watermelon stripes along the rind rim
    ctx.strokeStyle = '#14532d';
    ctx.lineWidth = 4.2;
    ctx.lineCap = 'round';
    for (var st = -24; st <= 24; st += 11) {
      ctx.beginPath();
      ctx.moveTo(st, r - 12);
      ctx.quadraticCurveTo(st + 2, r, st - 2, r + 8);
      ctx.stroke();
    }

    // Crisp creamy-white pith inner ring
    ctx.beginPath();
    ctx.ellipse(0, -2.5, r - 2.5, r - 4.5, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#ecfccb';
    ctx.fill();

    // Juicy coral-red watermelon flesh interior!
    var fleshGrad = ctx.createRadialGradient(-5, -10, 4, 0, -2, r);
    fleshGrad.addColorStop(0, '#ff6b81');
    fleshGrad.addColorStop(0.65, '#ff3b5c');
    fleshGrad.addColorStop(1, '#e11d48');
    ctx.beginPath();
    ctx.ellipse(0, -3.5, r - 5.2, r - 7.2, 0, 0, Math.PI * 2);
    ctx.fillStyle = fleshGrad;
    ctx.fill();

    // Top juicy glossy highlight sheen
    ctx.fillStyle = 'rgba(255, 255, 255, 0.26)';
    ctx.beginPath();
    ctx.ellipse(-6, -15, 11, 5.2, -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Subtle dark outline for crisp readability against bright white clouds!
    ctx.strokeStyle = '#14532d';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(0, 1, r + 2, r - 1, 0, 0, Math.PI * 2);
    ctx.stroke();

    // 4. Cute watermelon seeds around the forehead/sides
    this._drawSeed(ctx, -14, -10, -0.5);
    this._drawSeed(ctx, -4, -17, -0.1);
    this._drawSeed(ctx, 8, -16, 0.25);
    this._drawSeed(ctx, 16, -9, 0.65);

    // 5. Expressive Smiley Face!
    this._drawFace(ctx);

    // 6. Front animated flapping wing (cute leafy cloud-wing)
    this._drawWing(ctx, -10, 1, wingAngle + 0.12, 1.0, '#4ade80', '#ffffff');

    ctx.restore();
  };

  WatermelonAvatar.prototype._drawSeed = function (ctx, x, y, rot) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.fillStyle = '#1e1b4b';
    ctx.beginPath();
    ctx.ellipse(0, 0, 2.7, 1.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  WatermelonAvatar.prototype._drawWing = function (ctx, ox, oy, angle, scale, mainColor, tipColor) {
    ctx.save();
    ctx.translate(ox, oy);
    ctx.rotate(angle);
    ctx.scale(scale, scale);

    // Feathery leafy wing silhouette
    ctx.fillStyle = mainColor;
    ctx.strokeStyle = '#14532d';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(-10, -14, -24, -11, -24, -1);
    ctx.bezierCurveTo(-24, 6, -15, 11, -4, 7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Wing inner highlight feather
    ctx.fillStyle = tipColor;
    ctx.globalAlpha = 0.72;
    ctx.beginPath();
    ctx.ellipse(-12, -2, 7.5, 3.3, -0.25, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  };

  WatermelonAvatar.prototype._drawFace = function (ctx) {
    // Rosy cheeks
    ctx.fillStyle = 'rgba(255, 228, 230, 0.55)';
    ctx.beginPath();
    ctx.ellipse(-4, 2.5, 4.4, 2.6, 0, 0, Math.PI * 2);
    ctx.ellipse(16.5, 2.5, 4.2, 2.6, 0, 0, Math.PI * 2);
    ctx.fill();

    if (this.mood === 'bonked') {
      // Dizzy X_X eyes
      ctx.strokeStyle = '#1e1b4b';
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      drawCrossEye(ctx, 1, -4, 3.6);
      drawCrossEye(ctx, 13, -4, 3.6);

      // Surprised "O" mouth
      ctx.fillStyle = '#4c0519';
      ctx.beginPath();
      ctx.ellipse(7.5, 4.5, 3.6, 4.4, 0, 0, Math.PI * 2);
      ctx.fill();
      return;
    }

    if (this.mood === 'starry') {
      // Starry golden excited eyes!
      ctx.fillStyle = '#fef08a';
      ctx.strokeStyle = '#713f12';
      ctx.lineWidth = 1.4;
      drawMiniStar(ctx, 1, -4, 5.2);
      drawMiniStar(ctx, 13, -4, 5.2);
    } else if (this.isBlinking) {
      // Happy curved blinking eyes ^_^
      ctx.strokeStyle = '#1e1b4b';
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(1, -3, 3.8, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(13, -3, 3.8, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    } else {
      // Big glossy kawaii eyes looking slightly forward
      drawGlossyEye(ctx, 1, -4.2, 4.3);
      drawGlossyEye(ctx, 13, -4.2, 4.3);
    }

    // Big cheerful smile!
    if (this.mood === 'excited' || this.mood === 'starry') {
      // Open joyful laughing D-smile with cute pink tongue
      ctx.fillStyle = '#4c0519';
      ctx.beginPath();
      ctx.arc(7.2, 1.5, 6.2, 0.08 * Math.PI, 0.92 * Math.PI);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#fb7185';
      ctx.beginPath();
      ctx.ellipse(7.2, 5.8, 3.6, 2.0, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#1e1b4b';
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.arc(7.2, 1.5, 6.2, 0.08 * Math.PI, 0.92 * Math.PI);
      ctx.closePath();
      ctx.stroke();
    } else {
      // Classic bright joyful smile
      ctx.strokeStyle = '#1e1b4b';
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(7.2, 0.5, 5.8, 0.16 * Math.PI, 0.84 * Math.PI);
      ctx.stroke();
    }
  };

  function drawGlossyEye(ctx, x, y, r) {
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    // Primary sparkle
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(x + 1.4, y - 1.5, r * 0.4, 0, Math.PI * 2);
    ctx.fill();

    // Secondary micro-sparkle
    ctx.beginPath();
    ctx.arc(x - 1.3, y + 1.3, r * 0.18, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawCrossEye(ctx, x, y, s) {
    ctx.beginPath();
    ctx.moveTo(x - s, y - s);
    ctx.lineTo(x + s, y + s);
    ctx.moveTo(x + s, y - s);
    ctx.lineTo(x - s, y + s);
    ctx.stroke();
  }

  function drawMiniStar(ctx, x, y, r) {
    ctx.save();
    ctx.translate(x, y);
    ctx.beginPath();
    for (var i = 0; i < 10; i++) {
      var rad = i % 2 === 0 ? r : r * 0.45;
      var ang = (i * Math.PI) / 5 - Math.PI / 2;
      var px = Math.cos(ang) * rad;
      var py = Math.sin(ang) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  MelonFlap.WatermelonAvatar = WatermelonAvatar;
})(window);
