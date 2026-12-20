import { AD_CONFIG } from '../config/ads.js';
import { ARROW_TYPES, SKILL_ARROW_ORDER } from '../config/arrows.js';
import {
  BATTLE_TOP,
  CROSSBOW_X,
  CROSSBOW_Y,
  ENDLESS_UNLOCK_STAGE,
  LOGICAL_W,
  RETRO_ROTATE_SPEED,
  WALL_Y,
} from '../config/constants.js';
import {
  bossCallout, getBossTitle, getMonsterName, getStageName, getUpgradeText, resolveLanguage, t,
} from '../config/i18n.js';
import { CHAPTER_MAPS, MONSTER_TYPES } from '../config/monsters.js';
import { CHAPTERS, generateEndlessWave, STAGES } from '../config/stages.js';
import { ARMORY_UPGRADES, getUpgradeCost } from '../config/upgrades.js';
import { createDefaultSave, normalizeSave } from '../platform/storage.js';
import { angleFromPoint, clampAimAngle, computePlayerStats } from './combatMath.js';

// 所有领主使用相同的初始蓄力值，按各自的施法间隔消耗。
const BOSS_ABILITY_CHARGE = 6.5;
const GAIT_STRIDE = {
  scurry: 20, gallop: 34, crawl: 24, march: 26, heavy_march: 32, glide_fly: 38,
};
const DUST_COLORS = {
  ice_golem: '#cceeff', boss_frost_hammer: '#cceeff', boss_frost_giant: '#cceeff',
  magma_knight: '#b08a7a', boss_magma_beast: '#b08a7a', boss_inferno: '#b08a7a',
  frost_wolf: '#d8eaf5', iron_hound: '#c6c9cf', wolf_rider: '#ccb89a',
};
const ATTACK_TIMING = {
  slash:       { windup: 0.24, strike: 0.11, recovery: 0.20, effectLife: 0.26 },
  smash:       { windup: 0.34, strike: 0.13, recovery: 0.24, effectLife: 0.34 },
  ram:         { windup: 0.30, strike: 0.12, recovery: 0.22, effectLife: 0.28 },
  bite:        { windup: 0.18, strike: 0.09, recovery: 0.16, effectLife: 0.22 },
  ranged_cast: { windup: 0.28, strike: 0.12, recovery: 0.20, effectLife: 0.32 },
};
const PROJECTILES = {
  bone:          { speed: 150, radius: 5,   color: '#e6e2d3' },
  fireball:      { speed: 185, radius: 7,   color: '#ff6b35' },
  bloodbolt:     { speed: 210, radius: 6.5, color: '#ff335e' },
  necrobolt:     { speed: 175, radius: 6,   color: '#4ce896' },
  boulder:       { speed: 135, radius: 11,  color: '#be946a' },
  meteor:        { speed: 165, radius: 9,   color: '#ff4917' },
  icelance:      { speed: 245, radius: 7.5, color: '#65ebff' },
  voidorb:       { speed: 155, radius: 8,   color: '#bb70ff' },
  darkwave:      { speed: 195, radius: 12,  color: '#ffb94c' },
  imperial_fire: { speed: 225, radius: 8.5, color: '#ffd166' },
};

// 视觉随机数独立于战斗 rng，粒子数量与帧率不会改变暴击或刷怪位置。
const randomRange = (low, high) => low + Math.random() * (high - low);

// 每次沿线段法线扰动中点，保留首尾及各分叉的连接点。
function boltPoints(start, end, depth, spread) {
  const points = [start];
  function split(a, b, level, width) {
    if (!level) {
      points.push(b);
      return;
    }
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const offset = randomRange(-width, width) / (Math.hypot(dx, dy) || 1);
    const mid = { x: (a.x + b.x) / 2 - dy * offset, y: (a.y + b.y) / 2 + dx * offset };
    split(a, mid, level - 1, width * 0.58);
    split(mid, b, level - 1, width * 0.58);
  }
  split(start, end, depth, spread);
  return points;
}

function lightningArc(x1, y1, x2, y2, isSkyBolt) {
  const life = isSkyBolt ? 0.3 : 0.22;
  const length = Math.hypot(x2 - x1, y2 - y1);
  const points = boltPoints({ x: x1, y: y1 }, { x: x2, y: y2 }, isSkyBolt ? 5 : 3, Math.min(36, length * 0.18));
  const branches = [];
  if (isSkyBolt) {
    const count = randomRange(0, 1) < 0.5 ? 3 : 4;
    for (let i = 0; i < count; i++) {
      const root = points[Math.floor(randomRange(4, 9)) + i * 6];
      const reach = Math.min(85, length * 0.32);
      const tip = {
        x: root.x + (i % 2 ? 1 : -1) * reach * randomRange(0.4, 1),
        y: root.y + reach * randomRange(0.35, 0.95),
      };
      branches.push(boltPoints(root, tip, 3, reach * 0.2));
    }
  }
  return { x1, y1, x2, y2, isSkyBolt, life, maxLife: life, points, branches };
}

/**
 * 无头核心游戏引擎：管理场景状态机、战斗物理、状态效果、波次、养成与广告流程
 */
export class GameEngine {
  /**
   * @param {{
   *   save?: ReturnType<typeof createDefaultSave>,
   *   onSfx?: (name: string) => void,
   *   onSave?: (save: ReturnType<typeof createDefaultSave>) => void,
   *   onScoreSubmit?: (payload: { score: number, maxStage: number, endlessWave: number }) => void,
   *   onShare?: (payload: { title: string, query: string }) => void,
   *   requestRewardedAd?: (slot: string, onNeedMockOverlay: (slot: string, done: (ok: boolean) => void) => void) => Promise<{ completed: boolean, mocked: boolean }>,
   *   onShowBanner?: () => void,
   *   onHideBanner?: () => void,
   *   onGameplayStart?: () => void,
   *   onGameplayStop?: () => void,
   *   onHappyTime?: () => void,
   *   rng?: () => number,
   * }} [deps]
   */
  constructor(deps = {}) {
    this.save = normalizeSave(deps.save || createDefaultSave());
    this.onSfx = deps.onSfx || (() => {});
    this.onSave = deps.onSave || (() => {});
    this.onScoreSubmit = deps.onScoreSubmit || (() => {});
    this.onShare = deps.onShare || (() => {});
    this.requestRewardedAd = deps.requestRewardedAd || (() => Promise.resolve({ completed: true, mocked: true }));
    this.onShowBanner = deps.onShowBanner || (() => {});
    this.onHideBanner = deps.onHideBanner || (() => {});
    this.onGameplayStart = deps.onGameplayStart || (() => {});
    this.onGameplayStop = deps.onGameplayStop || (() => {});
    this.onHappyTime = deps.onHappyTime || (() => {});
    this.gameplayActive = false;
    this.rng = deps.rng || Math.random;

    this.scene = 'menu';
    this.armoryTab = 'turret';
    this.stagePage = 0;
    this.time = 0;
    this.nextEntityId = 1;

    // 战斗状态
    this.mode = 'stage'; // 'stage' | 'endless'
    this.stageId = 1;
    this.currentMapKey = 'bg_battlefield';
    this.waveIndex = 0; // 0-based within stage; 1-based display
    this.totalWaves = 3;
    this.hpScale = 1;
    this.speedScale = 1;

    this.wallHp = 120;
    this.maxWallHp = 120;
    this.skillCooldowns = { ice: 0, fire: 0, pierce: 0 };
    this.skillMaxCooldowns = {
      ice: ARROW_TYPES.ice.cooldown, fire: ARROW_TYPES.fire.cooldown, pierce: ARROW_TYPES.pierce.cooldown,
    };
    this.lastCastArrow = 'normal';
    this.castHighlightTimer = 0;
    this.aimAngle = -Math.PI / 2;
    this.retroRotateDir = 0;
    this.pointerAimActive = false;
    this.recoil = 0;
    this.fireCooldown = 0;

    this.score = 0;
    this.runCoins = 0;
    this.kills = 0;
    this.reviveUsed = false;
    this.doubleCoinsClaimed = false;
    this.victory = false;

    this.monsters = [];
    this.arrows = [];
    this.spells = [];
    this.lightningArcs = [];
    this.enemyProjectiles = [];
    this.attackEffects = [];
    this.particles = [];
    this.spellZones = [];
    this.screenFlash = { color: '#ffffff', alpha: 0, life: 0, maxLife: 0.14 };
    this.floatingTexts = [];
    this.spawnQueue = [];
    this.waveElapsed = 0;
    this.nextWaveTimer = 0;
    this.screenShake = 0;
    this.wallHitFlash = 0;
    this.bossWarningTimer = 0;
    this.bossWarningConfig = null;
    this.bossWarningTier = 'mid';
    this.banner = null;
    this.bannerTimer = 0;

    // 模拟广告弹窗状态
    this.mockAdState = null;
    this.uiToast = '';
    this.uiToastTimer = 0;
  }

