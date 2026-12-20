import { CHAPTER_MAPS, MAJOR_BOSS_IDS, MID_BOSS_IDS, MONSTER_TYPES, NEW_MONSTER_SCHEDULE } from './monsters.js';

/**
 * 主线 100 关波次配置与无尽模式波次生成器
 * @typedef {Object} SpawnGroup
 * @property {string} type
 * @property {number} count
 * @property {number} interval
 * @property {number} delay
 */

export const CHAPTERS = [
  '边塞初战', '幽林暗影', '骸骨荒野', '铁血要塞', '巨魔山谷',
  '烈焰峡谷', '永冻冰原', '深渊长廊', '黑曜王座', '终焉防线',
].map((name, i) => ({
  id: i + 1, name, title: `第${i + 1}章 · ${name}`, start: i * 10 + 1, end: (i + 1) * 10,
  mapKey: CHAPTER_MAPS[i],
}));

// 第一章手工编排，第 6 关起加入狼骑兵。
const firstChapter = [
  {
    id: 1,
    name: '边塞哨塔',
    clearRewardCoins: 30,
    hpScale: 0.9,
    speedScale: 0.72,
    waves: [
      [{ type: 'goblin', count: 6, interval: 1.25, delay: 0.3 }],
      [
        { type: 'goblin', count: 6, interval: 1.1, delay: 0.2 },
        { type: 'bat', count: 3, interval: 1.3, delay: 2.5 },
      ],
      [
        { type: 'goblin', count: 7, interval: 1.0, delay: 0.2 },
        { type: 'bat', count: 5, interval: 1.0, delay: 2.0 },
      ],
    ],
  },
  {
    id: 2,
    name: '暗影林道',
    clearRewardCoins: 40,
    hpScale: 1.0,
    speedScale: 0.80,
    waves: [
      [
        { type: 'goblin', count: 6, interval: 1.1, delay: 0.2 },
        { type: 'bat', count: 4, interval: 1.0, delay: 1.5 },
      ],
      [
        { type: 'bat', count: 7, interval: 0.85, delay: 0.2 },
        { type: 'skeleton', count: 2, interval: 2.2, delay: 2.2 },
      ],
      [
        { type: 'goblin', count: 8, interval: 0.95, delay: 0.2 },
        { type: 'skeleton', count: 3, interval: 1.8, delay: 1.8 },
      ],
    ],
  },
  {
    id: 3,
    name: '骸骨荒原',
    clearRewardCoins: 55,
    hpScale: 1.1,
    speedScale: 0.88,
    waves: [
      [
        { type: 'goblin', count: 7, interval: 0.95, delay: 0.2 },
        { type: 'skeleton', count: 3, interval: 1.8, delay: 1.6 },
      ],
      [
        { type: 'bat', count: 8, interval: 0.8, delay: 0.2 },
        { type: 'shield', count: 2, interval: 2.6, delay: 1.5 },
      ],
      [
        { type: 'goblin', count: 8, interval: 0.85, delay: 0.2 },
        { type: 'shield', count: 3, interval: 2.4, delay: 1.0 },
        { type: 'skeleton', count: 3, interval: 1.7, delay: 2.4 },
      ],
    ],
  },
  {
    id: 4,
    name: '铁盾隘口',
    clearRewardCoins: 70,
    hpScale: 1.25,
    speedScale: 0.94,
    waves: [
      [
        { type: 'shield', count: 4, interval: 2.0, delay: 0.3 },
        { type: 'goblin', count: 6, interval: 1.0, delay: 1.2 },
      ],
      [
        { type: 'ram', count: 3, interval: 2.1, delay: 0.4 },
        { type: 'bat', count: 8, interval: 0.75, delay: 1.5 },
      ],
      [
        { type: 'shield', count: 4, interval: 2.0, delay: 0.2 },
        { type: 'ram', count: 3, interval: 2.0, delay: 2.2 },
        { type: 'skeleton', count: 4, interval: 1.5, delay: 2.8 },
      ],
    ],
  },
  {
    id: 5,
    name: '巨魔兵临',
    bossType: 'boss_troll',
    clearRewardCoins: 110,
    hpScale: 1.35,
    speedScale: 0.98,
    waves: [
      [
        { type: 'goblin', count: 8, interval: 0.85, delay: 0.2 },
        { type: 'shield', count: 3, interval: 2.1, delay: 1.4 },
      ],
      [
        { type: 'ram', count: 4, interval: 1.8, delay: 0.3 },
        { type: 'skeleton', count: 4, interval: 1.4, delay: 1.6 },
        { type: 'bat', count: 6, interval: 0.8, delay: 2.5 },
      ],
      [
        { type: 'goblin', count: 6, interval: 0.9, delay: 0.2 },
        { type: 'boss_troll', count: 1, interval: 1.0, delay: 2.2 },
        { type: 'skeleton', count: 3, interval: 2.0, delay: 4.0 },
      ],
    ],
  },
  {
    id: 6,
    name: '赤炎峡谷',
    clearRewardCoins: 120,
    hpScale: 1.5,
    speedScale: 1.00,
    waves: [
      [
        { type: 'wolf_rider', count: 4, interval: 1.5, delay: 0.2 },
        { type: 'bat', count: 5, interval: 1.1, delay: 0.9 },
        { type: 'ram', count: 4, interval: 1.7, delay: 1.5 },
      ],
      [
        { type: 'shield', count: 5, interval: 1.8, delay: 0.2 },
        { type: 'skeleton', count: 5, interval: 1.3, delay: 1.2 },
      ],
      [
        { type: 'goblin', count: 6, interval: 1.1, delay: 0.2 },
        { type: 'wolf_rider', count: 4, interval: 1.5, delay: 1.1 },
        { type: 'ram', count: 4, interval: 1.6, delay: 1.8 },
        { type: 'shield', count: 4, interval: 1.9, delay: 2.6 },
      ],
    ],
  },
  {
    id: 7,
    name: '冰封要塞',
    clearRewardCoins: 140,
    hpScale: 1.68,
    speedScale: 1.04,
    waves: [
      [
        { type: 'shield', count: 5, interval: 1.7, delay: 0.2 },
        { type: 'bat', count: 5, interval: 1.2, delay: 1.0 },
        { type: 'wolf_rider', count: 3, interval: 1.6, delay: 2.2 },
      ],
      [
        { type: 'ram', count: 5, interval: 1.5, delay: 0.2 },
        { type: 'skeleton', count: 6, interval: 1.2, delay: 1.4 },
      ],
      [
        { type: 'wolf_rider', count: 5, interval: 1.5, delay: 0.2 },
        { type: 'goblin', count: 7, interval: 1.0, delay: 1.0 },
        { type: 'shield', count: 5, interval: 1.7, delay: 1.5 },
        { type: 'ram', count: 4, interval: 1.7, delay: 3.0 },
      ],
    ],
  },
  {
    id: 8,
    name: '幽冥长廊',
    clearRewardCoins: 165,
    hpScale: 1.88,
    speedScale: 1.07,
    waves: [
      [
        { type: 'skeleton', count: 7, interval: 1.1, delay: 0.2 },
        { type: 'shield', count: 5, interval: 1.7, delay: 0.8 },
      ],
      [
        { type: 'bat', count: 7, interval: 0.95, delay: 0.2 },
        { type: 'wolf_rider', count: 4, interval: 1.45, delay: 1.6 },
        { type: 'ram', count: 6, interval: 1.4, delay: 1.2 },
      ],
      [
        { type: 'wolf_rider', count: 6, interval: 1.2, delay: 0.2 },
        { type: 'goblin', count: 6, interval: 1.0, delay: 1.4 },
        { type: 'shield', count: 6, interval: 1.5, delay: 1.4 },
        { type: 'skeleton', count: 5, interval: 1.3, delay: 2.5 },
      ],
    ],
  },
  {
    id: 9,
    name: '黑曜防线',
    clearRewardCoins: 195,
    hpScale: 2.1,
    speedScale: 1.10,
    waves: [
      [
        { type: 'ram', count: 6, interval: 1.35, delay: 0.2 },
        { type: 'shield', count: 6, interval: 1.55, delay: 0.9 },
      ],
      [
        { type: 'wolf_rider', count: 5, interval: 1.3, delay: 0.2 },
        { type: 'bat', count: 7, interval: 0.95, delay: 1.2 },
        { type: 'skeleton', count: 7, interval: 1.1, delay: 1.0 },
      ],
      [
        { type: 'goblin', count: 8, interval: 0.9, delay: 0.2 },
        { type: 'wolf_rider', count: 6, interval: 1.2, delay: 1.1 },
        { type: 'ram', count: 6, interval: 1.35, delay: 1.5 },
        { type: 'shield', count: 6, interval: 1.5, delay: 2.4 },
      ],
    ],
  },
  {
    id: 10,
    name: '魔龙降临',
    bossType: 'boss_dragon',
    clearRewardCoins: 260,
    hpScale: 2.35,
    speedScale: 1.12,
    waves: [
      [
        { type: 'wolf_rider', count: 7, interval: 1.0, delay: 0.2 },
        { type: 'goblin', count: 5, interval: 1.3, delay: 1.4 },
        { type: 'shield', count: 6, interval: 1.5, delay: 1.0 },
        { type: 'skeleton', count: 5, interval: 1.3, delay: 1.8 },
      ],
      [
        { type: 'bat', count: 14, interval: 0.52, delay: 0.2 },
        { type: 'ram', count: 7, interval: 1.3, delay: 1.2 },
        { type: 'shield', count: 5, interval: 1.6, delay: 2.2 },
      ],
      [
        { type: 'shield', count: 4, interval: 1.8, delay: 0.2 },
        { type: 'boss_dragon', count: 1, interval: 1.0, delay: 2.0 },
        { type: 'bat', count: 4, interval: 2.2, delay: 4.5 },
        { type: 'wolf_rider', count: 4, interval: 2.2, delay: 5.6 },
      ],
    ],
  },
];

