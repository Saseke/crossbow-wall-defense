import { fireStats, iceStats, pierceStats } from './arrows.js';

// 属性预览与实战共用同一条成长曲线。
export const fireRatePercent = (lv) => (lv - 1) * 8;
export const critPercent = (lv) => 5 + (lv - 1) * 6;
export const hastePercent = (lv) => (lv - 1) * 5;
export const damageScale = (lv) => 1 + (lv - 1) * 0.16 + Math.max(0, lv - 10) ** 1.35 * 0.18;
export const wallHealth = (lv) => 120 + (lv - 1) * 35 + Math.max(0, lv - 10) * 55;
export const critMultiplier = (lv) => (18 + Math.max(0, Math.min(10, lv) - 5)) / 10;

/**
 * 兵工厂永久升级项。卡片与旧接口共用同一个等级描述。
 */
function upgrade(item) {
  const { maxLevel, unlockDescription } = item;
  const describeCurrent = (lv) => lv === 0 && unlockDescription
    ? '未解锁 · 进阶后手动释放'
    : item.describeCurrent(lv);
  return {
    minLevel: 1,
    ...item,
    describeCurrent,
    describe: describeCurrent,
    describeNext: (lv) => {
      if (lv === 0 && unlockDescription) return unlockDescription;
      return lv >= maxLevel ? '已满级' : describeCurrent(lv + 1);
    },
  };
}

export const ARMORY_UPGRADES = [
  {
    category: 'turret', key: 'damage', name: '重弩威力', icon: 'sword',
    maxLevel: 30, baseCost: 80, costGrowth: 1.65,
    describeCurrent: (lv) => `基础伤害 +${Math.round((damageScale(lv) - 1) * 100)}%`,
  },
  {
    category: 'turret', key: 'fireRate', name: '机械连弩', icon: 'rapid',
    maxLevel: 20, baseCost: 95, costGrowth: 1.68,
    describeCurrent: (lv) => `射速 +${fireRatePercent(lv)}%`,
  },
  {
    category: 'turret', key: 'critChance', name: '致命弱点', icon: 'crit',
    maxLevel: 10, baseCost: 140, costGrowth: 1.85,
    describeCurrent: (lv) => `暴击率 ${critPercent(lv)}% · ${critMultiplier(lv)} 倍伤害`,
  },
  {
    category: 'turret', key: 'wallHp', name: '城墙加固', icon: 'shield',
    maxLevel: 30, baseCost: 75, costGrowth: 1.60,
    describeCurrent: (lv) => `城墙耐久 ${wallHealth(lv)}`,
  },
  {
    category: 'arrows', key: 'iceLevel', name: '寒冰术', icon: 'snowflake',
    minLevel: 0, maxLevel: 20, unlockCost: 180, baseCost: 120, costGrowth: 1.72,
    unlockDescription: '寒冰术 · 冻结减速 · 6.5s',
    describeCurrent: (lv) => {
      const s = iceStats(lv);
      return `减速${Math.round(s.iceSlowFactor * 100)}% 半径${s.iceSplashRadius} 冻${s.iceFreezeDuration.toFixed(1)}s CD${s.iceCooldown}s`;
    },
  },
  {
    category: 'arrows', key: 'fireLevel', name: '火球术', icon: 'flame',
    minLevel: 0, maxLevel: 20, unlockCost: 320, baseCost: 150, costGrowth: 1.72,
    unlockDescription: '火球术 · 爆炸灼烧 · 8.5s',
    describeCurrent: (lv) => {
      const s = fireStats(lv);
      return `半径${Math.round(s.fireSplashRadius)} 灼烧${Math.round(s.fireBurnMul * 100)}%/秒 CD${s.fireCooldown.toFixed(1)}s`;
    },
  },
  {
    category: 'arrows', key: 'pierceLevel', name: '雷电术', icon: 'lightning',
    minLevel: 0, maxLevel: 20, unlockCost: 520, baseCost: 190, costGrowth: 1.75,
    unlockDescription: '雷电术 · 落雷连锁 · 7.5s',
    describeCurrent: (lv) => {
      const s = pierceStats(lv);
      return `伤害+${Math.round((s.pierceBonusMul - 1) * 100)}% 连锁${s.lightningChainCount} CD${Number(s.pierceCooldown.toFixed(2))}s`;
    },
  },
  {
    category: 'arrows', key: 'skillCooldown', name: '元素蓄能', icon: 'quiver',
    minLevel: 1, maxLevel: 10, baseCost: 160, costGrowth: 1.78,
    describeCurrent: (lv) => `全部元素技能冷却缩短 ${hastePercent(lv)}%`,
  },
].map(upgrade);

/**
 * 计算兵工厂某一项的下一级花费
 * @param {typeof ARMORY_UPGRADES[number]} item
 * @param {number} currentLevel
 * @returns {number}
 */
export function getUpgradeCost(item, currentLevel) {
  if (currentLevel === 0) return item.unlockCost;
  if (currentLevel >= item.maxLevel) return Infinity;
  const cost = Math.round(item.baseCost * item.costGrowth ** (Math.min(currentLevel, 10) - 1));
  return currentLevel <= 10 ? cost : Math.round(cost * 1.06 ** (currentLevel - 10));
}
