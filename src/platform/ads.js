import { webSdk } from './webSdk.js';
import { getRuntimeAdConfig } from '../config/ads.js';
import { platform } from './platform.js';

export class AdManager {
  constructor({ portalSdk = webSdk, onAdStart = null, onAdEnd = null } = {}) {
    this.portalSdk = portalSdk;
    this.onAdStart = onAdStart;
    this.onAdEnd = onAdEnd;
    this.breakCounter = 0;
    this.rewardedVideoAd = null;
    this.bannerAd = null;
    this.pendingRewardResolve = null;
  }

  #ensureRewardedAd(cfg) {
    if (
      !platform.isWeChat ||
      !cfg.enabled ||
      !cfg.rewardedVideoUnitId ||
      typeof wx.createRewardedVideoAd !== 'function'
    ) {
      return null;
    }
    if (!this.rewardedVideoAd) {
      this.rewardedVideoAd = wx.createRewardedVideoAd({
        adUnitId: cfg.rewardedVideoUnitId,
      });
      this.rewardedVideoAd.onError((err) => {
        console.warn('[ads] 激励视频加载失败:', err);
        if (this.pendingRewardResolve) {
          this.pendingRewardResolve({ completed: false, mocked: false, error: err });
          this.pendingRewardResolve = null;
        }
      });
      this.rewardedVideoAd.onClose((res) => {
        const completed = Boolean(res && res.isEnded) || res === undefined;
        if (this.pendingRewardResolve) {
          this.pendingRewardResolve({ completed, mocked: false });
          this.pendingRewardResolve = null;
        }
      });
    }
    return this.rewardedVideoAd;
  }

  async showRewardedVideo(slot, onNeedMockOverlay) {
    const cfg = getRuntimeAdConfig();
    const unavailable = { completed: false, mocked: false };
    if (!cfg.enabled || this.pendingRewardResolve) return unavailable;
    try {
      const ad = this.#ensureRewardedAd(cfg);
      if (ad) {
        this.onAdStart?.();
        try {
          return await new Promise(resolve => {
            this.pendingRewardResolve = resolve;
            const show = async () => {
              try {
                await ad.show();
              } catch {
                if (this.pendingRewardResolve !== resolve) return;
                await ad.load();
                if (this.pendingRewardResolve === resolve) await ad.show();
              }
            };
            show().catch(error => resolve({ ...unavailable, error }));
          });
        } finally {
          this.pendingRewardResolve = null;
          this.onAdEnd?.();
        }
      }
      const result = await this.portalSdk.showRewardedAd({
        onAdStart: this.onAdStart, onAdEnd: this.onAdEnd,
      });
      if (result != null) return result;
      if (cfg.mockInDev && onNeedMockOverlay) {
        return new Promise(resolve => {
          onNeedMockOverlay(slot, ok => resolve({ completed: ok, mocked: true }));
        });
      }
    } catch (error) {
      console.warn('[ads] Reward unavailable', error);
    }
    return unavailable;
  }

  async showCommercialBreak() {
    const cfg = getRuntimeAdConfig();
    const interval = cfg.commercialBreakEveryStages;
    if (!cfg.enabled || !Number.isInteger(interval) || interval <= 0) return;
    try {
      if (!['crazygames', 'poki'].includes(this.portalSdk.detectPortal())) return;
      if (++this.breakCounter % interval !== 0) return;
      await this.portalSdk.showCommercialBreak({
        onAdStart: this.onAdStart, onAdEnd: this.onAdEnd,
      });
    } catch (error) {
      console.warn('[ads] Commercial break skipped', error);
    }
  }

  showBanner() {
    const cfg = getRuntimeAdConfig();
    if (
      !platform.isWeChat ||
      !cfg.enabled ||
      !cfg.bannerUnitId ||
      typeof wx.createBannerAd !== 'function'
    ) {
      return;
    }
    try {
      if (!this.bannerAd) {
        const vp = platform.getViewportSize();
        const width = Math.min(320, vp.width - 16);
        this.bannerAd = wx.createBannerAd({
          adUnitId: cfg.bannerUnitId,
          style: {
            left: (vp.width - width) / 2,
            top: vp.height - 44,
            width,
          },
        });
        this.bannerAd.onError((err) => {
          console.warn('[ads] Banner 加载失败:', err);
        });
      }
      this.bannerAd.show().catch(() => {});
    } catch (err) {
      console.warn('[ads] showBanner 异常:', err);
    }
  }

  hideBanner() {
    if (this.bannerAd && typeof this.bannerAd.hide === 'function') {
      try {
        this.bannerAd.hide();
      } catch (_err) {
        // ignore
      }
    }
  }
}
