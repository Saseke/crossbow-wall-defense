/**
 * 普通箭与三种元素技能配置
 * @typedef {Object} ArrowConfig
 * @property {string} id
 * @property {string} name
 * @property {string} shortLabel
 * @property {string} color
 * @property {string} trailColor
 * @property {number} cooldown
 * @property {number} damageMul
 * @property {'bolt'|'spell_orb'|'spell_strike'} kind
 * @property {number} [speed]
 * @property {number} [radius]
 * @property {number} [slowFactor]
 * @property {number} [slowDuration]
 * @property {number} [freezeDuration]
 * @property {number} [splashRadius]
 * @property {number} [splashMul]
 * @property {number} [burnDpsMul]
 * @property {number} [burnDuration]
 * @property {boolean} [ignoresShield]
 * @property {number} [chainCount]
 * @property {number} [chainRadius]
 * @property {number} [chainMul]
 */

/** @type {Record<string, ArrowConfig>} */
export const ARROW_TYPES = {
  normal: {
    id: 'normal',
    kind: 'bolt',
    name: '普通箭',
    shortLabel: '普通',
    color: '#e5c17b',
    trailColor: 'rgba(229, 193, 123, 0.45)',
    cooldown: 0,
    damageMul: 1.0,
    speed: 460,
  },
  ice: {
    id: 'ice',
    name: '寒冰术',
    shortLabel: '寒冰',
    kind: 'spell_orb',
    color: '#5ed3ff',
    trailColor: 'rgba(94, 211, 255, 0.55)',
    cooldown: 6.5,
    damageMul: 1.55,
    speed: 330,
    radius: 13,
    slowFactor: 0.52,
    slowDuration: 3.8,
    splashRadius: 68,
    splashMul: 0.7,
    freezeDuration: 1.8,
  },
  fire: {
    id: 'fire',
    name: '火球术',
    shortLabel: '火球',
    kind: 'spell_orb',
    color: '#ff6b35',
    trailColor: 'rgba(255, 107, 53, 0.6)',
    cooldown: 8.5,
    damageMul: 2.1,
    speed: 310,
    radius: 15,
    splashRadius: 76,
    splashMul: 0.82,
    burnDpsMul: 0.50,
    burnDuration: 3.8,
  },
  pierce: {
    id: 'pierce',
    name: '雷电术',
    shortLabel: '雷电',
    kind: 'spell_strike',
    color: '#c77dff',
    trailColor: 'rgba(199, 125, 255, 0.65)',
    cooldown: 7.5,
    damageMul: 2.35,
    ignoresShield: true,
    chainCount: 3,
    chainRadius: 95,
    chainMul: 0.62,
  },
};

export const SKILL_ARROW_ORDER = ['ice', 'fire', 'pierce'];
export const ARROW_ORDER = ['normal', ...SKILL_ARROW_ORDER];

// 兵工厂展示单项属性，战斗时再叠加元素蓄能。
export function iceStats(level) {
  const n = Math.max(0, level - 1);
  const cfg = ARROW_TYPES.ice;
  return {
    iceSlowFactor: Math.min(0.8, cfg.slowFactor + n * 0.03),
    iceSlowDuration: cfg.slowDuration,
    iceSplashRadius: cfg.splashRadius + n * 6,
    iceFreezeDuration: cfg.freezeDuration + n * 0.1,
    iceCooldown: Math.max(3.5, cfg.cooldown - n * 0.25),
  };
}

export function fireStats(level) {
  const n = Math.max(0, level - 1);
  const cfg = ARROW_TYPES.fire;
  return {
    fireSplashRadius: cfg.splashRadius * (1 + n * 0.06),
    fireBurnMul: cfg.burnDpsMul * (1 + n * 0.14),
    fireCooldown: Math.max(4.8, cfg.cooldown - n * 0.3),
  };
}

export function pierceStats(level) {
  const n = Math.max(0, level - 1);
  const cfg = ARROW_TYPES.pierce;
  return {
    pierceBonusMul: 1 + n * 0.12,
    lightningChainCount: cfg.chainCount + Math.floor(n / 3),
    lightningChainRadius: cfg.chainRadius,
    pierceCooldown: Math.max(4.2, cfg.cooldown - n * 0.28),
  };
}