const stageNames = [
  '雾松小径 夜鸦枝头 蛛网古桥 枯井低语 食人树穴 萤火深潭 毒藤回廊 迷踪猎场 月蚀祭坛 黑翼蔽月',
  '风蚀墓碑 断矛沙丘 尸灯古道 白骨驿站 掘墓巨魔 残旗葬场 哀嚎石窟 亡者列阵 枯骨圣坛 龙冢惊魂',
  '锈门吊桥 箭楼残火 重甲岗哨 断刃营垒 破门铁拳 烽烟栈道 血色校场 熔铁工坊 碎盾内城 铁翼围城',
  '巨足河滩 山岩哨所 鼓声裂谷 伏石崖口 岩肤酋长 兽骨营地 崩山索桥 巨石王庭 裂地战鼓 龙驭群魔',
  '流火石径 硫烟泉眼 焦土断桥 灰烬哨塔 熔岩暴君 火雨栈道 赤焰深井 沸腾之河 焚城烽台 炎龙出渊',
  '霜风渡口 冰棱林海 雪盲长坡 寒川裂隙 冰锤领主 冻湖沉钟 雪崩隘道 极光冰堡 永夜冰冠 霜龙破封',
  '沉降石阶 幽灯长廊 无声钟室 暗潮甬道 噬魂狱卒 深井回声 虚空吊桥 失落圣殿 冥河尽头 渊龙苏醒',
  '黑晶门廊 乌金塔楼 镜影大厅 暗卫列阵 王座守卫 断冠密道 星陨祭室 黑曜禁军 黯日穹顶 龙王夺座',
  '末日警钟 残阳孤垒 裂空烽烟 最后粮道 灭城巨魔 万军压境 焚天箭楼 孤城绝壁 黎明前夜 终焉魔龙皇',
].map((row) => row.split(' '));

