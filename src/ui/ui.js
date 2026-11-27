// ui.js — DOM 界面：HUD / 菜单 / BOSS 血条 / 能量卡 / 暂停 / 结算 / 分享
import { I18N } from '../core/i18n.js';
import { GameSDK } from '../sdk/gamesdk.js';
import { ADS_CONFIG } from '../../config/ads.config.js';
import { Audio } from '../core/audio.js';

function el(tag, cls, html) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html != null) e.innerHTML = html;
  return e;
}

const CARD_ICONS = {
  bigInk: '🫙', fastInk: '⚡', sharp: '✒️', wideLasso: '⭕', thorn: '🛡️',
  storm: '🌪️', bomb: '💣', heart: '❤️', fever: '🔥', combo: '🔗', slow: '⏳', magnet: '🧲',
};

function gestureSVG(type) {
  const c = '#7b5cff', w = '#26ffe6';
  const common = 'width="40" height="40" viewBox="0 0 40 40" fill="none" stroke-linecap="round" stroke-linejoin="round"';
  if (type === 'slash') return `<svg ${common} stroke="${c}" stroke-width="3"><path d="M8 30 L32 10"/></svg>`;
  if (type === 'circle') return `<svg ${common} stroke="${w}" stroke-width="3"><circle cx="20" cy="20" r="11"/></svg>`;
  if (type === 'zigzag') return `<svg ${common} stroke="${c}" stroke-width="3"><path d="M6 28 L14 12 L22 28 L30 12 L34 22"/></svg>`;
  if (type === 'spiral') return `<svg ${common} stroke="${w}" stroke-width="3"><path d="M20 20 m0 0 a3 3 0 1 1 6 0 a7 7 0 1 1 -14 0 a11 11 0 1 1 22 0"/></svg>`;
  if (type === 'triangle') return `<svg ${common} stroke="${c}" stroke-width="3"><path d="M20 8 L32 30 L8 30 Z"/></svg>`;
  return `<svg ${common} stroke="${w}" stroke-width="3"><circle cx="20" cy="20" r="4" fill="${w}"/></svg>`;
}

export class UI {
  constructor(root) {
    this.root = root;
    this.engine = null;
    this._lastCombo = 0;
    this._buildHud();
    this._buildOverlays();
  }
  setEngine(engine) { this.engine = engine; }

  _buildHud() {
    const hud = el('div', 'hud');
    const left = el('div', 'hud-left');
    this.hearts = el('div', 'hearts');
    this.inkWrap = el('div', 'bar-wrap'); this.inkWrap.innerHTML = '<span class="bar-label">INK</span>';
    this.inkFill = el('div', 'bar-fill ink'); this.inkWrap.appendChild(this.inkFill);
    this.feverWrap = el('div', 'bar-wrap'); this.feverWrap.innerHTML = '<span class="bar-label">FEVER</span>';
    this.feverFill = el('div', 'bar-fill fever'); this.feverWrap.appendChild(this.feverFill);
    left.append(this.hearts, this.inkWrap, this.feverWrap);

    const right = el('div', 'hud-right');
    this.scoreEl = el('div', 'stat score'); this.bestEl = el('div', 'stat best');
    this.comboEl = el('div', 'stat combo'); this.levelEl = el('div', 'stat level');
    this.coinsEl = el('div', 'stat coins');
    right.append(this.scoreEl, this.bestEl, this.comboEl, this.levelEl, this.coinsEl);

    // 增益状态 chips
    this.buffs = el('div', 'buffs');
    this.buffEls = {};
    for (const k of ['freeze', 'magnet', 'rainbow']) { const b = el('div', 'buff ' + k); this.buffs.appendChild(b); this.buffEls[k] = b; }

    this.timeWrap = el('div', 'time-wrap'); this.timeFill = el('div', 'time-fill'); this.timeWrap.appendChild(this.timeFill);

    this.bossBar = el('div', 'boss-bar hidden');
    this.bossFill = el('div', 'boss-fill'); this.bossName = el('div', 'boss-name');
    this.bossBar.append(this.bossName, this.bossFill);

    // 右上角按钮（声音 / 暂停）—— 独立可点击
    this.topBtns = el('div', 'top-btns');
    this.soundBtn = el('button', 'icon-btn', Audio.muted ? '🔇' : '🔊');
    this.soundBtn.onclick = () => { Audio.unlock(); Audio.toggleMute(); this.soundBtn.textContent = Audio.muted ? '🔇' : '🔊'; };
    this.pauseBtn = el('button', 'icon-btn', '⏸');
    this.pauseBtn.onclick = () => { if (this.engine) this.engine.togglePause(); };
    this.topBtns.append(this.soundBtn, this.pauseBtn);

    hud.append(left, right, this.buffs, this.timeWrap, this.bossBar, this.topBtns);
    this.root.appendChild(hud);
    this.hud = hud;
  }

