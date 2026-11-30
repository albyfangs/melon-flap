/**
 * Melon Flap: Cloud Hop — Sky & Multi-Layer Parallax Cloud Renderer (v2.0)
 * Smoothly interpolates between any of the 12 sky biomes across all 288 levels,
 * with glowing sunbeams, twilight/cosmic stars, parallax fluffy clouds, and rolling cloud bed.
 */
(function (global) {
  'use strict';

  var MelonFlap = (global.MelonFlap = global.MelonFlap || {});

  function SkyRenderer() {
    this.time = 0;
    this.groundOffset = 0;
    this.fromPalette = MelonFlap.CONFIG.getLevelConfig(1).palette;
    this.toPalette = this.fromPalette;
    this.targetBiomeIndex = 0;
    this.blend = 1;
    this.cloudsFar = [];
    this.cloudsMid = [];
    this.twilightStars = [];
    this._initScenery();
  }

  SkyRenderer.prototype._initScenery = function () {
    var i;
    this.cloudsFar = [];
    for (i = 0; i < 8; i++) {
      this.cloudsFar.push({
        x: i * 210 + Math.random() * 80,
        y: 65 + Math.random() * 210,
        scale: 0.65 + Math.random() * 0.45,
        speed: 18 + Math.random() * 12
      });
    }

    this.cloudsMid = [];
    for (i = 0; i < 7; i++) {
      this.cloudsMid.push({
        x: i * 240 + Math.random() * 90,
        y: 220 + Math.random() * 250,
        scale: 0.9 + Math.random() * 0.55,
        speed: 40 + Math.random() * 18
      });
    }

    this.twilightStars = [];
    for (i = 0; i < 48; i++) {
      this.twilightStars.push({
        nx: Math.random(),
        ny: Math.random() * 0.56,
        r: 1.0 + Math.random() * 2.1,
        phase: Math.random() * Math.PI * 2
      });
    }
  };

  SkyRenderer.prototype.setLevelImmediate = function (levelId) {
    var lvl = MelonFlap.CONFIG.getLevelConfig(levelId);
    this.fromPalette = lvl.palette;
    this.toPalette = lvl.palette;
    this.targetBiomeIndex = lvl.biomeIndex;
    this.blend = 1;
  };

  SkyRenderer.prototype.update = function (dt, scrollSpeed, targetLevelId, worldWidth) {
    this.time += dt;
    var lvl = MelonFlap.CONFIG.getLevelConfig(targetLevelId);

    if (lvl.biomeIndex !== this.targetBiomeIndex) {
      this.fromPalette = this.getActivePalette();
      this.toPalette = lvl.palette;
      this.targetBiomeIndex = lvl.biomeIndex;
      this.blend = 0;
    }

    if (this.blend < 1) {
      this.blend = Math.min(1, this.blend + dt * MelonFlap.CONFIG.TRANSITION_SPEED);
    }

    var speedFactor = scrollSpeed / 190;
    this.groundOffset = (this.groundOffset + scrollSpeed * dt) % 120;

    var wrapWidth = Math.max(worldWidth + 240, 1280);
    var i, c;
    for (i = 0; i < this.cloudsFar.length; i++) {
      c = this.cloudsFar[i];
      c.x -= c.speed * speedFactor * dt;
      if (c.x < -180) {
        c.x = wrapWidth + Math.random() * 120;
        c.y = 55 + Math.random() * 220;
      }
    }
    for (i = 0; i < this.cloudsMid.length; i++) {
      c = this.cloudsMid[i];
      c.x -= c.speed * speedFactor * dt;
      if (c.x < -210) {
        c.x = wrapWidth + Math.random() * 140;
        c.y = 210 + Math.random() * 260;
      }
    }
  };

  SkyRenderer.prototype.getActivePalette = function () {
    var p1 = this.fromPalette;
    var p2 = this.toPalette;
    var t = this.blend;
    if (t >= 0.999) return p2;
    if (t <= 0.001) return p1;

    return {
      skyTop: lerpColor(p1.skyTop, p2.skyTop, t),
      skyMid: lerpColor(p1.skyMid, p2.skyMid, t),
      skyBottom: lerpColor(p1.skyBottom, p2.skyBottom, t),
      sunCore: lerpColor(p1.sunCore, p2.sunCore, t),
      sunGlow: t < 0.5 ? p1.sunGlow : p2.sunGlow,
      cloudFar: t < 0.5 ? p1.cloudFar : p2.cloudFar,
      cloudMid: t < 0.5 ? p1.cloudMid : p2.cloudMid,
      cloudNear: lerpColor(p1.cloudNear, p2.cloudNear, t),
      pillarBodyTop: lerpColor(p1.pillarBodyTop, p2.pillarBodyTop, t),
      pillarBodyBottom: lerpColor(p1.pillarBodyBottom, p2.pillarBodyBottom, t),
      pillarShade: lerpColor(p1.pillarShade, p2.pillarShade, t),
      pillarBorder: lerpColor(p1.pillarBorder, p2.pillarBorder, t),
      pillarCap: lerpColor(p1.pillarCap, p2.pillarCap, t),
      pillarAccent: lerpColor(p1.pillarAccent, p2.pillarAccent, t),
      groundTop: lerpColor(p1.groundTop, p2.groundTop, t),
      groundMid: lerpColor(p1.groundMid, p2.groundMid, t),
      groundBottom: lerpColor(p1.groundBottom, p2.groundBottom, t),
      groundShadow: t < 0.5 ? p1.groundShadow : p2.groundShadow,
      starColor: lerpColor(p1.starColor, p2.starColor, t),
      badgeBg: lerpColor(p1.badgeBg, p2.badgeBg, t),
      starsAlpha: (p1.starsAlpha || 0) + ((p2.starsAlpha || 0) - (p1.starsAlpha || 0)) * t
    };
  };

  SkyRenderer.prototype.renderBackground = function (ctx, worldWidth, playHeight, palette) {
    // 1. Rich Sky Gradient
    var skyGrad = ctx.createLinearGradient(0, 0, 0, playHeight);
    skyGrad.addColorStop(0, palette.skyTop);
    skyGrad.addColorStop(0.55, palette.skyMid);
    skyGrad.addColorStop(1, palette.skyBottom);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, worldWidth, playHeight);

    // 2. Twinkling Stratosphere / Cosmic Stars
    var starsAlpha = palette.starsAlpha || 0;
    if (starsAlpha > 0.03) {
      ctx.save();
      for (var s = 0; s < this.twilightStars.length; s++) {
        var st = this.twilightStars[s];
        var twinkle = 0.42 + 0.58 * Math.sin(this.time * 3.1 + st.phase);
        ctx.globalAlpha = starsAlpha * twinkle * 0.9;
        ctx.fillStyle = '#fef9c3';
        ctx.beginPath();
        ctx.arc(st.nx * worldWidth, st.ny * playHeight, st.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 3. Radiant Sun / Moon Orb (drifts gently with biome)
    var sunX = worldWidth * 0.78;
    var sunY = 114 + starsAlpha * 88;
    var sunR = 44 + starsAlpha * 10;

    ctx.save();
    ctx.translate(sunX, sunY);
    ctx.rotate(this.time * 0.14);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.11)';
    for (var ray = 0; ray < 8; ray++) {
      ctx.rotate(Math.PI / 4);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-14, -sunR * 2.45);
      ctx.lineTo(14, -sunR * 2.45);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    var haloGrad = ctx.createRadialGradient(sunX, sunY, sunR * 0.3, sunX, sunY, sunR * 2.35);
    haloGrad.addColorStop(0, palette.sunCore);
    haloGrad.addColorStop(0.45, palette.sunGlow);
    haloGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = haloGrad;
    ctx.beginPath();
    ctx.arc(sunX, sunY, sunR * 2.35, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = palette.sunCore;
    ctx.beginPath();
    ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2);
    ctx.fill();

    // 4. Far Parallax Clouds
    var i, c;
    ctx.fillStyle = palette.cloudFar;
    for (i = 0; i < this.cloudsFar.length; i++) {
      c = this.cloudsFar[i];
      drawFluffyCloud(ctx, c.x, c.y, c.scale);
    }

    // 5. Mid Parallax Clouds
    ctx.fillStyle = palette.cloudMid;
    for (i = 0; i < this.cloudsMid.length; i++) {
      c = this.cloudsMid[i];
      drawFluffyCloud(ctx, c.x, c.y, c.scale);
    }
  };

  SkyRenderer.prototype.renderGround = function (ctx, worldWidth, playHeight, palette) {
    var gh = MelonFlap.CONFIG.GROUND_HEIGHT;
    var groundY = playHeight - gh;

    ctx.save();
    var gGrad = ctx.createLinearGradient(0, groundY, 0, playHeight + 120);
    gGrad.addColorStop(0, palette.groundTop);
    gGrad.addColorStop(0.5, palette.groundMid);
    gGrad.addColorStop(1, palette.groundBottom);
    ctx.fillStyle = gGrad;
    ctx.fillRect(0, groundY + 10, worldWidth, gh + 140);

    var step = 60;
    var offset = this.groundOffset % step;

    ctx.fillStyle = palette.groundMid;
    for (var bx = -step - offset; bx < worldWidth + step * 2; bx += step) {
      ctx.beginPath();
      ctx.arc(bx + 26, groundY + 12, 34, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = palette.groundTop;
    for (var fx = -step - offset; fx < worldWidth + step * 2; fx += step) {
      ctx.beginPath();
      ctx.arc(fx, groundY + 18, 28, 0, Math.PI * 2);
      ctx.arc(fx + 30, groundY + 22, 24, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.strokeStyle = palette.groundShadow;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, groundY + 2);
    ctx.lineTo(worldWidth, groundY + 2);
    ctx.stroke();

    ctx.restore();
  };

  function drawFluffyCloud(ctx, x, y, scale) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.beginPath();
    ctx.arc(0, 0, 26, 0, Math.PI * 2);
    ctx.arc(28, -10, 32, 0, Math.PI * 2);
    ctx.arc(62, -4, 27, 0, Math.PI * 2);
    ctx.arc(84, 6, 20, 0, Math.PI * 2);
    ctx.arc(-22, 8, 19, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function parseRgb(color) {
    if (!color) return [255, 255, 255];
    if (color.charAt(0) === '#') {
      var clean = color.slice(1);
      var num = parseInt(clean, 16);
      return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
    }
    var m = color.match(/\d+/g);
    if (m && m.length >= 3) {
      return [parseInt(m[0], 10), parseInt(m[1], 10), parseInt(m[2], 10)];
    }
    return [255, 255, 255];
  }

  function lerpColor(a, b, t) {
    var c1 = parseRgb(a);
    var c2 = parseRgb(b);
    var r = Math.round(c1[0] + (c2[0] - c1[0]) * t);
    var g = Math.round(c1[1] + (c2[1] - c1[1]) * t);
    var bl = Math.round(c1[2] + (c2[2] - c1[2]) * t);
    return 'rgb(' + r + ',' + g + ',' + bl + ')';
  }

  MelonFlap.SkyRenderer = SkyRenderer;
})(window);