const hpAnchors = [[10, 2.35], [25, 4.8], [50, 11.5], [75, 23], [100, 42]];

function campaignHp(id) {
  const i = hpAnchors.findIndex(([end]) => id <= end);
  const [start, low] = hpAnchors[i - 1];
  const [end, high] = hpAnchors[i];
  return Number((low + (high - low) * (id - start) / (end - start)).toFixed(3));
}

const debutByStage = new Map(NEW_MONSTER_SCHEDULE.map(({ stage, type }) => [stage, type]));

// 本章新敌轮流领队，侧翼和后援只选此前已登场的兵种。
const chapterPools = {
  2: { flankers: ['bat', 'goblin'], support: ['ram'] },
  3: { flankers: ['skeleton'], support: ['shield'] },
  4: { flankers: ['skeleton'], support: ['shield', 'ram'] },
  5: { flankers: ['wolf_rider', 'goblin'], support: ['ram'] },
  6: { flankers: ['bat'], support: ['siege_sapper'] },
  7: { flankers: ['stone_thrower'], support: ['shield'] },
  8: { flankers: ['bone_mage'], support: ['ghoul'] },
  9: { flankers: ['abyss_stalker'], support: ['magma_knight'] },
  10: { flankers: ['crimson_warlock'], support: ['obsidian_lancer', 'ice_golem'], lateSupport: ['abyss_stalker'] },
};

