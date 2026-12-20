import { ARMORY_UPGRADES } from '../config/upgrades.js';
import { platform } from './platform.js';

const SAVE_KEY = 'crossbow_wall_defense_save_v3';

/**
 * 创建默认持久化存档
 */
export function createDefaultSave() {
  return {
    version: 3,
    coins: 0,
    maxClearedStage: 0,
    endlessBestWave: 0,
    endlessBestScore: 0,
    upgrades: {
      damage: 1,
      fireRate: 1,
      critChance: 1,
      wallHp: 1,
      skillCooldown: 1,
      iceLevel: 0,
      fireLevel: 0,
      pierceLevel: 0,
    },
    settings: {
      controlMode: 'touch', // 'touch' | 'retro'
      muted: false,
      language: 'auto',
    },
  };
}

/**
 * 与默认结构深度合并，防止版本字段缺失导致异常
 * @param {Partial<ReturnType<typeof createDefaultSave>> | null | undefined} raw
 */
export function normalizeSave(raw) {
  const base = createDefaultSave();
  if (!raw || typeof raw !== 'object') return base;
  const upgrades = base.upgrades;
  for (const { key, minLevel, maxLevel } of ARMORY_UPGRADES) {
    const lv = Number(raw.upgrades?.[key]);
    if (Number.isFinite(lv)) upgrades[key] = Math.max(minLevel, Math.min(maxLevel, Math.floor(lv)));
  }
  return {
    ...base,
    ...raw,
    version: base.version,
    coins: Math.max(0, Number(raw.coins) || 0),
    maxClearedStage: Math.max(0, Number(raw.maxClearedStage) || 0),
    endlessBestWave: Math.max(0, Number(raw.endlessBestWave) || 0),
    endlessBestScore: Math.max(0, Number(raw.endlessBestScore) || 0),
    upgrades,
    settings: {
      ...base.settings,
      ...(raw.settings && typeof raw.settings === 'object' ? raw.settings : {}),
      language: ['auto', 'zh', 'en'].includes(raw.settings?.language)
        ? raw.settings.language : base.settings.language,
    },
  };
}

export function loadSave() {
  return normalizeSave(platform.getStorage(SAVE_KEY, null));
}

export function saveProgress(saveData) {
  platform.setStorage(SAVE_KEY, normalizeSave(saveData));
}
