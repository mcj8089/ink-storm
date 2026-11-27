// swarm.js — 怪物集群：生成 / 行为 / 弹幕 / 命中判定
import { GAME_CONFIG } from '../../config/game.config.js';

const P = GAME_CONFIG.physics;
const ENEMIES = GAME_CONFIG.enemies;

function distToSeg(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1, dy = y2 - y1;
  const len2 = dx * dx + dy * dy || 1;
  let t = ((px - x1) * dx + (py - y1) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  const cx = x1 + t * dx, cy = y1 + t * dy;
  return Math.hypot(px - cx, py - cy);
}

export class Swarm {
  constructor() { this.enemies = []; this.projectiles = []; }

  clear() { this.enemies.length = 0; this.projectiles.length = 0; }

  spawnNormal(type, x, y, speed, rOverride) {
    const def = ENEMIES[type] || ENEMIES.blob;
    const hp = def.hp;
    this.enemies.push({
      x, y, r: rOverride || def.r, color: def.color, type, kind: def.kind,
      seed: Math.random() * 9, speed: speed * def.speed, baseSpeed: speed * def.speed,
      hp, maxHp: hp, alive: true, boss: null, attackCd: 0, hitFlash: 0,
      fireT: def.fireCd ? def.fireCd * (0.5 + Math.random()) : 0, fireCd: def.fireCd || 0,
      dashTimer: def.dashCd ? def.dashCd * (0.5 + Math.random()) : 0, dashing: false,
      aim: 0, strafe: Math.random() < 0.5 ? 1 : -1,
    });
  }

  spawnBoss(kind, x, y, hp) {
    const colors = { golem: '#9b5cff', dragon: '#46c98a', spider: '#ff8a3d', final: '#a06bff' };
    this.enemies.push({
      x, y, r: 70, color: colors[kind] || '#a06bff', type: 'boss', kind: 'boss',
      seed: Math.random() * 9, speed: 16, baseSpeed: 16, hp, maxHp: hp, alive: true,
      boss: kind, attackCd: 0, hitFlash: 0, attackTimer: P.bossFireCd, enraged: false,
      summoned: false, aim: 0, strafe: 1,
    });
  }

  get boss() { return this.enemies.find(e => e.boss); }
  get count() { return this.enemies.length; }

  // 怪物发射墨水弹
  _fireProjectile(e, hero, spread = 1) {
    const base = Math.atan2(hero.y - e.y, hero.x - e.x);
    for (let i = 0; i < spread; i++) {
      const a = base + (i - (spread - 1) / 2) * 0.32;
      this.projectiles.push({
        x: e.x + Math.cos(a) * (e.r + 6), y: e.y + Math.sin(a) * (e.r + 6),
        vx: Math.cos(a) * P.projectileSpeed, vy: Math.sin(a) * P.projectileSpeed,
        r: P.projectileRadius, life: 4, dmg: 1, color: e.color,
      });
    }
  }

  update(dt, hero, mods) {
    const events = { reached: 0, damage: 0 };
    const spdScale = (mods.slow || 1) * (mods.freeze || 1);
    for (const e of this.enemies) {
      if (!e.alive) continue;
      if (e.hitFlash > 0) e.hitFlash -= dt;
      const dx = hero.x - e.x, dy = hero.y - e.y;
      const d = Math.hypot(dx, dy) || 1;
      e.aim = Math.atan2(dy, dx);

      if (e.boss) { this._updateBoss(e, dt, hero, events); }
      else if (e.kind === 'shooter') {
        // 保持距离并周期射击
        e.fireT -= dt;
        if (d > 270) { e.x += (dx / d) * e.speed * spdScale * dt; e.y += (dy / d) * e.speed * spdScale * dt; }
        else { e.x += (-dy / d) * e.speed * spdScale * 0.6 * e.strafe * dt; e.y += (dx / d) * e.speed * spdScale * 0.6 * e.strafe * dt; }
        if (e.fireT <= 0 && d < 520) { this._fireProjectile(e, hero, 1); e.fireT = e.fireCd; }
      }
      else if (e.kind === 'charger') {
        if (e.dashing) { e.x += Math.cos(e.aim) * e.baseSpeed * 7 * spdScale * dt; e.y += Math.sin(e.aim) * e.baseSpeed * 7 * spdScale * dt; e.dashTimer -= dt; if (e.dashTimer <= 0) { e.dashing = false; e.dashTimer = e.defDash || 2.6; } }
        else { e.x += (dx / d) * e.speed * spdScale * dt; e.y += (dy / d) * e.speed * spdScale * dt; e.dashTimer -= dt; if (e.dashTimer <= 0) { e.dashing = true; e.dashTimer = 0.55; } }
      }
      else { // basic / tank / splitter / runner
        e.x += (dx / d) * e.speed * spdScale * dt; e.y += (dy / d) * e.speed * spdScale * dt;
      }

      const touch = e.r + P.heroRadius;
      if (d < touch) {
        e.attackCd -= dt;
        if (e.attackCd <= 0) {
          e.attackCd = e.boss ? 1.0 : 0.6;
          events.reached++;
          if (hero.shield > 0) { if (!e.boss) e.alive = false; }
          else { events.damage += (e.boss ? 2 : 1); if (!e.boss) e.alive = false; }
        }
      }
    }

    // 弹幕更新 + 命中英雄
    for (const p of this.projectiles) {
      p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
      const hd = Math.hypot(p.x - hero.x, p.y - hero.y);
      if (hd < p.r + P.heroRadius) {
        p.dead = true;
        if (hero.shield <= 0) events.damage += p.dmg;
      }
      if (p.x < -40 || p.x > 1320 || p.y < -40 || p.y > 760) p.dead = true;
    }
    this.projectiles = this.projectiles.filter(p => p.life > 0 && !p.dead);

    this.enemies = this.enemies.filter(e => e.alive);
    return events;
  }

  _updateBoss(e, dt, hero, events) {
    // 缓慢靠近 + 周期弹幕 + 狂暴
    const dx = hero.x - e.x, dy = hero.y - e.y, d = Math.hypot(dx, dy) || 1;
    if (d > 220) { e.x += (dx / d) * e.speed * dt; e.y += (dy / d) * e.speed * dt; }
    if (!e.enraged && e.hp / e.maxHp < P.bossEnrageAt) {
      e.enraged = true; e.speed = e.baseSpeed * 1.6;
      if (!e.summoned) { e.summoned = true; for (let i = 0; i < 2; i++) this.spawnNormal('runner', e.x + (i ? 60 : -60), e.y, 55); }
    }
    e.attackTimer -= dt;
    if (e.attackTimer <= 0) {
      const spread = e.enraged ? 5 : 3;
      this._fireProjectile(e, hero, spread);
      e.attackTimer = P.bossFireCd * (e.enraged ? 0.6 : 1);
    }
  }

  _damage(e, dmg) {
    if (!e.alive) return;
    e.hp -= dmg; e.hitFlash = 0.12;
    if (e.hp <= 0) {
      e.alive = false;
      if (e.type === 'splitter' && e.r > 18) {
        for (let i = 0; i < 2; i++) this.spawnNormal('blob', e.x + (i ? 16 : -16), e.y, e.baseSpeed * 1.1, 14);
      }
    }
  }

  hitLine(x1, y1, x2, y2, width, dmg) {
    const killed = [];
    for (const e of this.enemies) {
      if (!e.alive) continue;
      if (distToSeg(e.x, e.y, x1, y1, x2, y2) <= width / 2 + e.r) {
        this._damage(e, dmg); if (!e.alive) killed.push(e);
      }
    }
    return killed;
  }
  hitCircle(cx, cy, cr, dmg) {
    const killed = [];
    for (const e of this.enemies) {
      if (!e.alive) continue;
      if (Math.hypot(e.x - cx, e.y - cy) <= cr + e.r) { this._damage(e, dmg); if (!e.alive) killed.push(e); }
    }
    return killed;
  }
  hitRadius(cx, cy, cr, dmg) {
    const killed = [];
    for (const e of this.enemies) {
      if (!e.alive) continue;
      if (Math.hypot(e.x - cx, e.y - cy) <= cr) { this._damage(e, dmg); if (!e.alive) killed.push(e); }
    }
    return killed;
  }
  hitAll(dmg, max = 99) {
    const killed = []; let n = 0;
    for (const e of this.enemies) {
      if (!e.alive) continue;
      this._damage(e, dmg); if (!e.alive) killed.push(e);
      if (++n >= max) break;
    }
    return killed;
  }
}

export default Swarm;
