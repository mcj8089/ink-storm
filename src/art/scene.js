// scene.js — 背景与世界主题绘制（笔记本纸 / 霓虹都市 / 墨色森林 / 宇宙涂鸦）
// 目标：贴近 AI 宣传图的「手绘涂鸦 + 霓虹辉光」观感，更有沉浸感。
import { GAME_CONFIG } from '../../config/game.config.js';

const WORLDS = GAME_CONFIG.worlds;

// 预生成的静态涂鸦装饰（一次性），让页面更"活"
let _deco = null;
function buildDeco(w, h) {
  if (_deco && _deco.w === w && _deco.h === h) return;
  const arr = [];
  const rng = mulberry(20241021);
  const kinds = ['star', 'swirl', 'arrow', 'heart', 'scribble', 'dot'];
  for (let i = 0; i < 26; i++) {
    arr.push({
      x: rng() * w, y: rng() * h,
      s: 10 + rng() * 26, rot: rng() * Math.PI * 2,
      ph: rng() * Math.PI * 2, kind: kinds[(rng() * kinds.length) | 0],
    });
  }
  _deco = { w, h, arr };
}
function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

function vignette(ctx, w, h, color = 'rgba(0,0,0,0.28)', strength = 1) {
  const g = ctx.createRadialGradient(w / 2, h / 2, h * 0.35, w / 2, h / 2, h * 0.85);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, color);
  ctx.save(); ctx.globalAlpha = strength; ctx.fillStyle = g; ctx.fillRect(0, 0, w, h); ctx.restore();
}

function drawDeco(ctx, w, h, t, ink) {
  buildDeco(w, h);
  ctx.save();
  ctx.strokeStyle = ink; ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const d of _deco.arr) {
    const pulse = 0.5 + 0.5 * Math.sin(t / 900 + d.ph);
    ctx.globalAlpha = 0.10 + 0.06 * pulse;
    ctx.save(); ctx.translate(d.x, d.y + Math.sin(t / 1400 + d.ph) * 4); ctx.rotate(d.rot + Math.sin(t / 2000 + d.ph) * 0.2); ctx.scale(d.s / 20, d.s / 20);
    if (d.kind === 'star') {
      for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 - Math.PI / 2; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * 14, Math.sin(a) * 14); ctx.stroke(); }
    } else if (d.kind === 'swirl') {
      ctx.beginPath(); for (let a = 0; a < Math.PI * 3; a += 0.2) { const r = a * 2.2; const px = Math.cos(a) * r, py = Math.sin(a) * r; a === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py); } ctx.stroke();
    } else if (d.kind === 'arrow') {
      ctx.beginPath(); ctx.moveTo(-12, 6); ctx.lineTo(12, -6); ctx.moveTo(4, -12); ctx.lineTo(12, -6); ctx.lineTo(4, 0); ctx.stroke();
    } else if (d.kind === 'heart') {
      ctx.beginPath(); ctx.moveTo(0, 6); ctx.bezierCurveTo(-12, -4, -6, -12, 0, -6); ctx.bezierCurveTo(6, -12, 12, -4, 0, 6); ctx.stroke();
    } else if (d.kind === 'scribble') {
      ctx.beginPath(); for (let i = 0; i < 20; i++) ctx.lineTo(-14 + i * 1.4, Math.sin(i) * 6); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.arc(0, 0, 6, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
  }
  ctx.restore();
}

