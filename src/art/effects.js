// effects.js — 粒子 / 斩击辉光残影 / 闪电 / 龙卷风 / 墨滴飞溅 / 浮动弹字 / 震屏
export const Effects = {
  parts: [],
  bolts: [],
  trails: [],
  vortices: [],
  popups: [],
  shake: 0,

  reset() {
    this.parts.length = 0; this.bolts.length = 0; this.trails.length = 0;
    this.vortices.length = 0; this.popups.length = 0; this.shake = 0;
  },
  shakeAdd(a) { this.shake = Math.min(20, this.shake + a); },

  burst(x, y, color, n = 12, spd = 160) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = spd * (0.4 + Math.random());
      this.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.5 + Math.random() * 0.4, max: 0.9, color, size: 3 + Math.random() * 4, g: 320 });
    }
  },
  splat(x, y, color, n = 10) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = 60 + Math.random() * 180;
      this.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 60, life: 0.5 + Math.random() * 0.5, max: 1.0, color, size: 2 + Math.random() * 5, g: 520, drip: true });
    }
  },
  explosion(x, y, r, color) {
    this.burst(x, y, color, 26, 220);
    this.parts.push({ ring: true, x, y, r: 8, maxR: r, life: 0.45, max: 0.45, color });
    this.shakeAdd(6);
  },
  slashTrail(pts, color) {
    this.trails.push({ pts: pts.slice(), life: 0.35, max: 0.35, color });
  },
  lightning(targets, color = '#ffe27a') {
    let prev = { x: targets[0].x, y: -40 };
    for (const tgt of targets) {
      const segs = [];
      let cx = prev.x, cy = prev.y;
      const steps = 6;
      for (let i = 1; i <= steps; i++) {
        const nx = prev.x + (tgt.x - prev.x) * (i / steps) + (Math.random() - 0.5) * 40;
        const ny = prev.y + (tgt.y - prev.y) * (i / steps) + (Math.random() - 0.5) * 40;
        segs.push({ x: nx, y: ny }); cx = nx; cy = ny;
      }
      this.bolts.push({ from: prev, to: tgt, segs, life: 0.3, max: 0.3, color });
      prev = tgt;
    }
    this.shakeAdd(5);
  },
  tornado(x, y, dur) { this.vortices.push({ x, y, life: dur, max: dur, r: 30 }); },
  popup(x, y, text, color = '#fff', size = 22) {
    this.popups.push({ x: x + (Math.random() - 0.5) * 30, y, text, color, life: 0.9, max: 0.9, size, vy: -46 });
  },

  update(dt) {
    for (let i = this.parts.length - 1; i >= 0; i--) {
      const p = this.parts[i];
      p.life -= dt;
      if (p.life <= 0) { this.parts.splice(i, 1); continue; }
      if (p.ring) { p.r += (p.maxR - p.r) * 6 * dt; continue; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.g || 0) * dt;
      if (p.drip) p.vx *= 0.96;
    }
    for (let i = this.bolts.length - 1; i >= 0; i--) { this.bolts[i].life -= dt; if (this.bolts[i].life <= 0) this.bolts.splice(i, 1); }
    for (let i = this.trails.length - 1; i >= 0; i--) { this.trails[i].life -= dt; if (this.trails[i].life <= 0) this.trails.splice(i, 1); }
    for (let i = this.vortices.length - 1; i >= 0; i--) {
      const v = this.vortices[i]; v.life -= dt; v.r += 40 * dt; v.angle = (v.angle || 0) + dt * 8;
      if (v.life <= 0) this.vortices.splice(i, 1);
    }
    for (let i = this.popups.length - 1; i >= 0; i--) {
      const p = this.popups[i]; p.life -= dt; p.y += p.vy * dt; p.vy *= 0.94;
      if (p.life <= 0) this.popups.splice(i, 1);
    }
    if (this.shake > 0) this.shake *= 0.86;
  },

  draw(ctx) {
    // 龙卷风
    for (const v of this.vortices) {
      const a = v.life / v.max;
      ctx.save(); ctx.translate(v.x, v.y); ctx.globalAlpha = 0.55 * a;
      for (let k = 0; k < 3; k++) {
        ctx.strokeStyle = k === 1 ? '#26ffe6' : '#bfe9ff'; ctx.lineWidth = 4; glow(ctx, '#7fd4ff', 10);
        ctx.beginPath();
        for (let ang = 0; ang < Math.PI * 4; ang += 0.3) {
          const rr = (ang / (Math.PI * 4)) * v.r;
          const px = Math.cos(ang + v.angle + k * 2) * rr;
          const py = Math.sin(ang + v.angle + k * 2) * rr * 0.6 - (1 - a) * 20;
          if (ang === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
      glowOff(ctx); ctx.restore();
    }
    // 闪电
    for (const b of this.bolts) {
      ctx.save(); ctx.globalAlpha = b.life / b.max; ctx.strokeStyle = b.color; ctx.lineWidth = 4; ctx.lineCap = 'round';
      glow(ctx, b.color, 16);
      ctx.beginPath(); ctx.moveTo(b.from.x, b.from.y);
      for (const s of b.segs) ctx.lineTo(s.x, s.y);
      ctx.lineTo(b.to.x, b.to.y); ctx.stroke(); glowOff(ctx); ctx.restore();
    }
    // 斩击辉光残影
    for (const tr of this.trails) {
      const a = tr.life / tr.max;
      ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = tr.color; ctx.lineWidth = 8 * a + 2;
      ctx.lineCap = 'round'; ctx.lineJoin = 'round'; glow(ctx, tr.color, 18);
      ctx.beginPath();
      tr.pts.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y));
      ctx.stroke(); glowOff(ctx); ctx.restore();
    }
    // 粒子
    for (const p of this.parts) {
      ctx.save(); ctx.globalAlpha = Math.max(0, p.life / p.max);
      if (p.ring) {
        ctx.strokeStyle = p.color; ctx.lineWidth = 5; glow(ctx, p.color, 12);
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.stroke(); glowOff(ctx);
      } else {
        ctx.fillStyle = p.color; glow(ctx, p.color, 8);
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill(); glowOff(ctx);
      }
      ctx.restore();
    }
    // 浮动弹字
    for (const p of this.popups) {
      ctx.save(); ctx.globalAlpha = Math.max(0, Math.min(1, p.life / p.max * 1.4));
      ctx.font = `900 ${p.size}px system-ui, 'Baloo 2', sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.strokeText(p.text, p.x, p.y);
      ctx.fillStyle = p.color; ctx.fillText(p.text, p.x, p.y);
      ctx.restore();
    }
  },
};

function glow(ctx, color, blur) { ctx.shadowColor = color; ctx.shadowBlur = blur; }
function glowOff(ctx) { ctx.shadowBlur = 0; }

export default Effects;
