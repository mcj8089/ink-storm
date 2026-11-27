// engine.js — 主循环 / 输入 / 形状识别 / 战斗 / 经济 / 掉落 / 连击分层
import { GAME_CONFIG } from '../../config/game.config.js';
import { Level, TOTAL_LEVELS } from './level.js';
import { Swarm } from './swarm.js';
import { Effects } from '../art/effects.js';
import { drawBackground, drawFlower } from '../art/scene.js';
import { drawHero, drawEnemy } from '../art/enemies.js';
import { Audio } from '../core/audio.js';
import { Storage } from '../core/storage.js';
import { I18N } from '../core/i18n.js';
import { GameSDK } from '../sdk/gamesdk.js';

const V = GAME_CONFIG.view;
const E = GAME_CONFIG.economy;
const P = GAME_CONFIG.physics;
const CARD_KEYS = ['bigInk', 'fastInk', 'sharp', 'wideLasso', 'thorn', 'storm', 'bomb', 'heart', 'fever', 'combo', 'slow', 'magnet'];

function angleDiff(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}
function pkLabel(type) {
  const l = GAME_CONFIG.pickups[type] && GAME_CONFIG.pickups[type].label;
  return l ? (l[I18N.lang] || l.en) : type;
}

export class Engine {
  constructor(canvas, ui) {
    this.canvas = canvas;
    canvas.width = V.designWidth; canvas.height = V.designHeight;
    this.ctx = canvas.getContext('2d');
    this.ui = ui;
    this.hero = { x: V.designWidth / 2, y: V.designHeight / 2, shield: 0 };
    this.swarm = new Swarm();
    this.level = new Level(this.swarm);
    this.state = 'menu';
    this.stroke = null;
    this.flowers = [];
    this.tornadoes = [];
    this.pickups = [];
    this.freezeTimer = 0; this.magnetTimer = 0; this.rainbowTimer = 0;
    this._tierIdx = 0; this._bossEnraged = false;
    this.lastKillT = 0;
    this.combo = 0; this.fever = 0; this.feverActive = false; this.feverTimer = 0;
    this.score = 0; this.coins = 0; this.best = Storage.getBest();
    this.mods = this._freshMods();
    this._bind();
  }

  _freshMods() {
    return { maxInkMul: 1, inkRegenMul: 1, slashDmgMul: 1, lassoMul: 1, thorn: false,
      tornadoMul: 1, tornadoDur: 1, bombMul: 1, hearts: 0, feverMul: 1, comboDecayMul: 1,
      slow: 1, coinMul: 1, slashDmg: 1, freeze: 1, dmgBoost: 1, radBoost: 1, timeWarp: 1 };
  }

  _bind() {
    const c = this.canvas;
    c.addEventListener('pointerdown', e => this._onDown(e));
    c.addEventListener('pointermove', e => this._onMove(e));
    window.addEventListener('pointerup', e => this._onUp(e));
    window.addEventListener('keydown', e => { if (e.key === 'p' || e.key === 'P') this.togglePause(); });
  }