export function drawBackground(ctx, w, h, worldKey, t) {
  const theme = WORLDS[worldKey] || WORLDS.notebook;
  ctx.fillStyle = theme.paper;
  ctx.fillRect(0, 0, w, h);

  if (worldKey === 'notebook') {
    // 横线 + 左边红线 + 极淡网格点
    ctx.strokeStyle = theme.line; ctx.lineWidth = 1.5;
    for (let y = 64; y < h; y += 42) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
    ctx.strokeStyle = '#ffb3c1'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(96, 0); ctx.lineTo(96, h); ctx.stroke();
    ctx.fillStyle = 'rgba(123,92,255,0.05)';
    for (let x = 40; x < w; x += 40) for (let y = 40; y < h; y += 40) { ctx.beginPath(); ctx.arc(x, y, 1.2, 0, Math.PI * 2); ctx.fill(); }
    drawDeco(ctx, w, h, t, 'rgba(90,70,160,1)');
    // 角落胶带
    cornerTape(ctx, 8, 8, 1); cornerTape(ctx, w - 8, 8, -1); cornerTape(ctx, 8, h - 8, 1, true); cornerTape(ctx, w - 8, h - 8, -1, true);
    vignette(ctx, w, h, 'rgba(40,30,80,0.20)');
  } else if (worldKey === 'city') {
    // 霓虹网格地平线
    ctx.strokeStyle = 'rgba(255,92,138,0.18)'; ctx.lineWidth = 1.5;
    for (let i = 0; i < 16; i++) { const y = 130 + i * 40; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
    for (let x = 0; x <= w; x += 80) { ctx.beginPath(); ctx.moveTo(x, 130); ctx.lineTo(x, h); ctx.stroke(); }
    // 远景霓虹楼群
    const rng = mulberry(7);
    for (let i = 0; i < 16; i++) {
      const bw = 50 + rng() * 70, bh = 90 + rng() * 240; const bx = (i / 16) * w + rng() * 20;
      const grd = ctx.createLinearGradient(0, h - bh, 0, h); grd.addColorStop(0, 'rgba(255,92,138,0.22)'); grd.addColorStop(1, 'rgba(123,92,255,0.05)');
      ctx.fillStyle = grd; ctx.fillRect(bx, h - bh, bw, bh);
      ctx.fillStyle = 'rgba(38,255,230,0.5)';
      for (let wy = h - bh + 12; wy < h - 12; wy += 18) for (let wx = bx + 8; wx < bx + bw - 8; wx += 16) if (rng() > 0.5) ctx.fillRect(wx, wy, 6, 8);
    }
    ctx.fillStyle = theme.accent; ctx.globalAlpha = 0.08; ctx.fillRect(0, 0, w, h); ctx.globalAlpha = 1;
    // 霓虹光晕
    const glow = ctx.createRadialGradient(w / 2, h * 0.7, 50, w / 2, h * 0.7, h * 0.9);
    glow.addColorStop(0, 'rgba(255,92,138,0.12)'); glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow; ctx.fillRect(0, 0, w, h);
    vignette(ctx, w, h, 'rgba(0,0,0,0.45)');
  } else if (worldKey === 'forest') {
    // 墨色树干剪影 + 萤火
    const rng = mulberry(13);
    for (let i = 0; i < 10; i++) {
      const tx = (i / 10) * w + rng() * 30; const th = 140 + rng() * 220;
      ctx.fillStyle = 'rgba(15,30,22,0.55)'; ctx.fillRect(tx, h - th, 24 + rng() * 14, th);
      ctx.beginPath(); ctx.moveTo(tx + 14, h - th); ctx.lineTo(tx - 40, h - th - 40); ctx.lineTo(tx + 4, h - th - 30); ctx.lineTo(tx + 50, h - th - 50); ctx.lineTo(tx + 24, h - th); ctx.fill();
    }
    for (let i = 0; i < 30; i++) {
      const fx = rng() * w, fy = rng() * h; const fl = 0.4 + 0.6 * Math.sin(t / 400 + i);
      ctx.fillStyle = `rgba(92,255,157,${0.5 * fl})`; ctx.beginPath(); ctx.arc(fx, fy, 2 + fl * 1.5, 0, Math.PI * 2); ctx.fill();
    }
    vignette(ctx, w, h, 'rgba(0,0,0,0.40)');
  } else if (worldKey === 'space') {
    // 星云渐变 + 星点 + 流星
    const neb = ctx.createRadialGradient(w * 0.35, h * 0.4, 40, w * 0.5, h * 0.5, h * 0.9);
    neb.addColorStop(0, 'rgba(138,92,255,0.28)'); neb.addColorStop(0.5, 'rgba(80,40,140,0.12)'); neb.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = neb; ctx.fillRect(0, 0, w, h);
    const rng = mulberry(29);
    for (let i = 0; i < 140; i++) { const x = rng() * w, y = rng() * h; const r = (i % 3) + 1; const tw = 0.5 + 0.5 * Math.sin(t / 600 + i); ctx.fillStyle = i % 6 === 0 ? theme.accent : '#cfd6ff'; ctx.globalAlpha = 0.7 * tw; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }
    ctx.globalAlpha = 1;
    const sx = (t / 18 % (w + 200)) - 100, sy = (t / 40 % h);
    ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx - 60, sy - 30); ctx.stroke();
    vignette(ctx, w, h, 'rgba(0,0,0,0.45)');
  }
}

function cornerTape(ctx, x, y, dir, bottom = false) {
  ctx.save(); ctx.translate(x, y); ctx.rotate((bottom ? Math.PI : 0) + (dir < 0 ? Math.PI / 2 : -Math.PI / 2));
  ctx.fillStyle = 'rgba(255,210,74,0.5)'; ctx.fillRect(-26, -10, 52, 20);
  ctx.strokeStyle = 'rgba(180,140,20,0.4)'; ctx.lineWidth = 1; ctx.strokeRect(-26, -10, 52, 20);
  ctx.restore();
}

// 花朵障碍（不可攻击，误伤扣血）
export function drawFlower(ctx, x, y, r, t) {
  const stem = GAME_CONFIG.skins.flower.stem;
  const petal = GAME_CONFIG.skins.flower.color;
  ctx.save();
  ctx.strokeStyle = stem; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, y + r); ctx.lineTo(x, y + r * 2.4); ctx.stroke();
  const sway = Math.sin(t / 600 + x) * 3;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + sway * 0.02;
    ctx.fillStyle = petal; ctx.globalAlpha = 0.95;
    ctx.beginPath();
    ctx.ellipse(x + Math.cos(a) * r * 0.7, y + Math.sin(a) * r * 0.7, r * 0.5, r * 0.3, a, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#ffe27a'; ctx.beginPath(); ctx.arc(x, y, r * 0.45, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ff5c9d'; ctx.beginPath(); ctx.arc(x, y, r * 0.18, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
