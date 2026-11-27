// ads.js — 广告封装。直接转发到公共 SDK 的 showAd，未配置时静默跳过。
import { ADS_CONFIG } from '../../config/ads.config.js';
import { GameSDK } from '../sdk/gamesdk.js';

export const Ads = {
  init() { GameSDK.ads.configure(ADS_CONFIG); },
  banner() { if (ADS_CONFIG.enabled) GameSDK.ads.show('banner'); },
  interstitial() { if (ADS_CONFIG.enabled) GameSDK.ads.show('interstitial'); },
  rewarded() {
    if (!ADS_CONFIG.enabled) return Promise.resolve(false);
    return GameSDK.ads.showRewarded('rewarded');
  },
};

export default Ads;
