// i18n.js — 语言初始化与取值。默认 en，可通过 ?lang=zh 覆盖。游戏内无切换按钮。
import { LOCALES } from '../../config/locales.js';

function resolveLang() {
  try {
    const params = new URLSearchParams(location.search);
    const q = params.get('lang');
    if (q === 'zh' || q === 'en') return q;
  } catch (e) {}
  return 'en';
}

export const I18N = {
  lang: resolveLang(),
  dict: LOCALES['en'],
  init() {
    this.lang = resolveLang();
    this.dict = LOCALES[this.lang] || LOCALES['en'];
    document.documentElement.lang = this.lang;
    return this.lang;
  },
  // 点路径取值，支持 {var} 模板替换
  t(key, vars) {
    const parts = key.split('.');
    let node = this.dict;
    for (const p of parts) {
      if (node && typeof node === 'object' && p in node) node = node[p];
      else { node = key; break; }
    }
    let s = (typeof node === 'string') ? node : key;
    if (vars) {
      for (const k in vars) s = s.replace(new RegExp('\\{' + k + '\\}', 'g'), vars[k]);
    }
    return s;
  },
  // 直接取某语言（用于卡片等固定文案）
  pick(obj) { return (obj && obj[this.lang]) ? obj[this.lang] : (obj ? obj.en : ''); },
};

export default I18N;
