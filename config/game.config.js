// game.config.js — 物理 / 视口 / 经济 / 世界主题 / 敌种 / 掉落 / 连击分层 (引擎中立规格)
export const GAME_CONFIG = {
  title: { en: 'Ink Storm', zh: '墨潮风暴' },
  version: '1.1.0',
  // ---- 视口 / 相机 ----
  view: {
    designWidth: 1280,
    designHeight: 720,
    background: '#f6f1e1',
    shakeDecay: 0.86,      // 震屏衰减
    maxShake: 18,
  },
  // ---- 物理 / 战斗 ----
  physics: {
    heroRadius: 46,
    monsterBaseSpeed: 40,  // px/s（设计分辨率）
    monsterSpeedPerLevel: 3.4,
    monsterHpBase: 1,
    dragInkCost: 0.18,
    slashWidth: 28,
    lassoScale: 1.0,
    shieldDuration: 4.2,
    tornadoDuration: 3.0,
    inkBombRadius: 150,
    feverPerKill: 4,
    feverMax: 100,
    feverWindow: 8,
    // 新机制
    projectileSpeed: 235,
    projectileRadius: 11,
    bossFireCd: 2.6,
    bossEnrageAt: 0.35,     // 血量低于此比例进入狂暴
    freezeDuration: 5,
    magnetDuration: 8,
    rainbowDuration: 6,
    rainbowDmgMul: 2,
    rainbowRadiusMul: 1.5,
    dropChance: 0.17,       // 击杀掉落概率
  },
  // ---- 经济 / 升级 ----
  economy: {
    startCoins: 0,
    coinPerKill: 1,
    coinPerBoss: 40,
    startHearts: 5,
    startInk: 100,
    inkMax: 100,
    inkRegen: 9,
    levelUpEvery: 10,
  },
  // ---- 世界主题（每关可切换调色板与背景）----
  worlds: {
    notebook: { name: { en: 'Notebook', zh: '笔记本' }, paper: '#f6f1e1', line: '#cfe3ef', accent: '#7b5cff' },
    city:     { name: { en: 'Neon City', zh: '霓虹都市' }, paper: '#1d2233', line: '#33405e', accent: '#ff5c8a' },
    forest:   { name: { en: 'Ink Forest', zh: '墨色森林' }, paper: '#1f3326', line: '#2f4d3a', accent: '#5cff9d' },
    space:    { name: { en: 'Cosmic Doodle', zh: '宇宙涂鸦' }, paper: '#120e2a', line: '#2a2350', accent: '#8a5cff' },
  },
  // ---- 英雄皮肤 / 怪物调色（original 设计）----
  skins: {
    hero: { body: '#3a2d6b', glow: '#7b5cff' },
    monsters: [
      { key: 'blob', color: '#9b5cff' },
      { key: 'slime', color: '#46c98a' },
      { key: 'ember', color: '#ff8a3d' },
    ],
    flower: { color: '#ff5c9d', stem: '#3fae6b' },
  },
  // ---- 敌种定义（行为 + 外观）----
  enemies: {
    blob:     { label: { en: 'Blob',     zh: '墨团' },   color: '#9b5cff', r: 22, hp: 1, speed: 1.00, kind: 'basic' },
    slime:    { label: { en: 'Slime',    zh: '史莱姆' }, color: '#46c98a', r: 22, hp: 1, speed: 0.95, kind: 'basic' },
    ember:    { label: { en: 'Ember',    zh: '火星' },   color: '#ff8a3d', r: 22, hp: 1, speed: 1.06, kind: 'basic' },
    shooter:  { label: { en: 'Spitter',  zh: '喷射怪' }, color: '#4aa3ff', r: 24, hp: 1, speed: 0.78, kind: 'shooter', range: 270, fireCd: 2.2 },
    charger:  { label: { en: 'Charger',  zh: '冲锋怪' }, color: '#ff5c6e', r: 24, hp: 1, speed: 0.68, kind: 'charger', dashCd: 2.6, dashSpd: 7.0 },
    tank:     { label: { en: 'Tank',     zh: '铁壳怪' }, color: '#8b94a8', r: 34, hp: 3, speed: 0.55, kind: 'tank' },
    splitter: { label: { en: 'Splitter', zh: '分裂怪' }, color: '#36d6c3', r: 24, hp: 1, speed: 0.90, kind: 'splitter' },
    runner:   { label: { en: 'Runner',   zh: '疾走怪' }, color: '#ffd24a', r: 16, hp: 1, speed: 1.95, kind: 'runner' },
  },
  // ---- 掉落物定义 ----
  pickups: {
    heart:   { color: '#ff5c8a', label: { en: 'Heart',  zh: '生命' }, weight: 1.0 },
    ink:     { color: '#26ffe6', label: { en: 'Ink',    zh: '墨水' }, weight: 1.6 },
    fever:   { color: '#ffd24a', label: { en: 'Fever',  zh: '狂热' }, weight: 1.0 },
    magnet:  { color: '#a06bff', label: { en: 'Magnet', zh: '磁铁' }, weight: 0.8 },
    freeze:  { color: '#7fd4ff', label: { en: 'Freeze', zh: '冰冻' }, weight: 0.9 },
    rainbow: { color: '#ff7ad1', label: { en: 'Rainbow',zh: '彩虹' }, weight: 0.6 },
  },
  // ---- 连击分层（称号 + 配色）----
  comboTiers: [
    { min: 0,  name: { en: '',           zh: '' },            color: '#26ffe6' },
    { min: 5,  name: { en: 'NICE',       zh: '不错' },        color: '#7fd4ff' },
    { min: 10, name: { en: 'COOL',       zh: '很酷' },        color: '#46c98a' },
    { min: 20, name: { en: 'AWESOME',    zh: '超棒' },        color: '#ffd24a' },
    { min: 35, name: { en: 'UNSTOPPABLE',zh: '势不可挡' },    color: '#ff5c8a' },
    { min: 60, name: { en: 'LEGENDARY',  zh: '传说' },        color: '#a06bff' },
  ],
  // ---- 笔迹配色（pen 皮肤）----
  pens: {
    pencil: '#2b2b3a', fire: '#ff5a3c', neon: '#26ffe6',
    frost: '#7fd4ff', candy: '#ff7ad1', toxic: '#b6ff3c', galaxy: '#a06bff', gold: '#ffd24a',
  },
};

export default GAME_CONFIG;
