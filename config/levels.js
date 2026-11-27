// levels.js — 16 个关卡布局
// 每关：world 主题、怪物类型组合(数量权重)、刷怪间隔、是否 Boss、墨水/血量、持续时间(秒)。
// 难度随关卡递增；新敌种逐步登场（喷射/冲锋/坦克/分裂/疾走），每 4 关一个 Boss，第 16 关为终局 Boss。
// 顺序：blob, slime, ember, shooter, charger, tank, splitter, runner
const T = (a, b, c, d = 0, e = 0, f = 0, g = 0, h = 0) =>
  ({ blob: a, slime: b, ember: c, shooter: d, charger: e, tank: f, splitter: g, runner: h });

export const LEVELS = [
  { id: 1,  world: 'notebook', mix: T(2,0,0), spawn: 1.6, duration: 35, ink: 100, hearts: 5, boss: null },
  { id: 2,  world: 'notebook', mix: T(1,1,0), spawn: 1.4, duration: 38, ink: 100, hearts: 5, boss: null },
  { id: 3,  world: 'notebook', mix: T(1,1,1), spawn: 1.2, duration: 40, ink: 110, hearts: 5, boss: null },
  { id: 4,  world: 'notebook', mix: T(2,1,1,0,1), spawn: 1.0, duration: 45, ink: 110, hearts: 5, boss: 'golem' },
  { id: 5,  world: 'city',     mix: T(1,1,1,1), spawn: 1.1, duration: 42, ink: 110, hearts: 5, boss: null },
  { id: 6,  world: 'city',     mix: T(1,2,1,1), spawn: 0.95,duration: 44, ink: 120, hearts: 5, boss: null },
  { id: 7,  world: 'city',     mix: T(2,2,1,1,1), spawn: 0.85,duration: 46, ink: 120, hearts: 5, boss: null },
  { id: 8,  world: 'city',     mix: T(2,2,2,1,1), spawn: 0.8, duration: 50, ink: 120, hearts: 5, boss: 'dragon' },
  { id: 9,  world: 'forest',   mix: T(1,2,2,1,1), spawn: 0.9, duration: 46, ink: 120, hearts: 5, boss: null },
  { id: 10, world: 'forest',   mix: T(2,2,2,1,1,1), spawn: 0.8, duration: 48, ink: 130, hearts: 5, boss: null },
  { id: 11, world: 'forest',   mix: T(2,3,2,1,1,1,1), spawn: 0.72,duration: 50, ink: 130, hearts: 5, boss: null },
  { id: 12, world: 'forest',   mix: T(3,2,2,1,1,1,1), spawn: 0.68,duration: 54, ink: 130, hearts: 5, boss: 'spider' },
  { id: 13, world: 'space',    mix: T(2,2,3,1,1,1,1,1), spawn: 0.78,duration: 50, ink: 130, hearts: 5, boss: null },
  { id: 14, world: 'space',    mix: T(3,3,3,2,1,1,1,1), spawn: 0.68,duration: 52, ink: 140, hearts: 5, boss: null },
  { id: 15, world: 'space',    mix: T(3,3,4,2,2,1,1,2), spawn: 0.6, duration: 54, ink: 140, hearts: 5, boss: null },
  { id: 16, world: 'space',    mix: T(4,4,4,2,2,2,2,2), spawn: 0.55,duration: 72, ink: 150, hearts: 6, boss: 'final' },
];

export default LEVELS;
