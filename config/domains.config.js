// domains.config.js — 域名锁
// 仅允许列表中的域名运行；其他域名加载后等待 3 秒跳转 redirectTo。
export const DOMAINS_CONFIG = {
  enabled: true,
  // 允许运行的 host（不含端口与协议）。localhost / 127.0.0.1 用于本地开发。
  allowed: [
    'localhost',
    '127.0.0.1',
    'pipygames.com',
    'www.pipygames.com',
  ],
  // 也可按子域通配：如 '*.pipygames.com'
  allowWildcard: true,
  redirectTo: 'https://pipygames.com',
  graceMs: 3000,          // 等待 3 秒后跳转
  showNotice: true,       // 跳转前显示提示遮罩
};

export default DOMAINS_CONFIG;
