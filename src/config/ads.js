/**
 * 微信小游戏 IAA 纯广告变现配置
 * 上线前请在微信公众平台「流量主」开通广告位后，将真实 adunit-xxxx 填入下方。
 * ID 留空时，开发调试阶段会自动走模拟广告流程，不影响流程验收。
 */
export const AD_CONFIG = {
  enabled: true,
  platformMode: 'auto',
  adsgramBlockId: '',
  commercialBreakEveryStages: 2,
  mockInDev: true,
  bannerUnitId: '',
  rewardedVideoUnitId: '',
  slots: {
    revive: 'revive',
    doubleCoins: 'doubleCoins',
    banner: 'banner',
  },
};

export function getRuntimeAdConfig(env = globalThis) {
  return { ...AD_CONFIG, ...env.__GAME_CONFIG__ };
}