  _buildOverlays() {
    this.overlay = el('div', 'overlay hidden');
    this.root.appendChild(this.overlay);
    this.toastEl = el('div', 'sdk-toast'); document.body.appendChild(this.toastEl);
  }

  setHUD(d) {
    let h = '';
    for (let i = 0; i < d.maxHearts; i++) h += `<span class="hk ${i < d.hearts ? 'on' : 'off'}">♥</span>`;
    this.hearts.innerHTML = h;
    this.inkFill.style.width = (100 * d.ink / d.inkMax) + '%';
    this.feverFill.style.width = (100 * d.fever / d.feverMax) + '%';
    this.feverWrap.classList.toggle('active', d.feverActive);
    this.scoreEl.textContent = I18N.t('score') + ' ' + d.score;
    this.bestEl.textContent = I18N.t('best') + ' ' + d.best;
    this.comboEl.textContent = I18N.t('combo') + ' x' + d.combo;
    if (d.combo > this._lastCombo && d.combo > 0) { this.comboEl.classList.remove('pulse'); void this.comboEl.offsetWidth; this.comboEl.classList.add('pulse'); }
    this._lastCombo = d.combo;
    this.levelEl.textContent = I18N.t('level') + ' ' + d.level + '/' + d.total;
    this.coinsEl.textContent = I18N.t('coins') + ' ' + d.coins;
    this.timeFill.style.width = Math.max(0, Math.min(100, 100 * d.time / 60)) + '%';
    const map = { freeze: ['❄', d.freeze], magnet: ['🧲', d.magnet], rainbow: ['🌈', d.rainbow] };
    for (const k in map) { const [icon, time] = map[k]; if (time > 0) { this.buffEls[k].style.display = 'flex'; this.buffEls[k].innerHTML = icon + ' ' + Math.ceil(time) + 's'; } else this.buffEls[k].style.display = 'none'; }
  }

  showBossBar(ratio, kind) {
    this.bossBar.classList.remove('hidden');
    this.bossFill.style.width = (100 * ratio) + '%';
    const names = { golem: 'Paint Golem', dragon: 'Ink Dragon', spider: 'Spider Queen', final: 'The Scribble King' };
    this.bossName.textContent = names[kind] || 'BOSS';
  }
  hideBossBar() { this.bossBar.classList.add('hidden'); }

  bossIncoming() {
    this.toast(I18N.t('bossIncoming'));
    this.bossBar.classList.remove('hidden');
    this.bossFill.style.width = '100%';
    this.bossName.textContent = '???';
  }

  toast(text) {
    this.toastEl.textContent = text;
    this.toastEl.classList.add('show');
    clearTimeout(this._tt);
    this._tt = setTimeout(() => this.toastEl.classList.remove('show'), 1400);
  }

  showMenu() {
    Audio.unlock();
    Audio.playBgm('bgm_menu');
    this.overlay.className = 'overlay';
    this.overlay.innerHTML = '';
    const card = el('div', 'panel menu');
    card.append(el('h1', 'title', I18N.t('gameTitle')), el('p', 'subtitle', I18N.t('tagline')));
    const legend = el('div', 'gesture-legend');
    const defs = [['slash', I18N.lang === 'zh' ? '斩击' : 'Slash'], ['circle', I18N.lang === 'zh' ? '套索' : 'Lasso'], ['zigzag', 'Zap'], ['spiral', 'Tornado'], ['triangle', 'Shield'], ['tap', 'Bomb']];
    for (const [t, label] of defs) { const g = el('div', 'gesture'); g.innerHTML = gestureSVG(t) + `<span>${label}</span>`; legend.appendChild(g); }
    card.appendChild(legend);
    const play = el('button', 'btn primary', I18N.t('play'));
    play.onclick = () => { Audio.unlock(); this.hideOverlay(); this.engine.startGame(); };
    const how = el('button', 'btn', I18N.t('howto'));
    how.onclick = () => this.showHowTo();
    const share = el('button', 'btn', I18N.t('share'));
    share.onclick = () => this.showShare(this.engine.score || 0);
    card.append(play, how, share);
    this.overlay.appendChild(card);
  }

  showHowTo() {
    this.overlay.className = 'overlay';
    this.overlay.innerHTML = '';
    const card = el('div', 'panel howto');
    card.append(el('h2', '', I18N.t('howto')));
    const ul = el('ul', 'howto-list');
    const lines = I18N.dict.howtoLines || [];
    for (const line of lines) ul.appendChild(el('li', '', line));
    card.appendChild(ul);
    const back = el('button', 'btn', I18N.t('close'));
    back.onclick = () => this.showMenu();
    card.appendChild(back);
    this.overlay.appendChild(card);
  }

