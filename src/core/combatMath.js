import { critMultiplier, damageScale, wallHealth } from '../config/upgrades.js';
import { fireStats, iceStats, pierceStats } from '../config/arrows.js';
import {
  CROSSBOW_X,
  CROSSBOW_Y,
  MAX_AIM_ANGLE,
  MIN_AIM_ANGLE,
} from '../config/constants.js';

/**
 * 战斗属性仅取自兵工厂存档，第二个参数仅为兼容旧调用保留。
 */
export function computePlayerStats(save, activePerks = {}) {
  const up = save?.upgrades || {};
  const bonus = (key) => Math.max(0, (up[key] || 1) - 1);
  const { iceLevel = 0, fireLevel = 0, pierceLevel = 0 } = up;
  const ice = iceStats(iceLevel);
  const fire = fireStats(fireLevel);
  const pierce = pierceStats(pierceLevel);
  const cdFactor = 1 - Math.min(9, bonus('skillCooldown')) * 0.05;
  const cooldown = (seconds) => Math.max(2, seconds * cdFactor);

  return {
    damage: 18 * damageScale(1 + bonus('damage')),
    fireRate: 2.2 * (1 + bonus('fireRate') * 0.08),
    maxWallHp: wallHealth(1 + bonus('wallHp')),
    critChance: (5 + Math.min(9, bonus('critChance')) * 6) / 100,
    critMultiplier: critMultiplier(1 + bonus('critChance')),
    iceUnlocked: iceLevel > 0,
    fireUnlocked: fireLevel > 0,
    pierceUnlocked: pierceLevel > 0,
    ...ice,
    ...fire,
    ...pierce,
    iceCooldown: cooldown(ice.iceCooldown),
    fireCooldown: cooldown(fire.fireCooldown),
    pierceCooldown: cooldown(pierce.pierceCooldown),
  };
}

/**
 * 限制弓弩瞄准角度在有效扇区内
 * @param {number} angle
 * @returns {number}
 */
export function clampAimAngle(angle) {
  if (Number.isNaN(angle)) return -Math.PI / 2;
  // 处理落在下半圆的角度，映射到最近边界
  let normalized = angle;
  if (normalized > Math.PI / 2) normalized -= Math.PI * 2;
  if (normalized < MIN_AIM_ANGLE) return MIN_AIM_ANGLE;
  if (normalized > MAX_AIM_ANGLE) return MAX_AIM_ANGLE;
  return normalized;
}

/**
 * 从目标坐标计算重弩瞄准角度
 * @param {number} targetX
 * @param {number} targetY
 * @param {number} [originX]
 * @param {number} [originY]
 */
export function angleFromPoint(targetX, targetY, originX = CROSSBOW_X, originY = CROSSBOW_Y) {
  const dy = Math.min(-18, targetY - originY);
  const dx = targetX - originX;
  return clampAimAngle(Math.atan2(dy, dx));
}

/**
 * 判断点是否在矩形区域内
 * @param {number} x
 * @param {number} y
 * @param {{ x:number, y:number, w:number, h:number } | null | undefined} rect
 */
export function pointInRect(x, y, rect) {
  if (!rect) return false;
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}