// 按普通箭需要打掉的等效生命值缩减重装小队，保持首尾出场时间不变。
function campaignGroup(type, baseCount, interval, delay, hpPerUnit) {
  const { hp, shieldReduction = 0 } = MONSTER_TYPES[type];
  const effectiveHp = hp / (1 - shieldReduction);
  const count = Math.max(2, Math.round(baseCount * Math.min(1, hpPerUnit / effectiveHp)));
  return { type, count, interval: interval * (baseCount - 1) / (count - 1), delay };
}

function campaignWaves(id, bossType) {
  const count = id <= 20 ? 3 : id <= 50 ? 4 : id <= 85 ? 5 : 6;
  const chapter = CHAPTERS[Math.floor((id - 1) / 10)];
  const pool = chapterPools[chapter.id];
  const opener = debutByStage.get(chapter.start);
  const second = id >= chapter.start + 5 ? debutByStage.get(chapter.start + 5) : null;
  const support = second && pool.lateSupport ? pool.lateSupport : pool.support;
  const tier = Math.floor((id - 11) / 20);
  return Array.from({ length: count }, (_, i) => {
    const last = i === count - 1;
    const rotate = (id + i) % 3;
    const flankIndex = id + (second ? Math.floor(i / 2) : i);
    const flanker = pool.flankers[flankIndex % pool.flankers.length];
    // 首波由最新兵种领队，后续波次穿插侧翼突袭和两支新兵种的合击。
    let lead = second || opener;
    let flank = flanker;
    if (second && i % 2 === 1) {
      lead = opener;
      flank = second;
    } else if (i > 0 && rotate === 0) {
      [lead, flank] = [flank, lead];
    }
    const groups = [
      campaignGroup(lead, 10 + tier + i, 0.85 - tier * 0.04, 0.2, 40),
      campaignGroup(flank, 5 + tier, 1.35, 1.6, 40),
      campaignGroup(support[(id + i) % support.length], 5 + tier, 1.8, 2.4, 95),
    ];
    if (last && bossType) {
      groups.push({ type: bossType, count: 1, interval: 1, delay: 2 });
      if ([50, 75, 95, 100].includes(id)) {
        groups.push({ type: 'shield', count: 4 + tier, interval: 1.5, delay: 5 });
      }
      if (id === 100) groups.push({ type: 'boss_doom_troll', count: 1, interval: 1, delay: 4.5 });
    }
    return groups;
  });
}

