import { getRuntimeAdConfig } from '../config/ads.js';

// Optional host capabilities can be missing or disabled in embedded browsers.
function safely(fn) {
  try {
    fn()?.catch?.(() => {});
  } catch {
    // A failed host notification must not interrupt the game.
  }
}

export class WebPortalSdk {
  constructor({ env = globalThis, getConfig = getRuntimeAdConfig } = {}) {
    this.env = env;
    this.getConfig = () => getConfig(env);
    this.initialized = false;
    this.gameplayActive = false;
    this.adsgramController = null;
  }

  detectPortal() {
    const mode = this.getConfig().platformMode;
    if (mode && mode !== 'auto') return mode;
    const env = this.env;
    if (env.CrazyGames?.SDK) return 'crazygames';
    if (env.PokiSDK) return 'poki';
    const tg = env.Telegram?.WebApp;
    if (tg?.initData || (tg?.platform && tg.platform !== 'unknown') || env.Adsgram) return 'telegram';
    if (typeof env.wx?.createCanvas === 'function' ||
        (env === globalThis && typeof wx !== 'undefined' && typeof wx.createCanvas === 'function')) return 'wechat';
    return 'web';
  }

  async init() {
    if (!this.initialized) {
      this.initialized = true;
      this.initializing = true;
      this.ready = this.#initialize()
        .catch(err => console.warn('[portal] SDK initialization failed', err))
        .finally(() => {
          this.initializing = false;
          if (this.gameplayActive) this.#notifyGameplay(true);
        });
    }
    return this.ready;
  }

  async #initialize() {
    const env = this.env;
    switch (this.detectPortal()) {
      case 'crazygames':
        await env.CrazyGames?.SDK?.init?.();
        await env.CrazyGames?.SDK?.game?.loadingStop?.();
        break;
      case 'poki':
        await env.PokiSDK?.init?.();
        await env.PokiSDK?.gameLoadingFinished?.();
        break;
      case 'telegram': {
        const tg = env.Telegram?.WebApp;
        safely(() => tg?.ready?.());
        safely(() => tg?.expand?.());
        safely(() => tg?.disableVerticalSwipes?.());
        safely(() => tg?.setHeaderColor?.('#0b1421'));
        safely(() => tg?.setBackgroundColor?.('#0b1421'));
        const blockId = this.getConfig().adsgramBlockId;
        if (env.Adsgram?.init && blockId) this.adsgramController = env.Adsgram.init({ blockId });
        break;
      }
    }
  }

  #setGameplay(active) {
    if (active === this.gameplayActive) return;
    this.gameplayActive = active;
    if (!this.initializing) this.#notifyGameplay(active);
  }

  #notifyGameplay(active) {
    const portal = this.detectPortal();
    const method = active ? 'gameplayStart' : 'gameplayStop';
    if (portal === 'crazygames') safely(() => this.env.CrazyGames?.SDK?.game?.[method]?.());
    if (portal === 'poki') safely(() => this.env.PokiSDK?.[method]?.());
  }

  gameplayStart() { this.#setGameplay(true); }
  gameplayStop() { this.#setGameplay(false); }

  happyTime() {
    if (this.detectPortal() === 'crazygames') safely(() => this.env.CrazyGames?.SDK?.game?.happytime?.());
  }

  #crazyAd(type, onAdStart, onAdEnd) {
    const ad = this.env.CrazyGames?.SDK?.ad;
    if (!ad?.requestAd) return null;
    return new Promise(resolve => {
      let settled = false;
      const finish = completed => {
        if (settled) return;
        settled = true;
        safely(() => onAdEnd?.());
        resolve({ completed, mocked: false, provider: 'crazygames' });
      };
      try {
        ad.requestAd(type, {
          adStarted: () => { if (!settled) safely(() => onAdStart?.()); },
          adFinished: () => finish(true),
          adError: () => finish(false),
        })?.catch?.(() => finish(false));
      } catch {
        finish(false);
      }
    });
  }

  async showRewardedAd({ onAdStart, onAdEnd } = {}) {
    if (this.initializing) await this.ready;
    const provider = this.detectPortal();
    if (provider === 'crazygames') return this.#crazyAd('rewarded', onAdStart, onAdEnd);
    const poki = this.env.PokiSDK;
    const isPoki = provider === 'poki' && poki?.rewardedBreak;
    const isTelegram = provider === 'telegram' && this.adsgramController?.show;
    if (!isPoki && !isTelegram) return null;

    if (isPoki) this.gameplayStop();
    let completed = false;
    try {
      onAdStart?.();
      if (isPoki) {
        completed = Boolean(await poki.rewardedBreak(() => onAdStart?.()));
      } else {
        await this.adsgramController.show();
        completed = true;
      }
    } catch {
      // A rejected ad never grants a reward.
    } finally {
      safely(() => onAdEnd?.());
    }
    return { completed, mocked: false, provider };
  }

  async showCommercialBreak({ onAdStart, onAdEnd } = {}) {
    if (this.initializing) await this.ready;
    const provider = this.detectPortal();
    if (provider === 'crazygames') {
      await this.#crazyAd('midgame', onAdStart, onAdEnd);
    } else if (provider === 'poki' && this.env.PokiSDK?.commercialBreak) {
      this.gameplayStop();
      try {
        onAdStart?.();
        await this.env.PokiSDK.commercialBreak();
      } catch {
        // A skipped break should still advance to the next stage.
      } finally {
        safely(() => onAdEnd?.());
      }
    }
  }

  hasBannerSlot() {
    const cfg = this.getConfig();
    const portal = this.detectPortal();
    return (portal === 'wechat' && Boolean(cfg.bannerUnitId)) ||
      (portal === 'web' && Boolean(cfg.mockInDev));
  }
}

export const webSdk = new WebPortalSdk();
