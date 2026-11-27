// ads.config.js — 广告位与渠道配置（预留，待申请账号后填 ID 即可）
// provider: 'adsense' | 'admob' | 'custom'。enabled=false 时全部静默跳过（不报错）。
export const ADS_CONFIG = {
  enabled: false,               // 申请到广告账号后改为 true
  provider: 'adsense',          // 当前渠道
  // 真实广告单元 ID（占位，替换为你自己的）
  units: {
    banner:     { id: 'ca-pub-xxxxxx/yyyyyy',     style: 'banner' },
    interstitial:{ id: 'ca-pub-xxxxxx/zzzzzz',    style: 'interstitial' },
    rewarded:   { id: 'ca-pub-xxxxxx/wwwwww',     style: 'rewarded' },
  },
  // 触发时机（与游戏事件挂钩）
  triggers: {
    showBannerOnMenu: true,     // 主菜单常驻横幅
    interstitialEveryLevels: 3, // 每 3 关后插屏
    rewardedOnRevive: true,     // 死亡后看广告复活
  },
  // 测试模式：true 时调用 SDK 测试广告，不计入真实曝光
  testMode: true,
  // 自定义广告回调（无 SDK 时用于占位打点）
  onImpression: (slot) => console.log('[ads] impression', slot),
};

export default ADS_CONFIG;
