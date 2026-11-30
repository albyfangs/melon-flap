/**
 * Melon Flap: Cloud Hop — Particle & Floating Text Effects System
 * Handles flap cloud puffs, flying watermelon seeds, star sparkles,
 * victory confetti, wind streaks, and juicy floating score callouts.
 */
(function (global) {
  'use strict';

  var MelonFlap = (global.MelonFlap = global.MelonFlap || {});

  var MAX_PARTICLES = 180;

  function ParticleSystem() {
    this.particles = [];
    this.texts = [];
    this.windStreaks = [];
  }

  ParticleSystem.prototype.reset = function () {
    this.particles.length = 0;
    this.texts.length = 0;
    this.windStreaks.length = 0;
  };

  ParticleSystem.prototype._pushParticle = function (p) {
    if (this.particles.length >= MAX_PARTICLES) {
      this.particles.shift();
    }
    this.particles.push(p);
  };

  /**
   * Spawn cloud puff + spinning watermelon seeds on each flap!
   */
  ParticleSystem.prototype.spawnFlapBurst = function (x, y) {
    // 4 fluffy white cloud puffs beneath the melon
    for (var i = 0; i < 4; i++) {
      this._pushParticle({
        kind: 'puff',
        x: x - 10 + (Math.random() - 0.5) * 16,
        y: y + 10 + (Math.random() - 0.5) * 10,
        vx: -55 - Math.random() * 65,
        vy: 35 + Math.random() * 55,
        radius: 5 + Math.random() * 6,
        life: 0.36 + Math.random() * 0.2,
        maxLife: 0.56,
        color: '#ffffff'
      });
    }

    // 2 tiny watermelon seeds popping out behind!
    for (var s = 0; s < 2; s++) {
      this._pushParticle({
        kind: 'seed',
        x: x - 12,
        y: y + 2 + (Math.random() - 0.5) * 12,
        vx: -95 - Math.random() * 85,
        vy: -30 + Math.random() * 80,
        gravity: 360,
        angle: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 14,
        life: 0.48 + Math.random() * 0.22,
        maxLife: 0.7
      });
    }
  };

  /**
   * Spawn juicy sparkle burst on star collection or perfect center pass.
   */
  ParticleSystem.prototype.spawnSparkles = function (x, y, color, count) {
    var total = count || 12;
    for (var i = 0; i < total; i++) {
      var ang = (Math.PI * 2 * i) / total + (Math.random() - 0.5) * 0.35;
      var spd = 75 + Math.random() * 145;
      this._pushParticle({
        kind: 'star',
        x: x,
        y: y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        gravity: 160,
        radius: 4 + Math.random() * 4.5,
        angle: Math.random() * Math.PI,
        spin: (Math.random() - 0.5) * 10,
        color: color || '#fde047',
        life: 0.55 + Math.random() * 0.25,
        maxLife: 0.8
      });
    }
  };

  /**
   * Spawn juicy watermelon splash + seeds on bonk/collision.
   */
  ParticleSystem.prototype.spawnBonkBurst = function (x, y) {
    var colors = ['#ff4d6d', '#ff758f', '#22c55e', '#ffffff'];
    for (var i = 0; i < 18; i++) {
      var ang = Math.random() * Math.PI * 2;
      var spd = 90 + Math.random() * 210;
      this._pushParticle({
        kind: i % 3 === 0 ? 'seed' : 'drop',
        x: x,
        y: y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 60,
        gravity: 480,
        radius: 4 + Math.random() * 5,
        angle: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 16,
        color: colors[i % colors.length],
        life: 0.55 + Math.random() * 0.35,
        maxLife: 0.9
      });
    }
  };

  /**
   * Spawn joyful confetti shower for Level 2 transition & Victory!
   */
  ParticleSystem.prototype.spawnCelebration = function (worldWidth, worldHeight, count) {
    var palette = ['#ff4d6d', '#4ade80', '#fde047', '#38bdf8', '#f472b6', '#fb923c', '#ffffff'];
    var total = count || 42;
    for (var i = 0; i < total; i++) {
      this._pushParticle({
        kind: 'confetti',
        x: Math.random() * worldWidth,
        y: -15 - Math.random() * (worldHeight * 0.35),
        vx: (Math.random() - 0.5) * 140,
        vy: 110 + Math.random() * 160,
        gravity: 140,
        w: 8 + Math.random() * 6,
        h: 5 + Math.random() * 4,
        angle: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 11,
        color: palette[i % palette.length],
        life: 1.8 + Math.random() * 1.1,
        maxLife: 2.9
      });
    }
  };

  /**
   * Spawn a floating callout text (e.g., "+100", "PERFECT", "+50 STAR").
   */
  ParticleSystem.prototype.spawnText = function (x, y, text, color, scale) {
    this.texts.push({
      x: x,
      y: y,
      vy: -72,
      text: text,
      color: color || '#ffffff',
      scale: scale || 1,
      life: 0.9,
      maxLife: 0.9
    });
  };

  ParticleSystem.prototype.update = function (dt, worldWidth, worldHeight, windStrength) {
    // Update particles
    for (var i = this.particles.length - 1; i >= 0; i--) {
      var p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      if (p.gravity) {
        p.vy += p.gravity * dt;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.spin) {
        p.angle += p.spin * dt;
      }
      if (p.kind === 'puff') {
        p.radius += 12 * dt;
      }
    }

    // Update floating texts
    for (var t = this.texts.length - 1; t >= 0; t--) {
      var tx = this.texts[t];
      tx.life -= dt;
      if (tx.life <= 0) {
        this.texts.splice(t, 1);
        continue;
      }
      tx.y += tx.vy * dt;
      tx.vy *= Math.pow(0.25, dt);
    }

    // Level 2 atmospheric wind streaks
    if (windStrength > 0) {
      if (this.windStreaks.length < 14 && Math.random() < dt * 7 * windStrength) {
        this.windStreaks.push({
          x: worldWidth + 60,
          y: 45 + Math.random() * (worldHeight - 160),
          len: 55 + Math.random() * 85,
          speed: 420 + Math.random() * 240,
          alpha: 0.14 + Math.random() * 0.2
        });
      }
    }

    for (var w = this.windStreaks.length - 1; w >= 0; w--) {
      var ws = this.windStreaks[w];
      ws.x -= ws.speed * dt;
      if (ws.x + ws.len < -20) {
        this.windStreaks.splice(w, 1);
      }
    }
  };

  ParticleSystem.prototype.render = function (ctx) {
    var i;
    // Wind streaks (behind or mid)
    if (this.windStreaks.length > 0) {
      ctx.save();
      ctx.lineCap = 'round';
      for (i = 0; i < this.windStreaks.length; i++) {
        var ws = this.windStreaks[i];
        ctx.strokeStyle = 'rgba(255, 247, 237, ' + ws.alpha.toFixed(3) + ')';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(ws.x, ws.y);
        ctx.lineTo(ws.x + ws.len, ws.y);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Particles
    for (i = 0; i < this.particles.length; i++) {
      var p = this.particles[i];
      var alpha = Math.max(0, Math.min(1, p.life / (p.maxLife * 0.65)));
      ctx.save();
      ctx.globalAlpha = alpha;

      if (p.kind === 'puff') {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'seed') {
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle);
        ctx.fillStyle = '#1f2937';
        ctx.beginPath();
        ctx.ellipse(0, 0, 4.2, 2.2, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'drop') {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'star') {
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle);
        ctx.fillStyle = p.color;
        drawFourPointStar(ctx, p.radius);
      } else if (p.kind === 'confetti') {
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w * 0.5, -p.h * 0.5, p.w, p.h);
      }

      ctx.restore();
    }

    // Floating score texts
    for (i = 0; i < this.texts.length; i++) {
      var tx = this.texts[i];
      var progress = 1 - tx.life / tx.maxLife;
      var tAlpha = progress < 0.7 ? 1 : Math.max(0, (1 - progress) / 0.3);
      var popScale = tx.scale * (progress < 0.15 ? 0.8 + (progress / 0.15) * 0.35 : 1.0);

      ctx.save();
      ctx.globalAlpha = tAlpha;
      ctx.translate(tx.x, tx.y);
      ctx.scale(popScale, popScale);
      ctx.font = '700 20px "Fira Code", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 5;
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.72)';
      ctx.lineJoin = 'round';
      ctx.strokeText(tx.text, 0, 0);
      ctx.fillStyle = tx.color;
      ctx.fillText(tx.text, 0, 0);
      ctx.restore();
    }
  };

  function drawFourPointStar(ctx, r) {
    ctx.beginPath();
    for (var i = 0; i < 8; i++) {
      var rad = i % 2 === 0 ? r : r * 0.38;
      var ang = (i * Math.PI) / 4;
      var px = Math.cos(ang) * rad;
      var py = Math.sin(ang) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  }

  MelonFlap.ParticleSystem = ParticleSystem;
})(window);