  showCards(picks, cb) {
    this.overlay.className = 'overlay';
    this.overlay.innerHTML = '';
    const card = el('div', 'panel cards');
    card.append(el('h2', '', I18N.t('pickCard')));
    const row = el('div', 'card-row');
    for (const key of picks) {
      const c = el('div', 'power-card');
      const name = I18N.t('cards.' + key + '.name');
      const desc = I18N.t('cards.' + key + '.desc');
      c.append(el('div', 'pc-icon', CARD_ICONS[key] || '✨'), el('div', 'pc-name', name), el('div', 'pc-desc', desc));
      c.onclick = () => { cb(key); };
      row.appendChild(c);
    }
    card.appendChild(row);
    this.overlay.appendChild(card);
  }
  hideCards() { this.hideOverlay(); }

  showPause() {
    this.overlay.className = 'overlay';
    this.overlay.innerHTML = '';
    const card = el('div', 'panel');
    card.append(el('h2', '', I18N.t('pause')));
    const resume = el('button', 'btn primary', I18N.t('resume'));
    resume.onclick = () => { this.hideOverlay(); this.engine.resume(); };
    const restart = el('button', 'btn', I18N.t('restart'));
    restart.onclick = () => { this.hideOverlay(); this.engine.startGame(); };
    const quit = el('button', 'btn', I18N.t('quit'));
    quit.onclick = () => { this.hideOverlay(); this.showMenu(); };
    card.append(resume, restart, quit);
    this.overlay.appendChild(card);
  }
  hidePause() { this.hideOverlay(); }

  showGameOver(score, best) {
    this.overlay.className = 'overlay';
    this.overlay.innerHTML = '';
    const card = el('div', 'panel');
    card.append(el('h2', 'lose', I18N.t('gameOver')));
    card.append(el('p', 'big-score', I18N.t('score') + ' ' + score + '  ·  ' + I18N.t('best') + ' ' + best));
    const retry = el('button', 'btn primary', I18N.t('restart'));
    retry.onclick = () => { this.hideOverlay(); this.engine.startGame(); };
    const share = el('button', 'btn', I18N.t('share'));
    share.onclick = () => this.showShare(score);
    const menu = el('button', 'btn', I18N.t('quit'));
    menu.onclick = () => { this.hideOverlay(); this.showMenu(); };
    card.append(retry, share, menu);
    if (ADS_CONFIG.enabled) {
      const revive = el('button', 'btn', '▶ ' + (I18N.lang === 'zh' ? '看广告复活' : 'Watch Ad & Revive'));
      revive.onclick = () => { GameSDK.ads.showRewarded('rewarded').then(ok => { if (ok) { this.hideOverlay(); this.engine.revive(); } }); };
      card.insertBefore(revive, retry);
    }
    this.overlay.appendChild(card);
  }
  hideGameOver() { this.hideOverlay(); }

  showWin(score, best) {
    this.overlay.className = 'overlay';
    this.overlay.innerHTML = '';
    const card = el('div', 'panel');
    card.append(el('h2', 'win', '🏆 ' + I18N.t('gameTitle')));
    card.append(el('p', 'big-score', I18N.t('score') + ' ' + score + '  ·  ' + I18N.t('best') + ' ' + best));
    const again = el('button', 'btn primary', I18N.t('restart'));
    again.onclick = () => { this.hideOverlay(); this.engine.startGame(); };
    const share = el('button', 'btn', I18N.t('share'));
    share.onclick = () => this.showShare(score);
    card.append(again, share);
    this.overlay.appendChild(card);
  }

  showShare(score) {
    const data = GameSDK.share({ score });
    const mask = el('div', 'sdk-modal-mask');
    const modal = el('div', 'sdk-modal');
    modal.append(el('h3', '', I18N.t('share')));
    const input = el('input'); input.placeholder = I18N.t('yourName'); input.maxLength = 24;
    modal.appendChild(input);
    const row = el('div', 'sdk-socials');
    const labels = { facebook: 'Facebook', x: 'X', reddit: 'Reddit', whatsapp: 'WhatsApp', telegram: 'Telegram' };
    for (const net of data.networks) {
      const b = el('button', net === 'facebook' ? 'fb' : net === 'x' ? 'x' : net === 'reddit' ? 'rd' : net === 'whatsapp' ? 'wa' : 'tg', labels[net] || net);
      b.onclick = () => { const name = input.value.trim(); const d = GameSDK.share({ score, name }); d.open(net); GameSDK.track('share', { network: net, score }); };
      row.appendChild(b);
    }
    const cp = el('button', 'cp', I18N.t('copyLink'));
    cp.onclick = () => { GameSDK.copy(data.url + (input.value.trim() ? '&name=' + encodeURIComponent(input.value.trim()) : '')); this.toast(I18N.t('copyLink')); };
    row.appendChild(cp);
    modal.appendChild(row);
    const close = el('button', 'sdk-close', I18N.t('close'));
    close.onclick = () => mask.remove();
    modal.appendChild(close);
    mask.appendChild(modal);
    mask.onclick = (e) => { if (e.target === mask) mask.remove(); };
    document.body.appendChild(mask);
  }

  hideOverlay() { this.overlay.className = 'overlay hidden'; this.overlay.innerHTML = ''; }
}

export default UI;
