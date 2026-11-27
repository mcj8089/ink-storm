// main.js — 启动流程：域名锁 → i18n → 资源 → 音频 → SDK → UI → 主循环
import { I18N } from './core/i18n.js';
import { DomainLock } from './core/domainlock.js';
import { Assets } from './core/assets.js';
import { Audio } from './core/audio.js';
import { GameSDK } from './sdk/gamesdk.js';
import { Ads } from './core/ads.js';
import { UI } from './ui/ui.js';
import { Engine } from './game/engine.js';

async function boot() {
  I18N.init();
  window.I18N = I18N;

  const lock = DomainLock.check();
  if (!lock.allowed) return; // 非授权域名：已显示遮罩，3 秒后跳转

  const canvas = document.getElementById('game');
  const uiRoot = document.getElementById('ui');
  const ui = new UI(uiRoot);
  const engine = new Engine(canvas, ui);
  ui.setEngine(engine);

  GameSDK.init();
  Ads.init();

  // 资源 / 音频（缺失则兜底，不阻塞）
  await Assets.load();
  Audio.init();
  await Audio.loadAll();

  engine.start();
  ui.showMenu();

  // 首次交互恢复音频上下文（浏览器自动播放策略）
  const wake = () => { Audio.unlock(); window.removeEventListener('pointerdown', wake); };
  window.addEventListener('pointerdown', wake);
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