export const STAGES = Array.from({ length: 100 }, (_, index) => {
  const id = index + 1;
  const chapter = CHAPTERS[Math.floor(index / 10)];
  const meta = {
    chapter: chapter.id, chapterName: chapter.name, mapKey: chapter.mapKey,
    newMonsterType: debutByStage.get(id) ?? null,
  };
  if (id <= 10) return { ...meta, coinScale: 1, bossType: null, ...firstChapter[index] };

  const bossType = id % 10 === 0 ? MAJOR_BOSS_IDS[chapter.id - 1]
    : id % 5 === 0 ? MID_BOSS_IDS[chapter.id - 1] : null;
  const progress = (id - 10) / 90;
  return {
    id, ...meta,
    name: stageNames[chapter.id - 2][index % 10],
    bossType,
    clearRewardCoins: Math.round(260 + 1540 * progress ** 1.2),
    hpScale: campaignHp(id),
    speedScale: Number((1.12 + 0.33 * progress).toFixed(4)),
    coinScale: Number((1.05 + 2.75 * (id - 11) / 89).toFixed(3)),
    waves: campaignWaves(id, bossType),
  };
});

/**
 * 无尽模式动态波次生成
 * @param {number} waveNumber 从 1 开始
 * @returns {{ mapKey: string, hpScale: number, speedScale: number, groups: SpawnGroup[], bossType: string|null }}
 */
export function generateEndlessWave(waveNumber) {
  const n = Math.max(1, waveNumber);
  const mapKey = CHAPTER_MAPS[Math.floor((n - 1) / 10) % CHAPTER_MAPS.length];
  const hpScale = Number((1 + (n - 1) * 0.24).toFixed(2));
  const groups = [
    { type: 'goblin', count: 5 + Math.min(14, n), interval: Math.max(0.45, 1.05 - n * 0.03), delay: 0.2 },
    { type: 'bat', count: 3 + Math.min(12, Math.floor(n * 0.8)), interval: Math.max(0.45, 0.95 - n * 0.025), delay: 1.1 },
  ];

  if (n >= 2) {
    groups.push({ type: 'skeleton', count: 2 + Math.min(8, Math.floor(n * 0.5)), interval: 1.4, delay: 1.8 });
  }
  if (n >= 3) {
    groups.push({ type: 'shield', count: 2 + Math.min(7, Math.floor(n * 0.45)), interval: 1.75, delay: 2.2 });
  }
  if (n >= 4) {
    groups.push({ type: 'ram', count: 2 + Math.min(7, Math.floor(n * 0.45)), interval: 1.6, delay: 2.6 });
  }

  // 最新兵种固定出场，其余已解锁兵种轮换，避免波次越高队伍数越多。
  const unlocked = NEW_MONSTER_SCHEDULE.filter(({ stage }) => n >= Math.max(5, stage - 2));
  const latest = unlocked.pop();
  if (latest) {
    groups.push({ type: latest.type, count: 3 + Math.min(4, Math.floor(n / 20)), interval: 1.6, delay: 0.6 });
  }
  if (unlocked.length) {
    groups.push({ type: unlocked[n % unlocked.length].type, count: 3, interval: 1.8, delay: 3.6 });
  }

  let bossType = null;
  if (n % 5 === 0) {
    bossType = n % 10 === 0
      ? MAJOR_BOSS_IDS[(Math.floor(n / 10) - 1) % MAJOR_BOSS_IDS.length]
      : MID_BOSS_IDS[Math.floor((n - 5) / 10) % MID_BOSS_IDS.length];
    groups.push({ type: bossType, count: 1, interval: 1.0, delay: 3.0 });
  }

  const speedScale = Number(Math.min(1.3, 0.92 + (n - 1) * 0.02).toFixed(2));
  return { mapKey, hpScale, speedScale, groups, bossType };
}
