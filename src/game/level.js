// level.js — 关卡运行时：刷怪调度、Boss 触发、过关事件
import { LEVELS } from '../../config/levels.js';
import { GAME_CONFIG } from '../../config/game.config.js';

const V = GAME_CONFIG.view;
const TYPES = ['blob', 'slime', 'ember', 'shooter', 'charger', 'tank', 'splitter', 'runner'];

function edgePoint() {
  const side = Math.floor(Math.random() * 4);
  const m = 40;
  if (side === 0) return { x: Math.random() * V.designWidth, y: -m };
  if (side === 1) return { x: V.designWidth + m, y: Math.random() * V.designHeight };
  if (side === 2) return { x: Math.random() * V.designWidth, y: V.designHeight + m };
  return { x: -m, y: Math.random() * V.designHeight };
}

function speedFor(index) {
  return GAME_CONFIG.physics.monsterBaseSpeed + GAME_CONFIG.physics.monsterSpeedPerLevel * index;
}

export class Level {
  constructor(swarm) {
    this.swarm = swarm;
    this.index = 0;
    this.cfg = LEVELS[0];
    this.time = 0;
    this.spawnTimer = 0;
    this.bossSpawned = false;
    this.over = false;
    this.onBossIncoming = null;
    this.onClear = null;
  }

  start(index) {
    this.index = index;
    this.cfg = LEVELS[index];
    this.time = this.cfg.duration;
    this.spawnTimer = 0.4;
    this.bossSpawned = false;
    this.over = false;
  }

  spawnFromMix() {
    const mix = this.cfg.mix;
    const pool = [];
    TYPES.forEach((t, i) => { for (let k = 0; k < mix[t]; k++) pool.push(t); });
    if (!pool.length) return;
    const type = pool[Math.floor(Math.random() * pool.length)];
    const p = edgePoint();
    this.swarm.spawnNormal(type, p.x, p.y, speedFor(this.index));
  }

  spawnBoss() {
    const kind = this.cfg.boss;
    const hp = 18 + this.index * 4;
    const p = { x: V.designWidth / 2, y: -120 };
    this.swarm.spawnBoss(kind, p.x, p.y, hp);
  }

  update(dt) {
    if (this.over) return;
    this.time -= dt;

    if (!(this.cfg.boss && this.bossSpawned)) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        this.spawnTimer = this.cfg.spawn;
        this.spawnFromMix();
      }
    }

    if (this.cfg.boss && !this.bossSpawned && this.time <= 0) {
      this.bossSpawned = true;
      if (this.onBossIncoming) this.onBossIncoming();
      this.spawnBoss();
    }

    if (this.cfg.boss) {
      if (this.bossSpawned && !this.swarm.boss) { this.over = true; if (this.onClear) this.onClear(); }
    } else {
      if (this.time <= 0) { this.over = true; if (this.onClear) this.onClear(); }
    }
  }

  get timeLeft() { return Math.max(0, this.time); }
  get isLast() { return this.index >= LEVELS.length - 1; }
}

export const TOTAL_LEVELS = LEVELS.length;
export default Level;
