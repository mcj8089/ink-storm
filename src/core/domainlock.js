// domainlock.js — 域名锁。非授权域名加载后等待 graceMs 跳转 redirectTo。
import { DOMAINS_CONFIG } from '../../config/domains.config.js';
import { I18N } from './i18n.js';

function hostAllowed(host) {
  const cfg = DOMAINS_CONFIG;
  if (!cfg.enabled) return true;
  const h = (host || '').toLowerCase().split(':')[0];
  for (const a of cfg.allowed) {
    if (a === h) return true;
    if (cfg.allowWildcard && a.startsWith('*.')) {
      const suffix = a.slice(1); // .pipygames.com
      if (h.endsWith(suffix) || h === suffix.slice(1)) return true;
    }
  }
  return false;
}

export const DomainLock = {
  check() {
    if (!DOMAINS_CONFIG.enabled) return { allowed: true };
    const ok = hostAllowed(location.hostname);
    if (ok) return { allowed: true };
    this.block();
    return { allowed: false };
  },
  block() {
    const notice = document.createElement('div');
    notice.id = 'domain-notice';
    notice.style.cssText =
      'position:fixed;inset:0;z-index:99999;display:flex;flex-direction:column;' +
      'align-items:center;justify-content:center;background:#0e0b1f;color:#fff;' +
      'font-family:system-ui,Arial;gap:14px;text-align:center;padding:24px;';
    const h = document.createElement('div');
    h.style.cssText = 'font-size:22px;font-weight:700;';
    h.textContent = I18N.t('blockedTitle');
    const p = document.createElement('div');
    p.style.cssText = 'font-size:15px;opacity:.8;';
    p.textContent = I18N.t('blockedText');
    const spin = document.createElement('div');
    spin.style.cssText =
      'width:34px;height:34px;border:4px solid #444;border-top-color:#7b5cff;border-radius:50%;' +
      'animation:ds-spin 1s linear infinite;';
    const st = document.createElement('style');
    st.textContent = '@keyframes ds-spin{to{transform:rotate(360deg)}}';
    notice.append(h, p, spin, st);
    document.body.appendChild(notice);
    setTimeout(() => { location.href = DOMAINS_CONFIG.redirectTo; }, DOMAINS_CONFIG.graceMs);
  },
};

export default DomainLock;
