// assets.js — 预加载图片资源（AI 生成的原创美术）。缺失时由 canvas 程序化绘制兜底，保证可运行。
const MANIFEST = {
  hero:     'assets/images/hero.png',
  boss_golem: 'assets/images/boss_golem.png',
  boss_dragon:'assets/images/boss_dragon.png',
  boss_spider:'assets/images/boss_spider.png',
  boss_final:'assets/images/boss_final.png',
  bg_notebook: 'assets/images/bg_notebook.png',
};

export const Assets = {
  images: {},
  manifest: MANIFEST,
  async load() {
    const entries = Object.entries(MANIFEST);
    await Promise.all(entries.map(([k, url]) =>
      new Promise(res => {
        const img = new Image();
        img.onload = () => { this.images[k] = img; res(); };
        img.onerror = () => { this.images[k] = null; res(); }; // 缺失则兜底
        img.src = url;
      })
    ));
  },
  get(key) { return this.images[key] || null; },
  has(key) { return !!this.images[key]; },
};

export default Assets;
