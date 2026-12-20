import { BATTLE_TOP, LOGICAL_W, WALL_Y } from './config/constants.js';
import { getGameTitle, t } from './config/i18n.js';
import { webSdk } from './platform/webSdk.js';
import { GameEngine } from './core/gameEngine.js';
import { AdManager } from './platform/ads.js';
import { SoundManager } from './platform/audio.js';
import { platform } from './platform/platform.js';
import { loadSave, saveProgress } from './platform/storage.js';
import { loadAllAssets } from './render/assetLoader.js';
import { Renderer } from './render/renderer.js';

/**
 * 微信小游戏与浏览器统一启动入口
 */
export function startGame() {
  const canvas = platform.getMainCanvas();
  if (!canvas) {
    throw new Error('找不到游戏 Canvas 画布');
  }

  loadAllAssets();
  webSdk.init();
  const save = loadSave();
  const sound = new SoundManager(save.settings.muted);
  const doc = globalThis.document;
  let adPlaying = false;
  let muteBeforeAd = null;
  let adPending = false;

  const ads = new AdManager({
    onAdStart() {
      // Poki may also signal the precise playback start after the initial request.
      if (adPlaying) return;
      adPlaying = true;
      muteBeforeAd = sound.muted;
      sound.setMuted(true);
      webSdk.gameplayStop();
    },
    onAdEnd() {
      if (!adPlaying) return;
      adPlaying = false;
      sound.setMuted(doc?.hidden || (muteBeforeAd ?? engine.save.settings.muted));
      muteBeforeAd = null;
      if (engine.scene === 'playing' && !doc?.hidden) webSdk.gameplayStart();
      else webSdk.gameplayStop();
    },
  });
  const renderer = new Renderer(canvas);

  const engine = new GameEngine({
    save,
    onGameplayStart: () => {
      if (!adPlaying && !doc?.hidden) webSdk.gameplayStart();
    },
    onGameplayStop: () => webSdk.gameplayStop(),
    onHappyTime: () => webSdk.happyTime(),
    onSfx: (name) => sound.play(name),
    onSave: (nextSave) => {
      sound.setMuted(adPlaying || doc?.hidden || nextSave.settings.muted);
      saveProgress(nextSave);
    },
    onScoreSubmit: (payload) => {
      platform.postOpenData({
        type: 'submitScore',
        score: payload.score,
        maxStage: payload.maxStage,
        endlessWave: payload.endlessWave,
      });
    },
    onShare: (payload) => platform.share(payload.title, payload.query),
    requestRewardedAd: (slot, onNeedMockOverlay) => ads.showRewardedVideo(slot, onNeedMockOverlay),
    onShowBanner: () => ads.showBanner(),
    onHideBanner: () => ads.hideBanner(),
  });

  platform.initShare(() => ({
    title: t(engine.getLanguage(), 'shareMenu', { title: getGameTitle(engine.getLanguage()) }),
    query: `maxStage=${engine.save.maxClearedStage}`,
  }));

  function syncPageLanguage() {
    if (!doc?.documentElement) return;
    const lang = engine.getLanguage();
    doc.documentElement.lang = lang;
    doc.title = getGameTitle(lang);
  }
  syncPageLanguage();

  function syncVisibility() {
    sound.setMuted(adPlaying || doc?.hidden || engine.save.settings.muted);
    if (doc?.hidden) engine.pauseGame();
  }
  doc?.addEventListener?.('visibilitychange', syncVisibility);
  syncVisibility();

  // Lock navigation while a provider decides whether it can show an ad.
  async function withAd(action) {
    adPending = true;
    try {
      await action();
    } finally {
      adPending = false;
      if (doc?.hidden) engine.pauseGame();
    }
  }

  let activeAimPointerId = null;
  let retroLeftPointerId = null;
  let retroRightPointerId = null;

  function syncRetroDir() {
    if (retroLeftPointerId !== null && retroRightPointerId === null) {
      engine.setRetroRotate(-1);
    } else if (retroRightPointerId !== null && retroLeftPointerId === null) {
      engine.setRetroRotate(1);
    } else if (!keyLeftDown && !keyRightDown) {
      engine.setRetroRotate(0);
    }
  }

  function handleButtonClick(btn) {
    switch (btn.id) {
      case 'menu_start':
        engine.startNextAvailableStage();
        break;
      case 'menu_stages':
        engine.openStageSelect();
        break;
      case 'menu_armory':
        engine.openArmory();
        break;
      case 'menu_endless':
        engine.startEndless();
        break;
      case 'menu_rank':
        platform.postOpenData({
          type: 'renderLeaderboard',
          language: engine.getLanguage(),
          width: LOGICAL_W - 48,
          height: 466,
        });
        engine.openLeaderboard();
        break;
      case 'menu_share':
        engine.shareResult();
        break;
      case 'menu_back':
      case 'quit_menu':
        engine.openMenu();
        break;
      case 'toggle_mode':
        engine.toggleControlMode();
        break;
      case 'toggle_lang':
        engine.toggleLanguage();
        syncPageLanguage();
        break;
      case 'toggle_mute':
        engine.toggleMute();
        break;
      case 'stage_page_prev':
        engine.setStagePage(engine.stagePage - 1);
        break;
      case 'stage_page_next':
        engine.setStagePage(engine.stagePage + 1);
        break;
      case 'pick_stage':
        engine.startStage(btn.payload);
        break;
      case 'buy_upgrade':
        engine.buyUpgrade(btn.payload);
        break;
      case 'pause_btn':
        engine.pauseGame();
        break;
      case 'resume_btn':
        engine.resumeGame();
        break;
      case 'cast_skill':
      case 'select_arrow':
        engine.castSkill(btn.payload);
        break;
      case 'armory_tab':
        engine.setArmoryTab(btn.payload);
        break;
      case 'revive_ad':
        withAd(() => engine.requestRevive());
        break;
      case 'revive_decline':
        engine.declineRevive();
        break;
      case 'double_coins':
        withAd(() => engine.requestDoubleCoins());
        break;
      case 'next_stage':
      case 'retry_stage': {
        if (engine.scene !== 'settlement') break;
        const advance = () => {
          if (engine.mode === 'endless') engine.startEndless();
          else engine.startStage(engine.stageId + (btn.id === 'next_stage' ? 1 : 0));
        };
        if (['crazygames', 'poki'].includes(webSdk.detectPortal())) {
          withAd(() => ads.showCommercialBreak().then(advance));
        } else {
          advance();
        }
        break;
      }
      case 'settle_armory':
        engine.openArmory();
        break;
      case 'mock_ad_skip':
        engine.finishMockAdEarly(true);
        break;
      default:
        break;
    }
  }

  let keyLeftDown = false;
  let keyRightDown = false;

  platform.bindInput({
    onPointerDown: (sx, sy, id) => {
      if (adPlaying || (adPending && engine.scene !== 'mockAd') || doc?.hidden) return;
      sound.unlock();
      const { x, y } = renderer.screenToLogical(sx, sy);
      const btn = renderer.hitTestButton(x, y);
      if (btn) {
        if (btn.id === 'retro_left') {
          retroLeftPointerId = id;
          syncRetroDir();
          return;
        }
        if (btn.id === 'retro_right') {
          retroRightPointerId = id;
          syncRetroDir();
          return;
        }
        handleButtonClick(btn);
        return;
      }

      if (engine.scene === 'playing' && y >= BATTLE_TOP && y <= WALL_Y + 20) {
        activeAimPointerId = id;
        engine.pointerAimActive = true;
        engine.setAimTarget(x, y);
      }
    },
    onPointerMove: (sx, sy, id) => {
      if (id !== activeAimPointerId) return;
      const { x, y } = renderer.screenToLogical(sx, sy);
      if (engine.scene === 'playing') {
        engine.setAimTarget(x, y);
      }
    },
    onPointerUp: (_sx, _sy, id) => {
      if (id === activeAimPointerId) {
        activeAimPointerId = null;
        engine.pointerAimActive = false;
      }
      if (id === retroLeftPointerId) {
        retroLeftPointerId = null;
        syncRetroDir();
      }
      if (id === retroRightPointerId) {
        retroRightPointerId = null;
        syncRetroDir();
      }
    },
    onKeyDown: (code) => {
      if (adPlaying || (adPending && engine.scene !== 'mockAd') || doc?.hidden) return;
      sound.unlock();
      if (code === 'ArrowLeft' || code === 'KeyA') {
        keyLeftDown = true;
        engine.setRetroRotate(-1);
      } else if (code === 'ArrowRight' || code === 'KeyD') {
        keyRightDown = true;
        engine.setRetroRotate(1);
      } else if (code === 'Digit1') {
        engine.castSkill('ice');
      } else if (code === 'Digit2') {
        engine.castSkill('fire');
      } else if (code === 'Digit3') {
        engine.castSkill('pierce');
      } else if (code === 'KeyP' || code === 'Escape') {
        if (engine.scene === 'playing') engine.pauseGame();
        else if (engine.scene === 'paused') engine.resumeGame();
      }
    },
    onKeyUp: (code) => {
      if (code === 'ArrowLeft' || code === 'KeyA') keyLeftDown = false;
      if (code === 'ArrowRight' || code === 'KeyD') keyRightDown = false;
      if (!keyLeftDown && !keyRightDown && retroLeftPointerId === null && retroRightPointerId === null) {
        engine.setRetroRotate(0);
      } else if (keyLeftDown && !keyRightDown) {
        engine.setRetroRotate(-1);
      } else if (keyRightDown && !keyLeftDown) {
        engine.setRetroRotate(1);
      }
    },
    onResize: () => renderer.resize(),
  });

  let lastTs = Date.now();
  const raf = typeof requestAnimationFrame === 'function'
    ? requestAnimationFrame
    : (fn) => setTimeout(() => fn(Date.now()), 16);

  function frame() {
    const now = Date.now();
    const dt = (now - lastTs) / 1000;
    lastTs = now;

    if (!adPlaying && !doc?.hidden) engine.update(dt);
    renderer.render(engine);
    raf(frame);
  }

  raf(frame);
  return { engine, renderer };
}