  get scene() { return this._scene; }

  set scene(value) {
    this._scene = value;
    const active = value === 'playing';
    if (this.gameplayActive === active) return;
    this.gameplayActive = active;
    if (active) this.onGameplayStart();
    else this.onGameplayStop();
  }

  getLanguage() {
    return resolveLanguage(this.save.settings.language);
  }

  #progressChapterIndex() {
    const nextIndex = Math.min(STAGES.length - 1, this.save.maxClearedStage);
    return Math.min(CHAPTER_MAPS.length - 1, Math.floor(nextIndex / 10));
  }

  getActiveMapKey() {
    switch (this.scene) {
      case 'stageSelect':
        return CHAPTER_MAPS[this.stagePage] || 'bg_battlefield';
      case 'menu':
      case 'armory':
      case 'leaderboard':
        return CHAPTER_MAPS[this.#progressChapterIndex()] || 'bg_battlefield';
      default:
        return this.currentMapKey || 'bg_battlefield';
    }
  }

  toggleLanguage() {
    const lang = this.getLanguage() === 'zh' ? 'en' : 'zh';
    this.save.settings.language = lang;
    for (const monster of this.monsters) {
      const cfg = MONSTER_TYPES[monster.monsterId];
      monster.name = getMonsterName(cfg, lang);
      monster.bossTitle = getBossTitle(cfg, lang);
    }
    this.floatingTexts = [];
    this.onSave(this.save);
    this.onSfx('click');
    this.showToast(t(lang, 'languageChanged'));
  }

  // Banners stay visible while paused, even if the player changes language.
  get bannerMessage() {
    if (!this.banner) return '';
    const lang = this.getLanguage();
    const { key, vars, foe } = this.banner;
    return t(lang, key, foe ? { ...vars, name: getMonsterName(foe, lang) } : vars);
  }

  get bossWarningName() {
    return this.bossWarningConfig ? getMonsterName(this.bossWarningConfig, this.getLanguage()) : '';
  }

  get bossWarningTitle() {
    return this.bossWarningConfig ? getBossTitle(this.bossWarningConfig, this.getLanguage()) : '';
  }

  getStats() {
    return computePlayerStats(this.save);
  }

  isEndlessUnlocked() {
    return this.save.maxClearedStage >= ENDLESS_UNLOCK_STAGE;
  }

  hasAffordableUpgrade() {
    return ARMORY_UPGRADES.some((item) => {
      const lv = this.save.upgrades[item.key];
      return lv < item.maxLevel && this.save.coins >= getUpgradeCost(item, lv);
    });
  }

  showToast(text, duration = 1.6) {
    this.uiToast = text;
    this.uiToastTimer = duration;
  }

  // --- 导航与设置 ---

  openMenu() {
    this.scene = 'menu';
    this.onHideBanner();
    this.onSfx('click');
  }

  setStagePage(page) {
    if (!Number.isFinite(page)) return;
    this.stagePage = Math.max(0, Math.min(CHAPTERS.length - 1, Math.floor(page)));
    this.onSfx('click');
  }

  openStageSelect() {
    this.stagePage = this.#progressChapterIndex();
    this.scene = 'stageSelect';
    this.onHideBanner();
    this.onSfx('click');
  }

  openArmory() {
    this.scene = 'armory';
    this.onHideBanner();
    this.onSfx('click');
  }

  setArmoryTab(tab) {
    if (tab !== 'turret' && tab !== 'arrows') return;
    this.armoryTab = tab;
    this.onSfx('click');
  }

  openLeaderboard() {
    this.scene = 'leaderboard';
    this.onHideBanner();
    this.onSfx('click');
  }

  pauseGame() {
    if (this.scene !== 'playing') return;
    this.scene = 'paused';
    this.retroRotateDir = 0;
    this.pointerAimActive = false;
    this.onSfx('click');
  }

  resumeGame() {
    if (this.scene !== 'paused') return;
    this.scene = 'playing';
    this.onSfx('click');
  }

  toggleControlMode() {
    this.save.settings.controlMode = this.save.settings.controlMode === 'touch' ? 'retro' : 'touch';
    this.retroRotateDir = 0;
    this.onSave(this.save);
    this.onSfx('click');
    this.showToast(
      t(this.getLanguage(), this.save.settings.controlMode === 'retro' ? 'keysChanged' : 'touchChanged')
    );
  }

  toggleMute() {
    this.save.settings.muted = !this.save.settings.muted;
    this.onSave(this.save);
    if (!this.save.settings.muted) this.onSfx('click');
  }

  buyUpgrade(upgradeKey) {
    if (this.scene !== 'armory' && this.scene !== 'menu') return false;
    const item = ARMORY_UPGRADES.find((u) => u.key === upgradeKey);
    if (!item) return false;
    const lv = this.save.upgrades[upgradeKey];
    if (lv >= item.maxLevel) {
      this.showToast(t(this.getLanguage(), 'atCap'));
      return false;
    }
    const cost = getUpgradeCost(item, lv);
    if (this.save.coins < cost) {
      this.showToast(t(this.getLanguage(), 'shortCoins'));
      return false;
    }
    this.save.coins -= cost;
    this.save.upgrades[upgradeKey] = lv + 1;
    this.onSave(this.save);
    this.onSfx('upgrade');
    const lang = this.getLanguage();
    const { name } = getUpgradeText(item, lv, lang);
    this.showToast(t(lang, lv === 0 ? 'unlocked' : 'upgraded', { name, lv: lv + 1 }));
    return true;
  }

  // --- 开局与波次 ---

  startStage(stageId) {
    const clampedId = Math.max(1, Math.min(STAGES.length, stageId));
    if (clampedId > this.save.maxClearedStage + 1) {
      this.showToast(t(this.getLanguage(), 'needStage', { id: clampedId - 1 }));
      return false;
    }
    const stageCfg = STAGES[clampedId - 1];
    this.#initBattle('stage', clampedId, stageCfg.waves.length);
    this.#loadWave(0);
    return true;
  }

  startNextAvailableStage() {
    const nextId = Math.min(STAGES.length, this.save.maxClearedStage + 1);
    return this.startStage(nextId);
  }

  startEndless() {
    if (!this.isEndlessUnlocked()) {
      this.showToast(t(this.getLanguage(), 'needEndless', { id: ENDLESS_UNLOCK_STAGE }));
      return false;
    }
    this.#initBattle('endless', 0, Infinity);
    this.#loadWave(0);
    return true;
  }

  #initBattle(mode, stageId, totalWaves) {
    this.mode = mode;
    this.stageId = stageId;
    this.currentMapKey = 'bg_battlefield';
    this.waveIndex = 0;
    this.totalWaves = totalWaves;

    const stats = this.getStats();
    this.maxWallHp = stats.maxWallHp;
    this.wallHp = stats.maxWallHp;
    for (const id of SKILL_ARROW_ORDER) {
      this.skillCooldowns[id] = 0;
      this.skillMaxCooldowns[id] = stats[`${id}Cooldown`];
    }
    this.lastCastArrow = 'normal';
    this.castHighlightTimer = 0;
    this.aimAngle = -Math.PI / 2;
    this.retroRotateDir = 0;
    this.pointerAimActive = false;
    this.recoil = 0;
    this.fireCooldown = 0;

    this.score = 0;
    this.runCoins = 0;
    this.kills = 0;
    this.reviveUsed = false;
    this.doubleCoinsClaimed = false;
    this.victory = false;

    this.monsters = [];
    this.arrows = [];
    this.spells = [];
    this.lightningArcs = [];
    this.enemyProjectiles = [];
    this.attackEffects = [];
    this.particles = [];
    this.spellZones = [];
    this.screenFlash = { color: '#ffffff', alpha: 0, life: 0, maxLife: 0.14 };
    this.floatingTexts = [];
    this.spawnQueue = [];
    this.screenShake = 0;
    this.wallHitFlash = 0;
    this.bossWarningTimer = 0;
    this.bossWarningConfig = null;
    this.bossWarningTier = 'mid';
    this.uiToastTimer = 0;
    this.scene = 'playing';
    this.onShowBanner();
  }

  #loadWave(waveIdx) {
    this.waveIndex = waveIdx;
    this.waveElapsed = 0;
    this.nextWaveTimer = 0;
    this.spawnQueue = [];

    let groups = [];
    let bossType = null;
    if (this.mode === 'stage') {
      const stageCfg = STAGES[this.stageId - 1];
      this.currentMapKey = stageCfg.mapKey;
      this.hpScale = stageCfg.hpScale;
      this.speedScale = stageCfg.speedScale ?? 1;
      groups = stageCfg.waves[waveIdx] || [];
      if (waveIdx === stageCfg.waves.length - 1 && stageCfg.bossType) {
        bossType = stageCfg.bossType;
      }
      this.banner = waveIdx === 0 && stageCfg.newMonsterType
        ? { key: 'newFoeBanner', vars: { stage: this.stageId }, foe: MONSTER_TYPES[stageCfg.newMonsterType] }
        : { key: 'stageWave', vars: { id: this.stageId, wave: waveIdx + 1, total: this.totalWaves } };
    } else {
      const generated = generateEndlessWave(waveIdx + 1);
      this.currentMapKey = generated.mapKey;
      this.hpScale = generated.hpScale;
      this.speedScale = generated.speedScale ?? 1;
      groups = generated.groups;
      bossType = generated.bossType;
      this.banner = { key: 'endlessWave', vars: { wave: waveIdx + 1 } };
    }
    this.bannerTimer = 2.0;

    for (const grp of groups) {
      for (let i = 0; i < grp.count; i++) {
        this.spawnQueue.push({
          type: grp.type,
          spawnAt: grp.delay + i * grp.interval,
        });
      }
    }
    this.spawnQueue.sort((a, b) => a.spawnAt - b.spawnAt);

    if (bossType) {
      const bossCfg = MONSTER_TYPES[bossType];
      this.bossWarningTimer = 2.4;
      this.bossWarningConfig = bossCfg;
      this.bossWarningTier = bossCfg.bossTier || 'mid';
      this.onSfx('bossWarning');
    }
  }

  // --- 战斗输入 ---

  setAimTarget(lx, ly) {
    if (this.scene !== 'playing') return;
    this.aimAngle = angleFromPoint(lx, ly, CROSSBOW_X, CROSSBOW_Y);
  }

  setRetroRotate(dir) {
    this.retroRotateDir = dir < 0 ? -1 : dir > 0 ? 1 : 0;
  }

  isSkillUnlocked(skillId) {
    return SKILL_ARROW_ORDER.includes(skillId) && this.save.upgrades[`${skillId}Level`] > 0;
  }

  castSkillArrow(skillId) {
    return this.castSkill(skillId);
  }

  selectArrow(skillId) {
    return this.castSkill(skillId);
  }

  castSkill(skillId) {
    if (this.scene !== 'playing' || !SKILL_ARROW_ORDER.includes(skillId)) return false;
    if (!this.isSkillUnlocked(skillId)) {
      this.showToast(t(this.getLanguage(), 'needUnlock'));
      return false;
    }
    const remaining = this.skillCooldowns[skillId];
    if (remaining > 0) {
      this.showToast(t(this.getLanguage(), 'cooling', { time: remaining.toFixed(1) }));
      return false;
    }

    const stats = this.getStats();
    const cfg = ARROW_TYPES[skillId];
    if (cfg.kind === 'spell_strike') {
      const target = this.#lightningTarget();
      if (!target) {
        this.showToast(t(this.getLanguage(), 'noTarget'));
        return false;
      }
      this.#strikeLightning(target, stats);
      this.onSfx('shootPierce');
    } else {
      const angle = this.aimAngle;
      this.spells.push({
        id: this.nextEntityId++, type: skillId, angle, trailTimer: 0,
        x: CROSSBOW_X, y: WALL_Y - 12, radius: cfg.radius,
        vx: Math.cos(angle) * cfg.speed, vy: Math.sin(angle) * cfg.speed,
      });
      this.onSfx(skillId === 'ice' ? 'shootIce' : 'shootFire');
    }

    const cd = stats[`${skillId}Cooldown`];
    this.skillCooldowns[skillId] = cd;
    this.skillMaxCooldowns[skillId] = cd;
    this.lastCastArrow = skillId;
    this.castHighlightTimer = 0.5;
    return true;
  }

  // --- 复活与结算 ---

  async requestRevive() {
    if (this.scene !== 'revivePrompt' || this.reviveUsed) return false;
    const res = await this.#runRewardedAd(AD_CONFIG.slots.revive);
    if (!res.completed) {
      this.showToast(t(this.getLanguage(), 'reviveFailed'));
      return false;
    }
    this.reviveUsed = true;
    this.wallHp = Math.max(1, Math.round(this.maxWallHp * 0.5));
    for (const id of SKILL_ARROW_ORDER) this.skillCooldowns[id] = 0;
    this.enemyProjectiles = [];
    this.screenShake = 0.45;

    // 冰火冲击波：击退上方怪物并秒杀靠近城墙的前排小怪
    const survivors = [];
    for (const m of this.monsters) {
      if (m.y >= WALL_Y - 170 && !m.isBoss) {
        this.#spawnBurst(m.x, m.y, '#5ed3ff', 10);
        this.#onMonsterKilled(m);
      } else {
        m.y = Math.max(BATTLE_TOP + 18, m.y - 110);
        m.slowTimer = Math.max(m.slowTimer, 2.5);
        m.slowFactor = Math.max(m.slowFactor, 0.5);
        survivors.push(m);
      }
    }
    this.monsters = survivors;
    this.scene = 'playing';
    this.onSfx('explode');
    this.banner = { key: 'revived' };
    this.bannerTimer = 2.0;
    return true;
  }

  declineRevive() {
    if (this.scene !== 'revivePrompt') return;
    this.#enterSettlement(false);
  }

  async requestDoubleCoins() {
    if (this.scene !== 'settlement' || this.doubleCoinsClaimed || this.runCoins <= 0) return false;
    const res = await this.#runRewardedAd(AD_CONFIG.slots.doubleCoins);
    if (!res.completed) {
      this.showToast(t(this.getLanguage(), 'doubleFailed'));
      return false;
    }
    this.doubleCoinsClaimed = true;
    const bonus = this.runCoins;
    this.runCoins += bonus;
    this.save.coins += bonus;
    this.onSave(this.save);
    this.onSfx('coin');
    this.showToast(t(this.getLanguage(), 'bonus', { n: bonus }));
    return true;
  }

  shareResult() {
    const lang = this.getLanguage();
    const title = this.mode === 'endless'
      ? t(lang, 'shareEndless', { wave: this.waveIndex + 1, score: this.score })
      : t(lang, this.victory ? 'shareWin' : 'shareStage', {
        id: this.stageId, name: getStageName(STAGES[this.stageId - 1], lang),
      });
    const ok = this.onShare({ title, query: `stage=${this.stageId}&score=${this.score}` });
    if (!ok) {
      this.showToast(t(this.getLanguage(), 'shareUnavailable'));
    }
  }

  #runRewardedAd(slot) {
    return this.requestRewardedAd(slot, (adSlot, done) => {
      const returnScene = this.scene;
      this.mockAdState = {
        slot: adSlot,
        remaining: 1.2,
        duration: 1.2,
        returnScene,
        done,
      };
      this.scene = 'mockAd';
    });
  }

  finishMockAdEarly(success = true) {
    if (this.scene !== 'mockAd' || !this.mockAdState) return;
    const state = this.mockAdState;
    this.mockAdState = null;
    this.scene = state.returnScene;
    state.done(success);
  }

  // --- 主循环更新 ---

  update(rawDt) {
    const dt = Math.min(0.05, Math.max(0, rawDt));
    this.time += dt;

    if (this.uiToastTimer > 0) {
      this.uiToastTimer = Math.max(0, this.uiToastTimer - dt);
    }

    if (this.scene === 'mockAd' && this.mockAdState) {
      this.mockAdState.remaining -= dt;
      if (this.mockAdState.remaining <= 0) {
        this.finishMockAdEarly(true);
      }
      return;
    }

    if (this.scene !== 'playing') return;

    const stats = this.getStats();

    if (this.bannerTimer > 0) this.bannerTimer = Math.max(0, this.bannerTimer - dt);
    if (this.bossWarningTimer > 0) this.bossWarningTimer = Math.max(0, this.bossWarningTimer - dt);
    if (this.screenShake > 0) this.screenShake = Math.max(0, this.screenShake - dt);
    if (this.wallHitFlash > 0) this.wallHitFlash = Math.max(0, this.wallHitFlash - dt);
    if (this.recoil > 0) this.recoil = Math.max(0, this.recoil - dt * 6);

    // 诺基亚复古左右按键或方向键转向
    if (this.retroRotateDir !== 0) {
      this.aimAngle = clampAimAngle(this.aimAngle + this.retroRotateDir * RETRO_ROTATE_SPEED * dt);
    }

    for (const id of SKILL_ARROW_ORDER) {
      const remaining = this.skillCooldowns[id] - dt;
      this.skillCooldowns[id] = remaining > 1e-9 ? remaining : 0;
    }
    if (this.castHighlightTimer > 0) {
      this.castHighlightTimer -= dt;
      if (this.castHighlightTimer <= 1e-9) {
        this.castHighlightTimer = 0;
        this.lastCastArrow = 'normal';
      }
    }
    if (this.lightningArcs.length) {
      for (const arc of this.lightningArcs) arc.life -= dt;
      this.lightningArcs = this.lightningArcs.filter((arc) => arc.life > 1e-9);
    }

    this.#updateEffects(dt);

    // 波次刷怪
    this.waveElapsed += dt;
    while (this.spawnQueue.length > 0 && this.spawnQueue[0].spawnAt <= this.waveElapsed) {
      const next = this.spawnQueue.shift();
      this.spawnMonster(next.type);
    }

    // 普通箭独立连射，手动技能不影响射速。
    this.fireCooldown = Math.max(0, this.fireCooldown - dt);
    if (!this.nextWaveTimer && (this.monsters.length > 0 || this.pointerAimActive) && this.fireCooldown <= 0) {
      this.fireCooldown = 1 / stats.fireRate;
      this.#fireVolley(stats);
    }

    this.#updateArrows(dt, stats);
    this.#updateSpells(dt, stats);
    this.#updateMonsters(dt);
    this.#updateEnemyProjectiles(dt);

    // 城墙失守判定
    if (this.wallHp <= 0) {
      this.wallHp = 0;
      this.onSfx('defeat');
      if (!this.reviveUsed) {
        this.scene = 'revivePrompt';
      } else {
        this.#enterSettlement(false);
      }
      return;
    }

    // 波间仍处理瞄准、技能冷却和在途攻击，清波奖励只结算一次。
    if (this.nextWaveTimer > 0) {
      this.nextWaveTimer -= dt;
      if (this.nextWaveTimer <= 1e-9) this.#loadWave(this.waveIndex + 1);
      return;
    }
    if (this.spawnQueue.length || this.monsters.length) return;
    if (this.waveIndex + 1 >= this.totalWaves) {
      this.#enterSettlement(true);
      return;
    }

    const bonus = 5 + this.waveIndex * 3;
    const total = this.mode === 'stage' ? this.totalWaves : '∞';
    this.runCoins += bonus;
    this.#addFloatingText(CROSSBOW_X, WALL_Y - 90, t(this.getLanguage(), 'clearBonus', { n: bonus }), '#ffd166');
    this.onSfx('coin');
    this.banner = { key: 'waveClear', vars: { wave: this.waveIndex + 1, total, n: bonus } };
    this.bossWarningTimer = 0;
    this.nextWaveTimer = 1.1;
    this.bannerTimer = this.nextWaveTimer;
  }

  /**
   * 在战场顶部生成指定怪物（公开便于测试直接构造战斗场景）
   * @param {string} type
   * @param {number} [x]
   * @param {number} [y]
   */
  spawnMonster(type, x = null, y = null) {
    const cfg = MONSTER_TYPES[type] || MONSTER_TYPES.goblin;
    const stage = this.mode === 'stage' ? STAGES[this.stageId - 1] : null;
    const margin = cfg.radius + 16;
    const spawnX = x !== null
      ? x
      : cfg.isBoss
        ? LOGICAL_W / 2
        : margin + this.rng() * (LOGICAL_W - margin * 2);
    const spawnY = y !== null ? y : BATTLE_TOP - cfg.radius;
    const maxHp = Math.round(cfg.hp * this.hpScale);

    const lang = this.getLanguage();
    const monster = {
      id: this.nextEntityId++,
      type: cfg.id,
      monsterId: cfg.id,
      name: getMonsterName(cfg, lang),
      x: spawnX,
      baseX: spawnX,
      y: spawnY,
      hp: maxHp,
      maxHp,
      speed: cfg.speed * this.speedScale,
      wallDamage: cfg.wallDamage,
      attackInterval: cfg.attackInterval,
      attackTimer: cfg.rangedStopY ? 1.2 : 0.4,
      combatRole: cfg.combatRole || (cfg.rangedStopY ? 'ranged' : 'melee'),
      gait: cfg.gait || (cfg.flying ? 'glide_fly' : 'march'),
      weaponStyle: cfg.weaponStyle || (cfg.rangedStopY ? 'ranged_cast' : 'slash'),
      swingColor: cfg.swingColor || cfg.auraColor || '#ffd166',
      walkDist: 0,
      stepPhase: (this.nextEntityId * 1.37) % (Math.PI * 2),
      vx: 0,
      hitRecoil: 0,
      attackPhase: 'idle',
      attackAnim: 0,
      attackSwingTimer: 0,
      attackDur: 0,
      fxTimer: 0.14,
      radius: cfg.radius,
      coins: Math.round(cfg.coins * (stage?.coinScale ?? 1)),
      score: cfg.score,
      shieldReduction: cfg.shieldReduction || 0,
      weaveAmp: cfg.weaveAmp || 0,
      weaveFreq: cfg.weaveFreq || 0,
      weavePhase: this.rng() * Math.PI * 2,
      rangedStopY: cfg.rangedStopY || null,
      isBoss: Boolean(cfg.isBoss),
      bossTier: cfg.bossTier || null,
      bossTitle: getBossTitle(cfg, lang),
      auraColor: cfg.auraColor || '',
      flying: Boolean(cfg.flying),
      patrol: Boolean(cfg.patrol),
      burnResist: cfg.burnResist || 0,
      freezeResist: cfg.freezeResist || 0,
      projectileKind: cfg.projectileKind || (cfg.rangedStopY ? 'bone' : null),
      phaseThresholds: cfg.phaseThresholds || null,
      regenRate: cfg.regenRate || 0,
      regenInterval: cfg.regenInterval || 0,
      bossPhase: 0,
      abilityTimer: BOSS_ABILITY_CHARGE,
      regenTimer: cfg.regenInterval || 2,
      shieldBuffTimer: 0,
      shieldBuffBonus: 0,
      slowFactor: 0,
      slowTimer: 0,
      freezeTimer: 0,
      burnDps: 0,
      burnTimer: 0,
      burnTickAccum: 0,
      hitFlash: 0,
      enraged: false,
      summonTimer: cfg.firstSummonDelay ?? cfg.summonInterval ?? 7.5,
      dragonPhase: 0,
      dragonDir: this.rng() < 0.5 ? -1 : 1,
    };
    this.monsters.push(monster);
    return monster;
  }

  #fireVolley(stats) {
    const cfg = ARROW_TYPES.normal;
    const angle = this.aimAngle;
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    this.arrows.push({
      id: this.nextEntityId++, type: cfg.id, angle,
      x: CROSSBOW_X + dx * 20, y: CROSSBOW_Y + dy * 20,
      vx: dx * cfg.speed, vy: dy * cfg.speed,
      damage: stats.damage * cfg.damageMul,
    });
    this.recoil = 1;
    this.onSfx('shootNormal');
  }

  #updateArrows(dt, stats) {
    const active = [];
    for (const arrow of this.arrows) {
      arrow.x += arrow.vx * dt;
      arrow.y += arrow.vy * dt;
      if (arrow.x < -30 || arrow.x > LOGICAL_W + 30 || arrow.y < BATTLE_TOP - 40) continue;

      const target = this.#collisionTarget(arrow, 6, dt);
      if (!target) {
        active.push(arrow);
        continue;
      }
      const isCrit = this.rng() < stats.critChance;
      const effectiveShield = Math.min(0.68, (target.shieldReduction || 0)
        + (target.shieldBuffTimer > 0 ? target.shieldBuffBonus : 0));
      const damage = arrow.damage * (isCrit ? stats.critMultiplier : 1) * (1 - effectiveShield);
      this.#damageMonster(target, damage, isCrit, ARROW_TYPES.normal.color);
      if (effectiveShield > 0) {
        this.#spawnBurst(arrow.x, arrow.y, '#e8f4ff', 6, 'spark');
        this.#particle('flash', arrow.x, arrow.y, '#d6eeff', 0.08, { size: 5, sizeEnd: 12 });
      } else {
        this.#spawnBurst(arrow.x, arrow.y, '#f3d48c', 4);
      }
      this.onSfx('hit');
    }
    this.arrows = active;
  }

  #collisionTarget({ x, y, vx, vy }, radius, dt) {
    // 用本帧飞行线段上的最近点判定，避免擦边时两帧都落在碰撞圈外。
    const speedSquared = vx * vx + vy * vy;
    return this.monsters.find((m) => {
      if (m.hp <= 0) return false;
      const dx = x - m.x;
      const dy = y - m.y;
      const back = Math.max(0, Math.min(dt, (dx * vx + dy * vy) / speedSquared));
      return (dx - vx * back) ** 2 + (dy - vy * back) ** 2 <= (radius + m.radius) ** 2;
    });
  }

  #updateSpells(dt, stats) {
    if (!this.spells.length) return;
    const ceiling = BATTLE_TOP + 24;
    const active = [];
    for (const spell of this.spells) {
      const step = Math.min(dt, (ceiling - spell.y) / spell.vy);
      spell.x += spell.vx * step;
      spell.y = Math.max(ceiling, spell.y + spell.vy * step);
      const target = this.#collisionTarget(spell, spell.radius, step);
      if (target || spell.y <= ceiling) {
        this.#detonate(spell, target, stats);
      } else if (spell.x >= -spell.radius && spell.x <= LOGICAL_W + spell.radius) {
        spell.trailTimer -= step;
        while (spell.trailTimer < 0) {
          const ice = spell.type === 'ice';
          const x = spell.x + spell.vx * spell.trailTimer + randomRange(-5, 5);
          const y = spell.y + spell.vy * spell.trailTimer + randomRange(-5, 5);
          this.#smoke(x, y, ice, 0.55);
          this.#particle(ice ? 'shard' : 'spark', x, y, ice ? '#a9faff' : '#ffac32', randomRange(0.18, 0.39), {
            vx: -spell.vx * 0.18 + randomRange(-44, 44), vy: -spell.vy * 0.18 + randomRange(-20, 32),
            drag: 2, gravity: -30, vrot: randomRange(-9, 9), size: ice ? 3 : 1.4, sizeEnd: 0.2,
          });
          spell.trailTimer += 0.04;
        }
        active.push(spell);
      }
    }
    this.spells = active;
  }

  #detonate(spell, target, stats) {
    // 命中时以怪物为中心，飞至战场上沿时以法球为中心。
    const { x, y } = target || spell;
    const cfg = ARROW_TYPES[spell.type];
    const ice = spell.type === 'ice';
    const radius = ice ? stats.iceSplashRadius : stats.fireSplashRadius;
    const damage = stats.damage * cfg.damageMul;
    for (const m of this.monsters) {
      if (m.hp <= 0) continue;
      const distance = Math.hypot(m.x - x, m.y - y);
      if (distance > radius) continue;
      const direct = ice ? distance <= 32 : m === target;
      this.#damageMonster(m, damage * (direct ? 1 : cfg.splashMul), false, cfg.color);
      if (ice) {
        if (direct) {
          const freeze = stats.iceFreezeDuration * (m.isBoss ? 0.5 : 1) * (1 - (m.freezeResist || 0));
          m.freezeTimer = Math.max(m.freezeTimer, freeze);
        }
        m.slowFactor = Math.max(m.slowFactor, stats.iceSlowFactor);
        m.slowTimer = Math.max(m.slowTimer, stats.iceSlowDuration);
      } else {
        if (m.burnTimer <= 0) m.burnTickAccum = 0;
        m.burnDps = stats.damage * stats.fireBurnMul;
        m.burnTimer = cfg.burnDuration;
      }
    }

    this.#zone(ice ? 'frost' : 'scorch', x, y, radius, ice ? 3.4 : 3);
    this.#flash(ice ? '#8ceaff' : '#ff943d', ice ? 0.16 : 0.18);
    this.#particle('flash', x, y, ice ? '#caffff' : '#fff2ba', 0.1, { size: 36, sizeEnd: radius });
    this.#spawnRing(x, y, radius, cfg.color);
    this.#spawnRing(x, y, radius * 0.72, ice ? '#d8ffff' : '#ffda68');
    for (let i = 0; i < (ice ? 10 : 14); i++) this.#smoke(x, y, ice, 1);
    if (ice) {
      this.#spawnBurst(x, y, '#9beeff', 18, 'shard');
      this.onSfx('freeze');
    } else {
      this.#spawnBurst(x, y, '#ffbc39', 20, 'spark');
      this.screenShake = Math.max(this.screenShake, 0.32);
      this.onSfx('explode');
    }
  }

  #lightningTarget() {
    let target = null;
    let best = Infinity;
    for (const m of this.monsters) {
      if (m.hp <= 0) continue;
      const angle = Math.atan2(m.y - CROSSBOW_Y, m.x - CROSSBOW_X);
      const delta = Math.abs(angle - this.aimAngle);
      if (!target || delta < best - 1e-9 || (Math.abs(delta - best) <= 1e-9 && m.y > target.y)) {
        target = m;
        best = delta;
      }
    }
    return target;
  }

  #strikeLightning(target, stats) {
    const cfg = ARROW_TYPES.pierce;
    const damage = stats.damage * cfg.damageMul * stats.pierceBonusMul;
    const { x, y } = target;
    this.lightningArcs.push(lightningArc(x, BATTLE_TOP - 8, x, y, true));
    this.#flash('#e4d7ff', 0.28, 0.16);
    this.#zone('shock', x, y, 48, 2);
    this.#damageMonster(target, damage, false, cfg.color);
    this.#spawnRing(x, y, 48, cfg.color);
    this.#spawnRing(x, y, 34, '#92faff');
    this.#spawnBurst(x, y, '#dcbeff', 16, 'spark');
    this.screenShake = Math.max(this.screenShake, 0.16);

    // 从落雷点向最近的敌人放电，每个目标只命中一次。
    const distance = (m) => Math.hypot(m.x - x, m.y - y);
    const nearby = this.monsters
      .filter((m) => m !== target && m.hp > 0 && distance(m) <= stats.lightningChainRadius)
      .sort((a, b) => distance(a) - distance(b));
    for (const m of nearby.slice(0, stats.lightningChainCount)) {
      this.#damageMonster(m, damage * cfg.chainMul, false, cfg.color);
      this.lightningArcs.push(lightningArc(x, y, m.x, m.y, false));
    }
  }

  #damageMonster(monster, amount, isCrit = false, color = '#ffffff') {
    const finalDmg = Math.max(1, Math.round(amount));
    monster.hp -= finalDmg;
    monster.hitFlash = 0.1;
    const kick = isCrit ? (monster.isBoss ? 0.5 : 0.95) : (monster.isBoss ? 0.32 : 0.65);
    monster.hitRecoil = Math.min(1, monster.hitRecoil + kick);
    this.#addFloatingText(
      monster.x + randomRange(-5, 5),
      monster.y - monster.radius - 4,
      isCrit ? `${t(this.getLanguage(), 'crit')} ${finalDmg}` : `${finalDmg}`,
      isCrit ? '#ffd166' : color
    );
  }

  #updateMonsters(dt) {
    const survivors = [];
    const walkers = [];
    for (const m of this.monsters) {
      if (m.hp <= 0) {
        this.#onMonsterKilled(m);
        continue;
      }

      if (m.hitFlash > 0) m.hitFlash = Math.max(0, m.hitFlash - dt);
      if (m.hitRecoil > 0) m.hitRecoil = Math.max(0, m.hitRecoil - dt * 6.5);

      if (m.shieldBuffTimer > 0) {
        m.shieldBuffTimer = Math.max(0, m.shieldBuffTimer - dt);
        if (m.shieldBuffTimer < 1e-9) {
          m.shieldBuffTimer = 0;
          m.shieldBuffBonus = 0;
        }
      }

      // 燃烧持续伤害
      if (m.burnTimer > 0) {
        m.burnTickAccum += dt;
        if (m.burnTickAccum >= 0.5 - 1e-9) {
          m.burnTickAccum -= 0.5;
          const tickDmg = Math.max(1, Math.round(m.burnDps * 0.5 * (1 - (m.burnResist || 0))));
          m.hp -= tickDmg;
          this.#addFloatingText(m.x, m.y - m.radius, `${t(this.getLanguage(), 'burn')} ${tickDmg}`, '#ff7b47');
          if (m.hp <= 0) {
            this.#onMonsterKilled(m);
            continue;
          }
        }
      }

      // 冰冻与减速状态衰减
      let moveScale = 1;
      if (m.slowTimer > 0) {
        m.slowTimer = Math.max(0, m.slowTimer - dt);
        moveScale = Math.max(0.2, 1 - m.slowFactor);
        if (m.slowTimer <= 0) m.slowFactor = 0;
      }
      if (m.freezeTimer > 0) {
        m.freezeTimer = Math.max(0, m.freezeTimer - dt);
        moveScale = 0;
      }

      if (m.isBoss) this.#updateBossBehavior(m, dt, moveScale);
      // 最后一个燃烧帧仍会压制回血。
      if (m.regenRate && m.burnTimer <= 0) this.#updateRegen(m, dt);
      if (m.burnTimer > 0) m.burnTimer = Math.max(0, m.burnTimer - dt);

      const prevX = m.x;
      const prevY = m.y;
      const stopLine = m.rangedStopY || WALL_Y - m.radius - 2;
      const atStop = m.y >= stopLine;
      if (!atStop) {
        m.y = Math.min(stopLine, m.y + m.speed * moveScale * dt);
        if (dt > 0 && m.weaveAmp > 0 && moveScale > 0) {
          m.weavePhase += m.weaveFreq * moveScale * dt;
          m.x = Math.max(
            m.radius + 10,
            Math.min(LOGICAL_W - m.radius - 10, m.baseX + Math.sin(m.weavePhase) * m.weaveAmp)
          );
        }
      } else if (m.patrol && m.combatRole === 'ranged' && moveScale > 0) {
        m.x += m.dragonDir * m.speed * 1.15 * moveScale * dt;
        if (m.x <= 56) {
          m.x = 56;
          m.dragonDir = 1;
        } else if (m.x >= LOGICAL_W - 56) {
          m.x = LOGICAL_W - 56;
          m.dragonDir = -1;
        }
      }

      if (m.freezeTimer <= 0) this.#updateAttack(m, dt, atStop);
      if (dt > 0 && moveScale > 0 && m.y < stopLine && !m.isBoss && !m.flying && m.gait !== 'glide_fly') {
        walkers.push({ m, prevX, prevY, push: 0 });
      } else if (dt > 0) {
        this.#updateGait(m, dt, prevX, prevY);
      }

      survivors.push(m);
    }
    this.#spreadLanes(walkers, dt);
    this.monsters = survivors;
  }

  #spreadLanes(walkers, dt) {
    // 同一帧内按原位置计算所有对的推力，密集队列也只允许每只横移 22 px/s。
    const limit = 22 * dt;
    for (let i = 0; i < walkers.length; i++) {
      const a = walkers[i].m;
      for (let j = i + 1; j < walkers.length; j++) {
        const b = walkers[j].m;
        const span = a.radius + b.radius;
        const dx = a.x - b.x;
        const overlap = span * 0.85 - Math.abs(dx);
        if (overlap <= 0 || Math.abs(a.y - b.y) >= span * 0.9) continue;
        const dir = Math.sign(dx) || (a.id < b.id ? -1 : 1);
        const push = dir * Math.min(limit, overlap * 3 * dt);
        walkers[i].push += push;
        walkers[j].push -= push;
      }
    }
    for (const { m, push, prevX, prevY } of walkers) {
      if (push) {
        const margin = m.radius + 10;
        const dx = Math.max(-limit, Math.min(limit, push));
        m.x = Math.max(margin, Math.min(LOGICAL_W - margin, m.x + dx));
        m.baseX = Math.max(margin, Math.min(LOGICAL_W - margin, m.baseX + dx));
      }
      this.#updateGait(m, dt, prevX, prevY);
    }
  }

  #updateGait(m, dt, prevX, prevY) {
    const moved = Math.hypot(m.x - prevX, m.y - prevY);
    m.vx = moved ? Math.max(-120, Math.min(120, (m.x - prevX) / dt)) : m.vx * Math.exp(-12 * dt);
    if (moved > 0) {
      const stride = GAIT_STRIDE[m.gait] || 26;
      const stepLen = stride / 2;
      const prevWalkDist = m.walkDist;
      m.walkDist += moved;
      m.stepPhase += moved / stride * Math.PI * 2;
      const step = Math.floor(m.walkDist / stepLen);
      if (!m.flying && m.gait !== 'glide_fly' && step > Math.floor(prevWalkDist / stepLen)) {
        this.#footfall(m, step % 2 ? 1 : -1);
      }
    }

    if (m.freezeTimer > 0) return;
    const fuse = m.type === 'siege_sapper';
    const inferno = m.type === 'boss_inferno';
    if (!fuse && !inferno && m.type !== 'ember_imp' && m.type !== 'drake_wyvern') return;
    m.fxTimer -= dt;
    if (m.fxTimer > 0) return;
    if (fuse) {
      const color = randomRange(0, 1) < 0.5 ? '#ffd166' : '#ff7b24';
      this.#particle('spark', m.x + m.radius * 0.35, m.y - m.radius * 0.55, color, randomRange(0.18, 0.3), {
        vx: randomRange(-16, 16), vy: randomRange(-38, -18), size: 1.6, sizeEnd: 0.2,
      });
      m.fxTimer = randomRange(0.09, 0.16);
    } else {
      const x = m.x + m.radius * randomRange(-0.85, 0.85);
      const color = randomRange(0, 1) < 0.7 ? '#ff7b35' : '#ffd166';
      this.#particle('spark', x, m.y - m.radius * 0.7, color, randomRange(0.25, 0.45), {
        vx: randomRange(-12, 12) - m.vx * 0.2, vy: randomRange(-30, -12), gravity: -40,
        size: inferno ? 2.4 : 1.7, sizeEnd: 0.2,
      });
      m.fxTimer = inferno ? randomRange(0.07, 0.13) : randomRange(0.11, 0.2);
    }
  }

  #footfall(m, side) {
    const heavy = m.gait === 'heavy_march';
    const gallop = m.gait === 'gallop';
    const color = DUST_COLORS[m.type] || (heavy ? '#cbb89d' : '#b8a68e');
    const size = heavy ? (m.isBoss ? 8 : 6) : gallop ? 4.5 : 3.5;
    const x = m.x + side * m.radius * 0.38;
    const y = m.y + m.radius * 0.72;
    for (let i = 0; i < (heavy || gallop ? 2 : 1); i++) {
      this.#particle('dust', x, y, color, randomRange(0.24, 0.4), {
        vx: side * (i ? -1 : 1) * randomRange(10, 30), vy: gallop ? randomRange(-42, -26) : randomRange(-16, -6),
        drag: 2.5, size, sizeEnd: size * randomRange(1.8, 2.6),
      });
    }
  }

  #updateAttack(m, dt, atStop) {
    const timing = ATTACK_TIMING[m.weaponStyle];
    if (m.attackPhase === 'strike' || m.attackPhase === 'recovery') {
      m.attackSwingTimer -= dt;
      m.attackAnim = Math.max(0, Math.min(1, 1 - m.attackSwingTimer / m.attackDur));
      if (m.attackSwingTimer <= 1e-9) {
        m.attackPhase = m.attackPhase === 'strike' ? 'recovery' : 'idle';
        m.attackDur = m.attackPhase === 'recovery' ? timing.recovery : 0;
        m.attackSwingTimer = m.attackDur;
        m.attackAnim = 0;
      }
    }

    if (!atStop) return;
    // 前摇只读取剩余冷却时间，不改变命中帧。
    m.attackTimer -= dt * (m.slowTimer > 0 ? 1 - m.slowFactor * 0.5 : 1);
    if (m.attackTimer <= 0) {
      m.attackTimer = m.attackInterval;
      if (m.rangedStopY) this.#rangedAttack(m);
      else this.#damageWall(m.wallDamage);
      m.attackPhase = 'strike';
      m.attackDur = timing.strike;
      m.attackSwingTimer = timing.strike;
      m.attackAnim = 0;
      this.#spawnAttackEffect(m);
    } else if (m.attackPhase === 'idle' || m.attackPhase === 'windup') {
      const windup = Math.min(timing.windup, m.attackInterval * 0.45);
      m.attackPhase = m.attackTimer <= windup ? 'windup' : 'idle';
      m.attackAnim = Math.max(0, 1 - m.attackTimer / windup);
    }
  }

  #spawnAttackEffect(m, style = m.weaponStyle, x = m.x, y = m.rangedStopY ? m.y + m.radius * 0.55 : WALL_Y - 2) {
    const life = ATTACK_TIMING[style].effectLife;
    if (this.attackEffects.length >= 40) this.attackEffects.shift();
    this.attackEffects.push({
      id: this.nextEntityId++, style, x, y, radius: m.radius * (m.isBoss ? 1.45 : 1.35),
      color: m.swingColor || m.auraColor || '#ffd166', isBoss: m.isBoss,
      dir: m.id % 2 === 0 ? 1 : -1, life, maxLife: life,
    });
  }

  #summonGuards(m, types, spacing = 42, offsetY = 12) {
    types.forEach((type, i) => {
      const x = m.x + (2 * i - types.length + 1) * spacing;
      this.spawnMonster(type, Math.max(36, Math.min(LOGICAL_W - 36, x)), m.y + offsetY);
    });
  }

  #bossCallout(m, label, color = m.auraColor) {
    this.#spawnRing(m.x, m.y, m.radius * 2.5, color);
    this.#addFloatingText(m.x, m.y - m.radius - 14, bossCallout(label, this.getLanguage()), color);
  }

  #grantShieldBuff(m, bonus, duration, label) {
    m.shieldBuffTimer = duration;
    m.shieldBuffBonus = bonus;
    this.#bossCallout(m, label);
  }

  #blinkBoss(m, color) {
    this.#spawnRing(m.x, m.y, 48, color);
    m.dragonDir = m.x < LOGICAL_W / 2 ? -1 : 1;
    m.x = m.dragonDir === 1 ? 72 : LOGICAL_W - 72;
    m.baseX = m.x;
    this.#spawnBurst(m.x, m.y, color, 14, 'spark');
    this.#bossCallout(m, m.type === 'boss_vampire' ? '暗影闪现!' : '虚空闪现!', color);
  }

  #enrage(m, multiplier, label, color = m.auraColor) {
    m.enraged = true;
    m.speed *= multiplier;
    this.#bossCallout(m, label, color);
  }

  #updateRegen(m, dt) {
    m.regenTimer -= dt;
    if (m.regenTimer > 1e-9) return;
    m.regenTimer += m.regenInterval;
    if (m.hp >= m.maxHp) return;
    m.hp = Math.min(m.maxHp, m.hp + Math.round(m.maxHp * m.regenRate));
    if (m.isBoss) this.#bossCallout(m, '+回血', '#78ed89');
    else this.#addFloatingText(m.x, m.y - m.radius, t(this.getLanguage(), 'heal'), '#78ed89');
  }

  #updateBossBehavior(m, dt, moveScale) {
    const cfg = MONSTER_TYPES[m.type];
    if (m.type === 'boss_troll' && moveScale <= 0) return;
    // 每帧只推进一个阶段，跨过多条血线时也不会漏掉阶段技能。
    const threshold = m.phaseThresholds?.[m.bossPhase] ?? 0;
    const hpLimit = m.maxHp * threshold;
    if (cfg.phaseOnEqual ? m.hp <= hpLimit : m.hp < hpLimit) {
      m.bossPhase++;
      this.#enterBossPhase(m);
    }
    if (moveScale <= 0) return;
    if (cfg.summons) {
      m.summonTimer -= dt;
      if (m.summonTimer <= 1e-9) {
        m.summonTimer = cfg.summonInterval;
        this.#summonGuards(m, cfg.summons);
      }
    }
    if (cfg.abilityInterval) {
      m.abilityTimer -= dt * (BOSS_ABILITY_CHARGE / cfg.abilityInterval);
      if (m.abilityTimer <= 1e-9) {
        m.abilityTimer += BOSS_ABILITY_CHARGE;
        this.#castBossAbility(m);
      }
    }
  }

  #castBossAbility(m) {
    switch (m.type) {
      case 'boss_rock_chief':
      case 'boss_frost_hammer':
      case 'boss_frost_giant':
        if (m.y < WALL_Y - m.radius - 2) {
          this.#spawnEnemyProjectile(m);
          this.#spawnAttackEffect(m, 'ranged_cast', m.x, m.y + m.radius * (m.type === 'boss_frost_giant' ? 0.5 : 0.4));
        }
        break;
      case 'boss_inferno':
        this.#rangedAttack(m);
        this.#spawnAttackEffect(m, 'ranged_cast', m.x, m.y + m.radius * 0.2);
        break;
      case 'boss_lich':
        this.#grantShieldBuff(m, 0.32, 4, '白骨护盾!');
        break;
      case 'boss_iron_golem':
        this.#grantShieldBuff(m, 0.25, 3.5, '钢铁壁垒!');
        this.#spawnEnemyProjectile(m);
        this.#spawnAttackEffect(m, 'ranged_cast', m.x, m.y + m.radius * 0.4);
        break;
      case 'boss_abyss_lord':
        this.#blinkBoss(m, m.auraColor);
        this.#spawnEnemyProjectile(m);
        break;
      case 'boss_obsidian_knight':
        if (m.waveReady) {
          this.#spawnEnemyProjectile(m);
          this.#spawnAttackEffect(m, 'ranged_cast', m.x, m.y + m.radius * 0.4);
        } else this.#grantShieldBuff(m, 0.28, 3.5, '黑曜圣盾!');
        m.waveReady = !m.waveReady;
        break;
    }
  }

  #enterBossPhase(m) {
    switch (m.type) {
      case 'boss_troll':
        m.enraged = true;
        m.speed *= 1.35;
        this.#addFloatingText(m.x, m.y - m.radius - 14, bossCallout('巨魔狂暴!', this.getLanguage()), '#ff4d6d');
        break;
      case 'boss_siege_ogre':
        this.#enrage(m, 1.45, '狂暴冲锋!', '#ff983b');
        break;
      case 'boss_magma_beast':
        this.#enrage(m, 1.35, '熔岩暴走!');
        this.#flash(m.auraColor, 0.16);
        this.#spawnRing(m.x, m.y, 110, '#ffcb4c');
        this.#spawnBurst(m.x, m.y, m.auraColor, 18, 'spark');
        break;
      case 'boss_royal_guard':
        this.#grantShieldBuff(m, 0.25, 4, '铁壁护盾!');
        this.#summonGuards(m, ['shield', 'shield']);
        break;
      case 'boss_doom_troll':
        this.#enrage(m, 1.4, '灭城狂怒!');
        break;
      case 'boss_dragon':
        m.dragonPhase = m.bossPhase;
        if (m.dragonPhase === 1) {
          this.spawnMonster('bat', 90, BATTLE_TOP);
          this.spawnMonster('bat', 270, BATTLE_TOP);
        } else {
          this.spawnMonster('bat', 110, BATTLE_TOP);
          this.spawnMonster('goblin', 180, BATTLE_TOP);
          this.spawnMonster('bat', 250, BATTLE_TOP);
        }
        break;
      case 'boss_vampire':
        this.#blinkBoss(m, m.auraColor);
        this.#summonGuards(m, ['bat', 'bat', 'bat'], 26);
        break;
      case 'boss_lich':
        this.#bossCallout(m, '亡骸复苏!');
        this.#summonGuards(m, ['skeleton', 'shield']);
        break;
      case 'boss_iron_golem':
        this.#enrage(m, 1.25, '熔炉过载!');
        this.#spawnBurst(m.x, m.y, '#ff7c32', 16, 'spark');
        this.#summonGuards(m, ['shield', 'ram']);
        break;
      case 'boss_troll_king':
        this.#enrage(m, 1.22, '嗜血狂战!', '#ff365a');
        this.#summonGuards(m, ['ram', 'goblin']);
        break;
      case 'boss_inferno':
        this.#bossCallout(m, '熔岩新星!');
        this.#flash('#ff5a22', 0.16);
        this.#rangedAttack(m);
        this.#summonGuards(m, ['bat', 'ram']);
        break;
      case 'boss_frost_giant':
        this.#grantShieldBuff(m, 0.32, 4.5, '极寒冰甲!');
        this.#summonGuards(m, ['shield', 'skeleton']);
        break;
      case 'boss_abyss_lord':
        this.#bossCallout(m, '深渊裂隙!');
        this.#fireSpreadProjectiles(m, 3, 0.42);
        this.#summonGuards(m, ['bat', 'skeleton', 'ram'], 30);
        break;
      case 'boss_obsidian_knight':
        this.#enrage(m, 1.15, '黑曜方阵!');
        this.#summonGuards(m, ['shield', 'shield']);
        break;
      case 'boss_emperor_dragon':
        this.#enterEmperorPhase(m);
        break;
    }
  }

  #enterEmperorPhase(m) {
    if (m.bossPhase === 1) {
      this.#grantShieldBuff(m, 0.25, 4.5, '龙皇圣盾!');
      this.#summonGuards(m, ['bat', 'shield']);
    } else if (m.bossPhase === 2) {
      this.#flash('#ffd166', 0.2);
      this.#rangedAttack(m);
      this.#summonGuards(m, ['ram', 'skeleton']);
    } else {
      this.#enrage(m, 1.25, '终焉龙威!', '#ff4d6d');
      m.attackInterval = Math.max(1.35, m.attackInterval * 0.78);
      this.#flash('#ff4d6d', 0.22);
    }
  }

  #rangedAttack(m) {
    if (!m.isBoss) return this.#spawnEnemyProjectile(m);
    switch (m.projectileKind) {
      case 'bloodbolt': return this.#spawnEnemyProjectile(m, { lifestealOwnerId: m.id });
      case 'necrobolt': return this.#fireSpreadProjectiles(m, 2, 0.28);
      case 'meteor': return this.#fireSpreadProjectiles(m, 3, 0.42);
      case 'imperial_fire': return this.#fireSpreadProjectiles(m, m.bossPhase >= 2 ? 5 : 3, 0.58);
      default: this.#spawnEnemyProjectile(m);
    }
  }

  #fireSpreadProjectiles(m, count, spreadAngle, opts = {}) {
    // 分摊整数伤害时按累计值取整，保证整轮齐射的总伤害等于配置值。
    const share = m.wallDamage / count;
    for (let i = 0; i < count; i++) {
      const angleOffset = (i / (count - 1) - 0.5) * spreadAngle;
      const damage = Math.round((i + 1) * share) - Math.round(i * share);
      this.#spawnEnemyProjectile(m, { damageScale: damage / m.wallDamage, ...opts, angleOffset });
    }
  }

  #spawnEnemyProjectile(monster, opts = {}) {
    const kind = opts.kind || monster.projectileKind || 'bone';
    const cfg = PROJECTILES[kind];
    const speed = opts.speed ?? cfg.speed;
    const targetX = CROSSBOW_X + (opts.angleOffset == null ? (this.rng() - 0.5) * 80 : 0);
    const angle = Math.atan2(WALL_Y - monster.y, targetX - monster.x) + (opts.angleOffset || 0);
    this.enemyProjectiles.push({
      id: this.nextEntityId++, kind,
      x: monster.x, y: monster.y + monster.radius * 0.6,
      vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
      damage: Math.max(1, Math.round(monster.wallDamage * (opts.damageScale ?? 1))),
      radius: opts.radius ?? cfg.radius,
      lifestealOwnerId: opts.lifestealOwnerId,
    });
  }

  #updateEnemyProjectiles(dt) {
    const active = [];
    for (const p of this.enemyProjectiles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.y >= WALL_Y) {
        this.#damageWall(p.damage);
        this.#spawnBurst(p.x, WALL_Y, PROJECTILES[p.kind].color, 5);
        if (p.kind === 'bloodbolt') {
          const owner = this.monsters.find((m) => m.id === p.lifestealOwnerId && m.hp > 0 && m.type === 'boss_vampire');
          if (owner) {
            owner.hp = Math.min(owner.maxHp, owner.hp + Math.round(owner.maxHp * 0.025));
            this.#bossCallout(owner, '+吸血');
          }
        }
        continue;
      }
      if (p.x >= -20 && p.x <= LOGICAL_W + 20) {
        active.push(p);
      }
    }
    this.enemyProjectiles = active;
  }

  #damageWall(amount) {
    this.wallHp = Math.max(0, this.wallHp - amount);
    this.wallHitFlash = 0.16;
    this.screenShake = Math.max(this.screenShake, 0.12);
    this.onSfx('wallHit');
  }

  #onMonsterKilled(m) {
    if (this.scene === 'playing' && m.type === 'boss_grave_golem') {
      this.#summonGuards(m, ['skeleton', 'skeleton'], 26, 0);
    }
    this.kills += 1;
    this.score += m.score;
    this.runCoins += m.coins;
    this.#spawnBurst(m.x, m.y, m.isBoss ? '#ffd166' : '#a3b18a', m.isBoss ? 18 : 7);
    this.#addFloatingText(m.x, m.y, t(this.getLanguage(), 'coins', { n: m.coins }), '#ffd166');
    this.onSfx('coin');
  }

  #enterSettlement(isVictory) {
    this.victory = isVictory;
    this.scene = 'settlement';

    if (this.mode === 'stage' && isVictory) {
      const stageCfg = STAGES[this.stageId - 1];
      this.runCoins += stageCfg.clearRewardCoins;
      if (this.stageId > this.save.maxClearedStage) {
        this.save.maxClearedStage = this.stageId;
      }
      this.onSfx('victory');
      this.onHappyTime();
    }

    if (this.mode === 'endless') {
      const clearedWaves = isVictory || this.nextWaveTimer > 0 ? this.waveIndex + 1 : this.waveIndex;
      if (clearedWaves > this.save.endlessBestWave) {
        this.save.endlessBestWave = clearedWaves;
      }
      if (this.score > this.save.endlessBestScore) {
        this.save.endlessBestScore = this.score;
      }
    }

    this.save.coins += this.runCoins;
    this.onSave(this.save);
    this.onScoreSubmit({
      score: this.mode === 'endless' ? this.save.endlessBestScore : this.score,
      maxStage: this.save.maxClearedStage,
      endlessWave: this.save.endlessBestWave,
    });
  }

  #flash(color, alpha, life = 0.14) {
    this.screenFlash = { color, alpha, life, maxLife: life };
  }

  #zone(kind, x, y, radius, life) {
    if (this.spellZones.length >= 14) this.spellZones.shift();
    this.spellZones.push({ kind, x, y, radius, life, maxLife: life, seed: randomRange(0, Math.PI * 2) });
  }

  #particle(kind, x, y, color, life, props) {
    if (this.particles.length >= 150) this.particles.shift();
    this.particles.push({
      kind, x, y, color, life, maxLife: life, vx: 0, vy: 0, drag: 0, gravity: 0,
      rot: randomRange(0, Math.PI * 2), vrot: 0, sizeEnd: props.size, ...props,
    });
  }

  #smoke(x, y, ice, scale) {
    const color = ice ? 'rgba(170,230,255,0.52)' : 'rgba(43,32,39,0.64)';
    this.#particle('smoke', x, y, color, randomRange(0.65, 1.15) * scale, {
      vx: randomRange(-125, 125) * scale, vy: randomRange(-125, 54) * scale,
      drag: 2.6, gravity: ice ? -16 : -90, size: 9 * scale, sizeEnd: randomRange(24, 43) * scale,
    });
  }

  #spawnBurst(x, y, color, count, kind = 'dot') {
    const spark = kind === 'spark';
    const shard = kind === 'shard';
    for (let i = 0; i < count; i++) {
      const a = (i + randomRange(0, 1)) * Math.PI * 2 / count;
      const speed = spark ? randomRange(165, 390) : shard ? randomRange(95, 235) : randomRange(35, 125);
      this.#particle(kind, x, y, color, shard ? randomRange(0.55, 0.9) : randomRange(0.35, 0.6), {
        vx: Math.cos(a) * speed, vy: Math.sin(a) * speed - (shard ? 55 : 0),
        drag: spark ? 3 : 1, gravity: shard ? 320 : 95, vrot: randomRange(4, 12) * (i % 2 ? -1 : 1),
        size: shard ? randomRange(4, 9) : spark ? randomRange(1, 2.4) : randomRange(2, 4), sizeEnd: 0.5,
      });
    }
  }

  #spawnRing(x, y, maxRadius, color) {
    this.#particle('ring', x, y, color, 0.32, { size: 8, sizeEnd: maxRadius, radius: 8 });
  }

  #addFloatingText(x, y, text, color) {
    if (this.floatingTexts.length > 35) {
      this.floatingTexts.shift();
    }
    this.floatingTexts.push({
      x,
      y,
      text,
      color,
      life: 0.65,
      maxLife: 0.65,
    });
  }

  #updateEffects(dt) {
    for (const fx of this.attackEffects) fx.life -= dt;
    this.attackEffects = this.attackEffects.filter(fx => fx.life > 1e-9);
    this.screenFlash.life = Math.max(0, this.screenFlash.life - dt);
    for (const zone of this.spellZones) {
      const tick = Math.ceil(zone.life * 4);
      zone.life -= dt;
      if (zone.kind === 'scorch' && zone.life > 0 && tick !== Math.ceil(zone.life * 4)) {
        this.#smoke(zone.x + randomRange(-0.36, 0.36) * zone.radius, zone.y, false, 0.48);
      }
    }
    this.spellZones = this.spellZones.filter((zone) => zone.life > 1e-9);

    const nextParticles = [];
    for (const p of this.particles) {
      p.life -= dt;
      if (p.life <= 1e-9) continue;
      const damping = Math.exp(-p.drag * dt);
      p.vx *= damping;
      p.vy = p.vy * damping + p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vrot * dt;
      if (p.kind === 'ring') p.radius = p.sizeEnd - (p.sizeEnd - p.size) * (p.life / p.maxLife) ** 2;
      nextParticles.push(p);
    }
    this.particles = nextParticles;

    const nextTexts = [];
    for (const t of this.floatingTexts) {
      t.life -= dt;
      if (t.life <= 0) continue;
      t.y -= 24 * dt;
      nextTexts.push(t);
    }
    this.floatingTexts = nextTexts;
  }
}