  _toLocal(e) {
    const r = this.canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) / r.width * V.designWidth, y: (e.clientY - r.top) / r.height * V.designHeight };
  }

  _onDown(e) {
    if (this.state !== 'playing') return;
    Audio.unlock();
    const p = this._toLocal(e);
    this.stroke = { points: [p], color: this._penColor() };
  }
  _onMove(e) {
    if (!this.stroke) return;
    this.stroke.points.push(this._toLocal(e));
  }
  _onUp(e) {
    if (!this.stroke) return;
    const stroke = this.stroke; this.stroke = null;
    if (this.state !== 'playing') return;
    let res;
    if (stroke.points.length < 2) res = { type: 'tap' };
    else res = this._classify(stroke.points);
    if (res) this._doAction(res, stroke);
  }

  _penColor() {
    if (this.rainbowTimer > 0) return GAME_CONFIG.pens.galaxy;
    return GAME_CONFIG.pens.neon;
  }

  // ---- 形状识别 ----
  _classify(pts) {
    if (!pts || pts.length < 2) return null;
    let total = 0; const segs = [];
    for (let i = 1; i < pts.length; i++) {
      const dx = pts[i].x - pts[i - 1].x, dy = pts[i].y - pts[i - 1].y;
      const len = Math.hypot(dx, dy); total += len;
      segs.push({ ang: Math.atan2(dy, dx), len });
    }
    if (total < 26) return { type: 'tap' };
    const s = pts[0], en = pts[pts.length - 1];
    const closure = Math.hypot(s.x - en.x, s.y - en.y) / total;
    const straight = total / (Math.hypot(s.x - en.x, s.y - en.y) + 1);
    let totalTurn = 0, corners = 0, prev = segs[0].ang;
    for (const sg of segs) { const d = angleDiff(sg.ang, prev); totalTurn += Math.abs(d); if (Math.abs(d) > 0.9) corners++; prev = sg.ang; }
    let cx = 0, cy = 0; for (const p of pts) { cx += p.x; cy += p.y; } cx /= pts.length; cy /= pts.length;
    let rmin = 1e9, rmax = 0; for (const p of pts) { const r = Math.hypot(p.x - cx, p.y - cy); rmin = Math.min(rmin, r); rmax = Math.max(rmax, r); }
    if (totalTurn > 9.0 && rmax / rmin > 1.4) return { type: 'spiral' };
    if (corners === 3) return { type: 'triangle' };
    if (corners >= 4) return { type: 'zigzag' };
    if (closure < 0.33 && straight > 1.45) return { type: 'circle' };
    if (straight < 1.5) return { type: 'slash' };
    if (closure < 0.42) return { type: 'circle' };
    return { type: 'zigzag' };
  }

  // ---- 动作执行 ----
  _doAction(res, stroke) {
    const pts = stroke.points;
    let cost = 0;
    if (res.type === 'tap') cost = 12;
    else { let len = 0; for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y); cost = Math.min(45, Math.max(4, len * P.dragInkCost)); }
    if (this.feverActive) cost = 0;
    if (this.ink < cost) { Audio.play('click'); this.ui.toast(I18N.t('ink') + '!'); return; }
    this.ink -= cost;
    this._flowerPenalty(res, stroke);
    if (res.type === 'slash') this._slash(pts);
    else if (res.type === 'circle') this._lasso(pts);
    else if (res.type === 'zigzag') this._zap();
    else if (res.type === 'spiral') this._tornado(pts);
    else if (res.type === 'triangle') this._shield();
    else if (res.type === 'tap') this._bomb(pts[pts.length - 1]);
  }

  _flowerPenalty(res, stroke) {
    if (!this.flowers.length) return;
    const hit = (x, y, r = 14) => this.flowers.find(f => Math.hypot(f.x - x, f.y - y) < f.r + r);
    let f = null;
    if (res.type === 'tap' || res.type === 'bomb') {
      const p = stroke.points[stroke.points.length - 1];
      f = hit(p.x, p.y, res.type === 'bomb' ? P.inkBombRadius * this.mods.bombMul * this.mods.radBoost : 18);
    } else if (res.type === 'circle') {
      let cx = 0, cy = 0; for (const p of stroke.points) { cx += p.x; cy += p.y; } cx /= stroke.points.length; cy /= stroke.points.length;
      let rad = 0; for (const p of stroke.points) rad += Math.hypot(p.x - cx, p.y - cy); rad /= stroke.points.length;
      f = this.flowers.find(fl => Math.hypot(fl.x - cx, fl.y - cy) < rad + fl.r);
    } else { for (const p of stroke.points) { const ff = hit(p.x, p.y); if (ff) { f = ff; break; } } }
    if (f) {
      this.hearts -= 1; this.combo = 0; this._tierIdx = 0;
      Audio.play('hurt'); Effects.burst(f.x, f.y, '#ff5c9d', 16, 180); Effects.shakeAdd(6);
      this.ui.toast('🌸');
      if (this.hearts <= 0) { this.hearts = 0; this._gameOver(); }
    }
  }

  _slash(pts) {
    Effects.slashTrail(pts, this._penColor());
    Audio.play('slash');
    const w = P.slashWidth;
    const dmg = this.mods.slashDmgMul * this.mods.dmgBoost;
    let killed = [];
    for (let i = 1; i < pts.length; i++) killed = killed.concat(this.swarm.hitLine(pts[i - 1].x, pts[i - 1].y, pts[i].x, pts[i].y, w, dmg));
    this._onKills(killed, 'slash');
  }
  _lasso(pts) {
    let cx = 0, cy = 0; for (const p of pts) { cx += p.x; cy += p.y; } cx /= pts.length; cy /= pts.length;
    let rad = 0; for (const p of pts) rad += Math.hypot(p.x - cx, p.y - cy); rad /= pts.length;
    rad *= this.mods.lassoMul * this.mods.radBoost;
    Effects.slashTrail(pts, '#ffd24a');
    Audio.play('lasso');
    const killed = this.swarm.hitCircle(cx, cy, rad, this.mods.slashDmgMul * 1.1 * this.mods.dmgBoost);
    this._onKills(killed, 'lasso');
  }
  _zap() {
    const targets = this.swarm.enemies.slice(0, 8);
    if (!targets.length) { Audio.play('click'); return; }
    Effects.lightning(targets.map(e => ({ x: e.x, y: e.y })));
    Audio.play('zap');
    const killed = this.swarm.hitAll(this.mods.slashDmgMul * this.mods.dmgBoost);
    this._onKills(killed, 'zap');
  }
  _tornado(pts) {
    let cx = 0, cy = 0; for (const p of pts) { cx += p.x; cy += p.y; } cx /= pts.length; cy /= pts.length;
    const dur = P.tornadoDuration * this.mods.tornadoDur;
    this.tornadoes.push({ x: cx, y: cy, life: dur, max: dur, r: 120 * this.mods.tornadoMul * this.mods.radBoost });
    Effects.tornado(cx, cy, dur);
    Audio.play('tornado');
  }
  _shield() {
    this.hero.shield = P.shieldDuration;
    Audio.play('shield'); this.ui.toast(I18N.t('shield'));
  }
  _bomb(p) {
    const r = P.inkBombRadius * this.mods.bombMul * this.mods.radBoost;
    Effects.explosion(p.x, p.y, r, '#ff8a3d');
    Audio.play('bomb');
    const killed = this.swarm.hitRadius(p.x, p.y, r, 3 * this.mods.slashDmgMul * this.mods.dmgBoost);
    this._onKills(killed, 'bomb');
  }

  _onKills(killed, kind) {
    for (const e of killed) {
      const isBoss = !!e.boss;
      const mult = this.feverActive ? 2 : 1;
      const comboMul = 1 + Math.min(this.combo * 0.05, 2);
      const gain = Math.round((isBoss ? 200 : 10) * comboMul * mult);
      this.score += gain;
      this.coins += Math.round((isBoss ? E.coinPerBoss : E.coinPerKill) * this.mods.coinMul);
      this.fever = Math.min(P.feverMax, this.fever + P.feverPerKill * this.mods.feverMul);
      this.combo++;
      this.lastKillT = performance.now();
      Effects.burst(e.x, e.y, e.color, isBoss ? 30 : 12, isBoss ? 240 : 160);
      if (isBoss) { Audio.play('boss'); this.ui.hideBossBar(); Effects.popup(e.x, e.y - 40, '+' + gain, '#ffd24a', 30); }
      else if (this.combo % 5 === 0) { const tier = this._tier(); Effects.popup(this.hero.x, this.hero.y - 64, 'x' + this.combo + ' ' + (tier.name[I18N.lang] || tier.name.en), tier.color, 24); }
      this._dropPickup(e.x, e.y);
    }
    if (killed.length) {
      if (this.fever >= P.feverMax && !this.feverActive) this._startFever();
      Audio.play(kind === 'bomb' ? 'bomb' : 'hit');
      this._syncHud();
    }
  }

  _tier() {
    const tiers = GAME_CONFIG.comboTiers; let idx = 0;
    for (let i = 0; i < tiers.length; i++) if (this.combo >= tiers[i].min) idx = i;
    if (idx > this._tierIdx) { this._tierIdx = idx; Effects.popup(this.hero.x, this.hero.y - 92, (tiers[idx].name[I18N.lang] || tiers[idx].name.en), tiers[idx].color, 28); }
    return tiers[idx];
  }

  _dropPickup(x, y) {
    if (Math.random() > P.dropChance) return;
    const pk = GAME_CONFIG.pickups; const keys = Object.keys(pk);
    let total = 0; for (const k of keys) total += pk[k].weight;
    let r = Math.random() * total, chosen = keys[0];
    for (const k of keys) { r -= pk[k].weight; if (r <= 0) { chosen = k; break; } }
    this.pickups.push({ type: chosen, x, y, bob: Math.random() * 6, r: 15, t: 0 });
  }
  _collectPickup(p) {
    const col = (GAME_CONFIG.pickups[p.type] || {}).color || '#fff';
    let txt = pkLabel(p.type);
    if (p.type === 'heart') this.hearts = Math.min(this.maxHearts || 5, this.hearts + 1);
    else if (p.type === 'ink') this.ink = Math.min(this.maxInk || 100, this.ink + 40);
    else if (p.type === 'fever') { this.fever = Math.min(P.feverMax, this.fever + 35); if (this.fever >= P.feverMax && !this.feverActive) this._startFever(); }
    else if (p.type === 'magnet') { this.magnetTimer = P.magnetDuration; txt = '🧲 ' + txt; }
    else if (p.type === 'freeze') { this.freezeTimer = P.freezeDuration; txt = '❄ ' + txt; }
    else if (p.type === 'rainbow') { this.rainbowTimer = P.rainbowDuration; txt = '🌈 ' + txt; }
    Effects.popup(this.hero.x, this.hero.y - 50, txt, col, 22);
    Effects.burst(this.hero.x, this.hero.y, col, 14, 150);
    Audio.play('powerup');
  }

  _startFever() {
    this.feverActive = true; this.feverTimer = P.feverWindow;
    Audio.play('fever'); this.ui.toast(I18N.t('fever')); Effects.shakeAdd(8);
  }

  // ---- 流程 ----
  startGame() {
    this.mods = this._freshMods();
    this.score = 0; this.coins = 0; this.combo = 0; this.fever = 0; this._tierIdx = 0;
    this.feverActive = false; this.tornadoes.length = 0; this.pickups.length = 0;
    this.freezeTimer = this.magnetTimer = this.rainbowTimer = 0; this._bossEnraged = false;
    this.best = Storage.getBest(); this.hero.shield = 0;
    this.startLevel(0);
    GameSDK.track('game_start');
  }

  startLevel(index) {
    this.level.start(index);
    this.swarm.clear(); Effects.reset();
    this.hero.shield = 0; this.tornadoes.length = 0; this.pickups.length = 0;
    this._bossEnraged = false; this._tierIdx = 0;
    this.maxInk = this.level.cfg.ink * this.mods.maxInkMul;
    this.ink = this.maxInk;
    this.maxHearts = E.startHearts + this.mods.hearts;
    this.hearts = this.maxHearts;
    this.flowers = [];
    const n = 4 + index;
    for (let i = 0; i < n; i++) this.flowers.push({ x: 120 + Math.random() * (V.designWidth - 240), y: 120 + Math.random() * (V.designHeight - 240), r: 16 + Math.random() * 8 });
    this.level.onBossIncoming = () => { Audio.play('boss'); this.ui.bossIncoming(); };
    this.level.onClear = () => this._onLevelClear();
    this.state = 'playing';
    this._syncHud();
    Audio.unlock();
    Audio.playBgm(this.level.cfg.boss ? 'bgm_boss' : 'bgm_play');
    GameSDK.track('level_start', { level: index + 1 });
  }

  _onLevelClear() {
    Audio.stopBgm(); Audio.play('levelup');
    Storage.addCoins(this.coins);
    if (this.level.isLast) { this._win(); return; }
    this.state = 'cards';
    const picks = this._rollCards();
    this.ui.showCards(picks, (key) => this._applyCard(key));
  }

  _rollCards() {
    const pool = CARD_KEYS.slice(); const out = [];
    while (out.length < 3 && pool.length) out.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
    return out;
  }

  _applyCard(key) {
    const m = this.mods;
    switch (key) {
      case 'bigInk': m.maxInkMul *= 1.3; break;
      case 'fastInk': m.inkRegenMul *= 1.25; break;
      case 'sharp': m.slashDmgMul *= 1.4; break;
      case 'wideLasso': m.lassoMul *= 1.3; break;
      case 'thorn': m.thorn = true; break;
      case 'storm': m.tornadoMul *= 1.4; m.tornadoDur *= 1.3; break;
      case 'bomb': m.bombMul *= 1.5; break;
      case 'heart': m.hearts += 1; break;
      case 'fever': m.feverMul *= 1.3; break;
      case 'combo': m.comboDecayMul *= 1.3; break;
      case 'slow': m.slow *= 0.85; break;
      case 'magnet': m.coinMul *= 1.5; break;
    }
    Audio.play('card');
    this.ui.hideCards();
    this.startLevel(this.level.index + 1);
  }

  togglePause() {
    if (this.state === 'playing') { this.state = 'paused'; Audio.stopBgm(); this.ui.showPause(); }
    else if (this.state === 'paused') { this.state = 'playing'; Audio.playBgm(this.level.cfg.boss ? 'bgm_boss' : 'bgm_play'); this.ui.hidePause(); }
  }
  resume() { if (this.state === 'paused') this.togglePause(); }

  _gameOver() {
    this.state = 'gameover';
    Audio.stopBgm(); Audio.play('gameover');
    Storage.setBest(this.score);
    GameSDK.track('game_over', { score: this.score, level: this.level.index + 1 });
    this.ui.showGameOver(this.score, this.best);
  }
  _win() {
    this.state = 'win';
    Audio.stopBgm(); Audio.playBgm('bgm_win');
    Storage.setBest(this.score);
    GameSDK.track('win', { score: this.score });
    this.ui.showWin(this.score, this.best);
  }

  revive() {
    this.hearts = Math.max(1, Math.floor(this.maxHearts / 2));
    this.ink = this.maxInk; this.state = 'playing';
    this.ui.hideGameOver();
    Audio.playBgm(this.level.cfg.boss ? 'bgm_boss' : 'bgm_play');
  }

  // ---- 主循环 ----
  start() { this._last = performance.now(); requestAnimationFrame(t => this._loop(t)); }

  _loop(t) {
    let dt = (t - this._last) / 1000; this._last = t;
    if (dt > 0.05) dt = 0.05;
    if (this.state === 'playing') this._update(dt);
    this._draw(t);
    requestAnimationFrame(tt => this._loop(tt));
  }

  _update(dt) {
    // 墨水回复
    const regen = E.inkRegen * this.mods.inkRegenMul * (this.feverActive ? 2 : 1);
    this.ink = Math.min(this.maxInk, this.ink + regen * dt);
    if (this.hero.shield > 0) this.hero.shield -= dt;
    if (this.feverActive) { this.feverTimer -= dt; if (this.feverTimer <= 0) { this.feverActive = false; this.fever = 0; } }
    if (this.combo > 0 && performance.now() - this.lastKillT > 2500 * this.mods.comboDecayMul) { this.combo = 0; this._tierIdx = 0; }
    if (this.freezeTimer > 0) this.freezeTimer -= dt;
    if (this.magnetTimer > 0) this.magnetTimer -= dt;
    if (this.rainbowTimer > 0) this.rainbowTimer -= dt;

    // 动态修正（冰冻 / 彩虹增益）
    this.mods.freeze = this.freezeTimer > 0 ? 0.32 : 1;
    this.mods.dmgBoost = this.rainbowTimer > 0 ? P.rainbowDmgMul : 1;
    this.mods.radBoost = this.rainbowTimer > 0 ? P.rainbowRadiusMul : 1;

    // 龙卷风
    for (const v of this.tornadoes) {
      v.life -= dt;
      const killed = this.swarm.hitRadius(v.x, v.y, v.r * 0.4, 2 * this.mods.slashDmgMul * this.mods.dmgBoost * dt * 4);
      this._onKills(killed, 'tornado');
      for (const e of this.swarm.enemies) { const d = Math.hypot(e.x - v.x, e.y - v.y); if (d < v.r && d > 1) { e.x += (v.x - e.x) / d * 60 * dt; e.y += (v.y - e.y) / d * 60 * dt; } }
    }
    this.tornadoes = this.tornadoes.filter(v => v.life > 0);

    // 关卡刷怪
    this.level.update(dt);

    // 怪物移动 / 撞击 / 弹幕
    const ev = this.swarm.update(dt, this.hero, this.mods);
    if (ev.damage) {
      this.hearts -= ev.damage; this.combo = 0; this._tierIdx = 0;
      Audio.play('hurt'); Effects.burst(this.hero.x, this.hero.y, '#ff5c8a', 14, 180); Effects.shakeAdd(7);
      if (this.hearts <= 0) { this.hearts = 0; this._gameOver(); }
    }

    // 用笔画「斩落」墨水弹
    if (this.stroke && this.stroke.points.length > 1) {
      const pts = this.stroke.points;
      for (const pr of this.swarm.projectiles) {
        if (pr.dead) continue;
        for (let i = 1; i < pts.length; i++) {
          if (Math.hypot(pr.x - pts[i].x, pr.y - pts[i].y) < pr.r + 12) {
            pr.dead = true; Effects.burst(pr.x, pr.y, pr.color, 8, 120); this.score += 2; Audio.play('hit'); break;
          }
        }
      }
      this.swarm.projectiles = this.swarm.projectiles.filter(p => !p.dead);
    }

    // 掉落物
    for (const p of this.pickups) {
      p.t += dt;
      if (this.magnetTimer > 0) { const dx = this.hero.x - p.x, dy = this.hero.y - p.y, d = Math.hypot(dx, dy) || 1; p.x += dx / d * 240 * dt; p.y += dy / d * 240 * dt; }
      if (Math.hypot(p.x - this.hero.x, p.y - this.hero.y) < P.heroRadius + p.r) { this._collectPickup(p); p.dead = true; }
    }
    this.pickups = this.pickups.filter(p => !p.dead);

    // Boss 狂暴反馈
    const boss = this.swarm.boss;
    if (boss) {
      this.ui.showBossBar(boss.hp / boss.maxHp, this.level.cfg.boss);
      if (boss.enraged && !this._bossEnraged) { this._bossEnraged = true; Audio.play('boss'); this.ui.toast(I18N.lang === 'zh' ? 'BOSS 狂暴！' : 'BOSS ENRAGED!'); }
    } else this.ui.hideBossBar();

    Effects.update(dt);
    this._syncHud();
  }

  _syncHud() {
    this.ui.setHUD({
      ink: this.ink, inkMax: this.maxInk, hearts: this.hearts, maxHearts: this.maxHearts,
      score: this.score, combo: this.combo, fever: this.fever, feverMax: P.feverMax, feverActive: this.feverActive,
      level: this.level.index + 1, total: TOTAL_LEVELS, time: this.level.timeLeft, coins: this.coins, best: this.best,
      freeze: this.freezeTimer, magnet: this.magnetTimer, rainbow: this.rainbowTimer,
    });
  }

  _draw(t) {
    const ctx = this.ctx;
    ctx.save();
    if (Effects.shake > 0.2) ctx.translate((Math.random() - 0.5) * Effects.shake, (Math.random() - 0.5) * Effects.shake);
    drawBackground(ctx, V.designWidth, V.designHeight, this.level.cfg ? this.level.cfg.world : 'notebook', t);
    for (const f of this.flowers) drawFlower(ctx, f.x, f.y, f.r, t);
    for (const e of this.swarm.enemies) {
      if (e.hitFlash > 0) { ctx.save(); ctx.globalAlpha = 0.6; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(e.x, e.y, e.r + 4, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
      drawEnemy(ctx, e, t);
    }
    this._drawProjectiles(ctx);
    this._drawPickups(ctx, t);
    drawHero(ctx, this.hero.x, this.hero.y, P.heroRadius, t, this.hero.shield > 0);
    Effects.draw(ctx);
    if (this.stroke && this.stroke.points.length > 1) {
      ctx.save(); ctx.strokeStyle = this.stroke.color; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      glow(ctx, this.stroke.color, 16);
      ctx.beginPath(); this.stroke.points.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.stroke(); glowOff(ctx); ctx.restore();
    }
    if (this.feverActive) this._drawFever(ctx, t);
    ctx.restore();
  }

  _drawFever(ctx, t) {
    ctx.save();
    const pulse = 0.06 + 0.04 * Math.sin(t / 90);
    ctx.fillStyle = '#ff5c8a'; ctx.globalAlpha = pulse + 0.04; ctx.fillRect(0, 0, V.designWidth, V.designHeight);
    ctx.globalAlpha = 0.10; ctx.strokeStyle = '#ffd24a'; ctx.lineWidth = 3;
    for (let i = 0; i < 6; i++) { const y = (t / 6 + i * 120) % V.designHeight; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(V.designWidth, y); ctx.stroke(); }
    ctx.restore();
  }

  _drawProjectiles(ctx) {
    for (const p of this.swarm.projectiles) {
      ctx.save(); glow(ctx, p.color, 14); ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill(); glowOff(ctx);
      ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 0.4, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  }

  _drawPickups(ctx, t) {
    for (const p of this.pickups) {
      const col = (GAME_CONFIG.pickups[p.type] || {}).color || '#fff';
      const yy = p.y + Math.sin(t / 240 + p.bob) * 4;
      ctx.save(); ctx.translate(p.x, yy); glow(ctx, col, 14);
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(0, 0, p.r, 0, Math.PI * 2); ctx.fill(); glowOff(ctx);
      ctx.fillStyle = '#fff'; ctx.font = '900 16px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(symbolFor(p.type), 0, 1);
      ctx.restore();
    }
  }
}

function symbolFor(type) {
  return ({ heart: '♥', ink: '墨', fever: '★', magnet: '🧲', freeze: '❄', rainbow: '🌈' })[type] || '?';
}
function glow(ctx, color, blur) { ctx.shadowColor = color; ctx.shadowBlur = blur; }
function glowOff(ctx) { ctx.shadowBlur = 0; }

export default Engine;
