// storage.js — 本地存档（金币、升级、最高分、设置）。使用 localStorage 命名空间。
const NS = 'inkstorm:v1';

function read() {
  try { return JSON.parse(localStorage.getItem(NS)) || {}; }
  catch (e) { return {}; }
}
function write(obj) {
  try { localStorage.setItem(NS, JSON.stringify(obj)); } catch (e) {}
}

export const Storage = {
  get(key, fallback) {
    const d = read();
    return key in d ? d[key] : fallback;
  },
  set(key, val) {
    const d = read();
    d[key] = val;
    write(d);
  },
  // 进度相关便捷方法
  getBest() { return this.get('best', 0); },
  setBest(v) { if (v > this.getBest()) this.set('best', v); },
  getCoins() { return this.get('coins', 0); },
  addCoins(v) { this.set('coins', this.getCoins() + v); },
  getUpgrades() { return this.get('upgrades', {}); },
  setUpgrades(u) { this.set('upgrades', u); },
  getSetting(k, fb) { return this.get('setting_' + k, fb); },
  setSetting(k, v) { this.set('setting_' + k, v); },
};

export default Storage;
