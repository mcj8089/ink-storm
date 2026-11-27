// audio.js — 音频管理。优先解码 WAV(assets/audio/)；若加载/解码失败则用 WebAudio 程序化合成兜底，
// 保证「一定有声音，绝不静默」。含浏览器自动播放解锁、菜单 BGM、静音开关。
const SFX = [
  'slash', 'lasso', 'zap', 'tornado', 'shield', 'bomb',
  'hit', 'hurt', 'levelup', 'card', 'fever', 'boss',
  'click', 'coin', 'gameover', 'powerup', 'dash',
];
const BGM = ['bgm_menu', 'bgm_play', 'bgm_boss', 'bgm_win'];

export const Audio = {
  ctx: null,
  master: null,
  buffers: {},
  bgmNodes: null,
  muted: false,
  ready: false,
  unlocked: false,

  init() {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.85;
      this.master.connect(this.ctx.destination);
      this.ready = true;
    } catch (e) { this.ready = false; }
  },
  // 必须在用户手势中调用（点击/触摸）
  unlock() {
    if (!this.ready) return;
    if (this.ctx.state === 'suspended') { try { this.ctx.resume(); } catch (e) {} }
    this.unlocked = true;
  },
  setMuted(m) { this.muted = m; if (this.master) this.master.gain.value = m ? 0 : 0.85; },
  toggleMute() { this.setMuted(!this.muted); return this.muted; },

  async loadAll(base = 'assets/audio/') {
    if (!this.ready) return;
    const tasks = [];
    for (const n of [...SFX, ...BGM]) tasks.push(this._loadOne(base + n + '.wav', n));
    await Promise.allSettled(tasks);
  },
  _loadOne(url, name) {
    return fetch(url).then(r => { if (!r.ok) throw new Error('404'); return r.arrayBuffer(); })
      .then(buf => this.ctx.decodeAudioData(buf))
      .then(dec => { this.buffers[name] = dec; })
      .catch(() => { /* 缺失则用合成兜底 */ });
  },
  _playBuf(buf, vol) {
    try {
      const src = this.ctx.createBufferSource(); src.buffer = buf;
      const g = this.ctx.createGain(); g.gain.value = vol;
      src.connect(g); g.connect(this.master); src.start(0);
    } catch (e) {}
  },
  play(name, vol = 1) {
    if (!this.ready || this.muted) return;
    const buf = this.buffers[name];
    if (buf) this._playBuf(buf, vol);
    else this._synth(name, vol); // 兜底：程序化合成，永不静默
  },
  playBgm(name, loop = true) {
    if (!this.ready) return;
    this.stopBgm();
    const buf = this.buffers[name];
    if (!buf) return;
    try {
      const src = this.ctx.createBufferSource(); src.buffer = buf; src.loop = loop;
      const g = this.ctx.createGain(); g.gain.value = 0.38;
      src.connect(g); g.connect(this.master); src.start(0);
      this.bgmNodes = { src, g };
    } catch (e) {}
  },
  stopBgm() {
    if (this.bgmNodes) { try { this.bgmNodes.src.stop(); } catch (e) {} this.bgmNodes = null; }
  },

  // ---------- 程序化兜底合成（无文件或解码失败时使用）----------
  _synth(name, vol = 1) {
    if (!this.ready) return;
    const c = this.ctx, t = c.currentTime;
    const beep = (freq, dur, type = 'sine', v = 0.5, slideTo = null) => {
      const o = c.createOscillator(), g = c.createGain();
      o.type = type; o.frequency.setValueAtTime(freq, t);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(v, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(this.master); o.start(t); o.stop(t + dur + 0.02);
    };
    const noise = (dur, v = 0.4) => {
      const n = Math.floor(c.sampleRate * dur);
      const buf = c.createBuffer(1, n, c.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
      const s = c.createBufferSource(); s.buffer = buf;
      const g = c.createGain(); g.gain.value = v;
      const f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 800;
      s.connect(f); f.connect(g); g.connect(this.master); s.start(t);
    };
    const presets = {
      slash:    () => { beep(820, 0.16, 'sawtooth', 0.4, 320); noise(0.12, 0.18); },
      lasso:    () => { beep(420, 0.28, 'sine', 0.4, 1500); },
      zap:      () => { beep(140, 0.12, 'square', 0.5, 60); noise(0.1, 0.3); },
      tornado:  () => { beep(220, 0.5, 'triangle', 0.35, 520); noise(0.5, 0.12); },
      shield:   () => { beep(880, 0.35, 'sine', 0.4); beep(1320, 0.35, 'sine', 0.25); },
      bomb:     () => { beep(70, 0.5, 'sine', 0.7, 30); noise(0.4, 0.35); },
      hit:      () => { beep(520, 0.07, 'square', 0.45, 300); },
      hurt:     () => { beep(420, 0.22, 'sawtooth', 0.5, 180); },
      levelup:  () => { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => beep(f, 0.12, 'triangle', 0.4), i * 70)); },
      card:     () => { beep(660, 0.18, 'triangle', 0.4); beep(990, 0.18, 'sine', 0.25); },
      fever:    () => { [659, 784, 988, 1319].forEach((f, i) => setTimeout(() => beep(f, 0.4, 'sine', 0.35), i * 60)); },
      boss:     () => { beep(55, 1.1, 'sawtooth', 0.7, 40); beep(82, 1.1, 'square', 0.4); },
      click:    () => { beep(1200, 0.03, 'square', 0.35); },
      coin:     () => { beep(988, 0.07, 'square', 0.4); setTimeout(() => beep(1319, 0.1, 'square', 0.4), 50); },
      gameover: () => { [440, 370, 311, 233].forEach((f, i) => setTimeout(() => beep(f, 0.32, 'triangle', 0.5), i * 180)); },
      powerup:  () => { beep(660, 0.1, 'sine', 0.4, 1320); setTimeout(() => beep(1320, 0.18, 'sine', 0.35), 80); },
      dash:     () => { beep(300, 0.14, 'sawtooth', 0.4, 900); },
    };
    (presets[name] || presets.click)();
  },
};

export default Audio;
