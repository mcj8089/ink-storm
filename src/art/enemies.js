// enemies.js — 怪物 / BOSS / 英雄的原创涂鸦渲染（程序化，兜底于 AI 图缺失时）
// 目标：贴近宣传图的「可爱手绘怪 + 墨水英雄 + 霓虹辉光」观感。
import { GAME_CONFIG } from '../../config/game.config.js';
import { Assets } from '../core/assets.js';

const S = GAME_CONFIG.skins;
function glowOn(ctx, color, blur = 16) { ctx.shadowColor = color; ctx.shadowBlur = blur; }
function glowOff(ctx) { ctx.shadowBlur = 0; }
function eyePair(ctx, ex, ey, er, look = 0) {
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(ex - er * 1.4, ey, er, 0, Math.PI * 2); ctx.arc(ex + er * 1.4, ey, er, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1a1430';
  const lx = Math.cos(look) * er * 0.5, ly = Math.sin(look) * er * 0.5;
  ctx.beginPath(); ctx.arc(ex - er * 1.4 + lx, ey + ly, er * 0.55, 0, Math.PI * 2); ctx.arc(ex + er * 1.4 + lx, ey + ly, er * 0.55, 0, Math.PI * 2); ctx.fill();
}
function groundShadow(ctx, r) {
  ctx.save(); ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath(); ctx.ellipse(0, r * 0.95, r * 0.8, r * 0.28, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
}

export function drawHero(ctx, x, y, r, t, shieldOn, aura = S.hero.glow) {
  ctx.save();
  ctx.translate(x, y + Math.sin(t / 320) * 3); // 呼吸起伏
  if (shieldOn) {
    ctx.save(); ctx.strokeStyle = '#7fd4ff'; ctx.lineWidth = 4; ctx.globalAlpha = 0.85;
    glowOn(ctx, '#7fd4ff', 18);
    ctx.beginPath(); ctx.arc(0, 0, r + 16 + Math.sin(t / 120) * 3, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
  const img = Assets.get('hero');
  if (img) { ctx.drawImage(img, -r, -r * 1.2, r * 2, r * 2.4); ctx.restore(); return; }

  // 守护光环
  ctx.save(); ctx.globalAlpha = 0.25 + 0.1 * Math.sin(t / 300); glowOn(ctx, aura, 24);
  ctx.fillStyle = aura; ctx.beginPath(); ctx.arc(0, 0, r + 6, 0, Math.PI * 2); ctx.fill(); ctx.restore();

  groundShadow(ctx, r);
  // 墨水瓶身体
  glowOn(ctx, aura, 12);
  ctx.fillStyle = S.hero.body;
  roundRect(ctx, -r * 0.72, -r * 0.85, r * 1.44, r * 1.9, 10); ctx.fill();
  // 瓶颈 + 瓶盖
  ctx.fillStyle = S.hero.body;
  roundRect(ctx, -r * 0.32, -r * 1.18, r * 0.64, r * 0.34, 5); ctx.fill();
  ctx.fillStyle = aura; roundRect(ctx, -r * 0.36, -r * 1.4, r * 0.72, r * 0.26, 5); ctx.fill();
  glowOff(ctx);
  // 高光
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  roundRect(ctx, -r * 0.5, -r * 0.7, r * 0.36, r * 1.3, 8); ctx.fill();
  // 脸
  const blink = (Math.sin(t / 700) > 0.96) ? 0.15 : 1; // 偶尔眨眼
  ctx.save(); ctx.translate(0, -r * 0.1); ctx.scale(1, blink); eyePair(ctx, 0, 0, r * 0.2, 0); ctx.restore();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(0, r * 0.35, r * 0.32, 0.12 * Math.PI, 0.88 * Math.PI); ctx.stroke();
  // 小腮红
  ctx.fillStyle = 'rgba(255,140,160,0.5)';
  ctx.beginPath(); ctx.arc(-r * 0.5, r * 0.2, r * 0.12, 0, Math.PI * 2); ctx.arc(r * 0.5, r * 0.2, r * 0.12, 0, Math.PI * 2); ctx.fill();
  // 手里的小笔（挥舞）
  const sw = Math.sin(t / 160) * 0.5;
  ctx.save(); ctx.translate(r * 0.8, r * 0.2); ctx.rotate(-0.6 + sw);
  ctx.fillStyle = '#ffd24a'; roundRect(ctx, 0, -3, r * 0.8, 6, 3); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(r * 0.8, -4); ctx.lineTo(r * 0.95, 0); ctx.lineTo(r * 0.8, 4); ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.restore();
}

export function drawEnemy(ctx, e, t) {
  ctx.save();
  ctx.translate(e.x, e.y);
  if (e.boss) { drawBoss(ctx, e, t); ctx.restore(); return; }
  const wob = Math.sin(t / 220 + e.seed) * 0.08;
  const sx = 1 + wob, sy = 1 - wob;
  if (e.type === 'shooter') return drawShooter(ctx, e, t);
  if (e.type === 'charger') return drawCharger(ctx, e, t);
  if (e.type === 'tank') return drawTank(ctx, e, t);
  if (e.type === 'splitter') return drawSplitter(ctx, e, t);
  if (e.type === 'runner') return drawRunner(ctx, e, t);
  // 基础三型
  groundShadow(ctx, e.r);
  ctx.save(); ctx.scale(sx, sy);
  glowOn(ctx, e.color, 10);
  ctx.fillStyle = e.color;
  ctx.beginPath(); ctx.ellipse(0, 0, e.r, e.r * 0.92, 0, 0, Math.PI * 2); ctx.fill();
  glowOff(ctx);
  if (e.type === 'ember') { // 火焰尖刺
    ctx.fillStyle = e.color;
    for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; ctx.beginPath(); ctx.moveTo(Math.cos(a) * e.r, Math.sin(a) * e.r); ctx.lineTo(Math.cos(a + 0.25) * e.r * 1.35, Math.sin(a + 0.25) * e.r * 1.35); ctx.lineTo(Math.cos(a + 0.5) * e.r, Math.sin(a + 0.5) * e.r); ctx.fill(); }
  }
  if (e.type === 'slime') { // 滴落底
    ctx.fillStyle = e.color; ctx.beginPath(); ctx.arc(0, e.r * 0.5, e.r * 0.4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  ctx.beginPath(); ctx.ellipse(-e.r * 0.3, -e.r * 0.35, e.r * 0.34, e.r * 0.2, 0, 0, Math.PI * 2); ctx.fill();
  eyePair(ctx, 0, -e.r * 0.05, e.r * 0.2, 0);
  ctx.restore();
  ctx.restore();
}

function drawShooter(ctx, e, t) {
  groundShadow(ctx, e.r);
  const charging = e.fireT != null && e.fireT < 0.5;
  ctx.save(); glowOn(ctx, e.color, charging ? 18 : 8);
  ctx.fillStyle = e.color; ctx.beginPath(); ctx.arc(0, 0, e.r, 0, Math.PI * 2); ctx.fill(); glowOff(ctx);
  // 炮口（朝英雄方向，由 e.aim 提供）
  const aim = e.aim || 0;
  ctx.save(); ctx.rotate(aim);
  ctx.fillStyle = '#0c1430'; roundRect(ctx, e.r * 0.4, -e.r * 0.28, e.r * 0.7, e.r * 0.56, 6); ctx.fill();
  if (charging) { ctx.fillStyle = '#ffe27a'; ctx.beginPath(); ctx.arc(e.r * 1.0, 0, e.r * 0.18, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
  eyePair(ctx, 0, -e.r * 0.1, e.r * 0.18, aim);
  ctx.restore(); ctx.restore();
}
function drawCharger(ctx, e, t) {
  groundShadow(ctx, e.r);
  const dash = e.dashing;
  if (dash) { ctx.save(); ctx.strokeStyle = 'rgba(255,92,110,0.5)'; ctx.lineWidth = 3; for (let i = 1; i <= 3; i++) { ctx.beginPath(); ctx.arc(0, 0, e.r + i * 6, 0, Math.PI * 2); ctx.stroke(); } ctx.restore(); }
  ctx.save(); ctx.rotate(e.aim || 0); glowOn(ctx, e.color, 10);
  ctx.fillStyle = e.color;
  ctx.beginPath(); ctx.moveTo(e.r, 0); ctx.lineTo(-e.r * 0.8, -e.r * 0.8); ctx.lineTo(-e.r * 0.4, 0); ctx.lineTo(-e.r * 0.8, e.r * 0.8); ctx.closePath(); ctx.fill(); glowOff(ctx);
  ctx.restore();
  eyePair(ctx, -e.r * 0.1, -e.r * 0.1, e.r * 0.2, e.aim || 0);
  ctx.restore(); ctx.restore();
}
function drawTank(ctx, e, t) {
  groundShadow(ctx, e.r);
  ctx.save(); glowOn(ctx, e.color, 8);
  ctx.fillStyle = e.color;
  roundRect(ctx, -e.r, -e.r * 0.9, e.r * 2, e.r * 1.8, 14); ctx.fill(); glowOff(ctx);
  // 装甲铆钉
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  for (const px of [-e.r * 0.7, e.r * 0.7]) for (const py of [-e.r * 0.6, e.r * 0.6]) { ctx.beginPath(); ctx.arc(px, py, 3, 0, Math.PI * 2); ctx.fill(); }
  eyePair(ctx, 0, -e.r * 0.1, e.r * 0.18, 0);
  // 血格
  ctx.fillStyle = '#ff5c8a';
  for (let i = 0; i < e.maxHp; i++) { ctx.globalAlpha = i < e.hp ? 1 : 0.25; ctx.fillRect(-e.r * 0.7 + i * (e.r * 0.5), e.r * 0.7, e.r * 0.36, 5); }
  ctx.globalAlpha = 1;
  ctx.restore(); ctx.restore();
}
function drawSplitter(ctx, e, t) {
  groundShadow(ctx, e.r);
  ctx.save(); glowOn(ctx, e.color, 8);
  ctx.fillStyle = e.color; ctx.beginPath(); ctx.arc(0, 0, e.r, 0, Math.PI * 2); ctx.fill(); glowOff(ctx);
  ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(0, -e.r); ctx.lineTo(0, e.r); ctx.stroke();
  eyePair(ctx, 0, -e.r * 0.05, e.r * 0.18, 0);
  ctx.restore(); ctx.restore();
}
function drawRunner(ctx, e, t) {
  groundShadow(ctx, e.r);
  const sp = Math.sin(t / 60 + e.seed);
  ctx.save(); ctx.rotate((e.aim || 0));
  glowOn(ctx, e.color, 10); ctx.fillStyle = e.color;
  ctx.beginPath();
  for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2 + Math.PI / 4; const rr = i % 2 ? e.r * 0.5 : e.r; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
  ctx.closePath(); ctx.fill(); glowOff(ctx);
  ctx.restore();
  eyePair(ctx, 0, -e.r * 0.05, e.r * 0.22, 0);
  ctx.restore(); ctx.restore();
}

function drawBoss(ctx, e, t) {
  const img = Assets.get('boss_' + e.boss);
  ctx.scale(e.r / 70, e.r / 70);
  if (img) { ctx.drawImage(img, -70, -70, 140, 140); return; }
  const col = e.color;
  const enr = e.enraged;
  glowOn(ctx, enr ? '#ff5c6e' : col, 22);
  if (e.boss === 'golem') {
    ctx.fillStyle = col; roundRect(ctx, -60, -50, 120, 100, 12); ctx.fill();
    ctx.fillStyle = '#fff'; roundRect(ctx, -42, -34, 30, 30, 5); roundRect(ctx, 12, -34, 30, 30, 5); ctx.fill();
    ctx.fillStyle = '#1a1430'; ctx.beginPath(); ctx.arc(-27, -19, 8, 0, Math.PI * 2); ctx.arc(27, -19, 8, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#1a1430'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-50, 18); ctx.lineTo(50, 18); ctx.stroke();
    // 裂纹
    ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-10, -50); ctx.lineTo(-4, -10); ctx.lineTo(-16, 20); ctx.stroke();
  } else if (e.boss === 'dragon') {
    for (let i = 4; i >= 0; i--) { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(-i * 24, Math.sin(t / 200 + i) * 8, 30 - i * 3, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(20, 0, 40, 30, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd24a'; ctx.beginPath(); ctx.moveTo(50, -10); ctx.lineTo(78, -34); ctx.lineTo(58, 6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(36, -6, 9, 0, Math.PI * 2); ctx.arc(54, 4, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1a1430'; ctx.beginPath(); ctx.arc(38, -4, 4, 0, Math.PI * 2); ctx.arc(56, 6, 4, 0, Math.PI * 2); ctx.fill();
  } else if (e.boss === 'spider') {
    ctx.strokeStyle = col; ctx.lineWidth = 9; ctx.lineCap = 'round';
    for (let i = -3; i <= 3; i++) { if (i === 0) continue; const bend = Math.sin(t / 300 + i) * 14; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(i * 36, i < 0 ? -40 + bend : 40 + bend, i * 46, i < 0 ? -64 : 64); ctx.stroke(); }
    ctx.fillStyle = col; ctx.beginPath(); ctx.arc(0, 0, 44, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-15, -8, 11, 0, Math.PI * 2); ctx.arc(15, -8, 11, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = enr ? '#ff5c6e' : '#1a1430'; ctx.beginPath(); ctx.arc(-15, -6, 5, 0, Math.PI * 2); ctx.arc(15, -6, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(-10, 14); ctx.lineTo(0, 26); ctx.lineTo(10, 14); ctx.fill();
  } else {
    // 涂鸦之王
    ctx.fillStyle = col;
    ctx.beginPath();
    for (let i = 0; i <= 16; i++) { const a = i / 16 * Math.PI * 2; const rr = 56 + Math.sin(i * 1.7 + t / 300) * 8; const px = Math.cos(a) * rr, py = Math.sin(a) * rr; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffe27a'; ctx.beginPath(); ctx.arc(0, 0, 26, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-12, -6, 9, 0, Math.PI * 2); ctx.arc(12, -6, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1a1430'; ctx.beginPath(); ctx.arc(-12, -4, 4, 0, Math.PI * 2); ctx.arc(12, -4, 4, 0, Math.PI * 2); ctx.fill();
    // 王冠
    ctx.fillStyle = '#ffd24a'; ctx.beginPath(); ctx.moveTo(-30, -52); ctx.lineTo(-18, -70); ctx.lineTo(0, -52); ctx.lineTo(18, -70); ctx.lineTo(30, -52); ctx.closePath(); ctx.fill();
  }
  glowOff(ctx);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
