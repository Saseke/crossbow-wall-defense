/**
 * 怪物配置谱系
 * @typedef {Object} MonsterConfig
 * @property {string} id
 * @property {string} name
 * @property {number} hp
 * @property {number} speed
 * @property {number} wallDamage
 * @property {number} attackInterval
 * @property {number} radius
 * @property {number} coins
 * @property {number} score
 * @property {number} [shieldReduction]
 * @property {number} [weaveAmp]
 * @property {number} [weaveFreq]
 * @property {'scurry'|'gallop'|'crawl'|'march'|'heavy_march'|'glide_fly'} [gait]
 * @property {'slash'|'smash'|'ram'|'bite'|'ranged_cast'} [weaponStyle]
 * @property {string} [swingColor]
 * @property {'melee'|'ranged'} [combatRole]
 * @property {number} [rangedStopY]
 * @property {boolean} [isBoss]
 * @property {'mid'|'major'} [bossTier]
 * @property {string} [bossTitle]
 * @property {string} [auraColor]
 * @property {boolean} [flying]
 * @property {boolean} [patrol]
 * @property {string} [projectileKind]
 * @property {number[]} [phaseThresholds]
 * @property {boolean} [phaseOnEqual]
 * @property {number} [regenRate]
 * @property {number} [regenInterval]
 * @property {number} [burnResist]
 * @property {number} [freezeResist]
 * @property {number} [abilityInterval]
 * @property {number} [firstSummonDelay]
 * @property {number} [summonInterval]
 * @property {string[]} [summons]
 */

export const CHAPTER_MAPS = [
  'bg_battlefield', 'bg_chapter_2', 'bg_chapter_3', 'bg_chapter_4', 'bg_chapter_5',
  'bg_chapter_6', 'bg_chapter_7', 'bg_chapter_8', 'bg_chapter_9', 'bg_chapter_10',
];

export const NEW_MONSTER_SCHEDULE = [
  { stage: 6, type: 'wolf_rider' },
  { stage: 11, type: 'venom_spider' },
  { stage: 16, type: 'dark_archer' },
  { stage: 21, type: 'ghoul' },
  { stage: 26, type: 'bone_mage' },
  { stage: 31, type: 'iron_hound' },
  { stage: 36, type: 'siege_sapper' },
  { stage: 41, type: 'troll_axeman' },
  { stage: 46, type: 'stone_thrower' },
  { stage: 51, type: 'ember_imp' },
  { stage: 56, type: 'magma_knight' },
  { stage: 61, type: 'frost_wolf' },
  { stage: 66, type: 'ice_golem' },
  { stage: 71, type: 'void_wisp' },
  { stage: 76, type: 'abyss_stalker' },
  { stage: 81, type: 'obsidian_lancer' },
  { stage: 86, type: 'crimson_warlock' },
  { stage: 91, type: 'drake_wyvern' },
  { stage: 96, type: 'doom_crusader' },
];

export const MID_BOSS_IDS = [
  'boss_troll', 'boss_treant', 'boss_grave_golem', 'boss_siege_ogre', 'boss_rock_chief',
  'boss_magma_beast', 'boss_frost_hammer', 'boss_soul_warden', 'boss_royal_guard', 'boss_doom_troll',
];

export const MAJOR_BOSS_IDS = [
  'boss_dragon', 'boss_vampire', 'boss_lich', 'boss_iron_golem', 'boss_troll_king',
  'boss_inferno', 'boss_frost_giant', 'boss_abyss_lord', 'boss_obsidian_knight', 'boss_emperor_dragon',
];

function boss(id, config) {
  const chapter = MAJOR_BOSS_IDS.indexOf(id) + 1;
  return {
    id, isBoss: true, bossTier: chapter ? 'major' : 'mid',
    bossTitle: chapter ? `第${chapter}章领主` : '',
    combatRole: 'melee', flying: false, patrol: false, projectileKind: null,
    phaseThresholds: chapter ? [0.65, 0.35] : null, phaseOnEqual: Boolean(chapter),
    ...config,
  };
}

/** @type {Record<string, MonsterConfig>} */
const chapterRegulars = {
  wolf_rider: {
    gait: 'gallop', weaponStyle: 'slash', swingColor: '#d8e2dc',
    id: 'wolf_rider', name: '狼骑兵', hp: 40, speed: 44, wallDamage: 10, attackInterval: 1.1,
    radius: 14, coins: 5, score: 35, weaveAmp: 12, weaveFreq: 2.4,
  },
  venom_spider: {
    gait: 'crawl', weaponStyle: 'bite', swingColor: '#84cc16',
    id: 'venom_spider', name: '剧毒蜘蛛', hp: 34, speed: 42, wallDamage: 9, attackInterval: 1.1,
    radius: 13, coins: 5, score: 35, weaveAmp: 30, weaveFreq: 3.8,
  },
  dark_archer: {
    gait: 'march', weaponStyle: 'ranged_cast', swingColor: '#b7c8a8',
    id: 'dark_archer', name: '暗林游侠', hp: 38, speed: 28, wallDamage: 9, attackInterval: 2.2,
    radius: 13, coins: 6, score: 40, rangedStopY: 295, projectileKind: 'bone',
  },
  ghoul: {
    gait: 'crawl', weaponStyle: 'bite', swingColor: '#7ae582',
    id: 'ghoul', name: '食尸鬼', hp: 58, speed: 35, wallDamage: 11, attackInterval: 1.15,
    radius: 13, coins: 6, score: 42, regenRate: 0.018, regenInterval: 2.0,
  },
  bone_mage: {
    gait: 'march', weaponStyle: 'ranged_cast', swingColor: '#4ce896',
    id: 'bone_mage', name: '亡骨术士', hp: 44, speed: 24, wallDamage: 11, attackInterval: 2.5,
    radius: 13, coins: 7, score: 48, rangedStopY: 280, projectileKind: 'necrobolt',
  },
  iron_hound: {
    gait: 'gallop', weaponStyle: 'bite', swingColor: '#94a3b8',
    id: 'iron_hound', name: '发条猎犬', hp: 62, speed: 40, wallDamage: 12, attackInterval: 1.2,
    radius: 14, coins: 7, score: 50, shieldReduction: 0.25,
  },
  siege_sapper: {
    gait: 'scurry', weaponStyle: 'ram', swingColor: '#ff9233',
    id: 'siege_sapper', name: '爆破工兵', hp: 48, speed: 36, wallDamage: 32, attackInterval: 1.5,
    radius: 14, coins: 8, score: 55,
  },
  troll_axeman: {
    gait: 'heavy_march', weaponStyle: 'slash', swingColor: '#7ec850',
    id: 'troll_axeman', name: '巨魔斧手', hp: 105, speed: 23, wallDamage: 16, attackInterval: 1.45,
    radius: 15, coins: 8, score: 58, regenRate: 0.02, regenInterval: 2.2,
  },
  stone_thrower: {
    gait: 'heavy_march', weaponStyle: 'ranged_cast', swingColor: '#c29b6c',
    id: 'stone_thrower', name: '巨岩投石手', hp: 88, speed: 20, wallDamage: 15, attackInterval: 2.7,
    radius: 15, coins: 8, score: 60, rangedStopY: 300, projectileKind: 'boulder',
  },
  ember_imp: {
    gait: 'glide_fly', weaponStyle: 'bite', swingColor: '#ff6b35',
    id: 'ember_imp', name: '烈焰小鬼', hp: 38, speed: 46, wallDamage: 10, attackInterval: 1.1,
    radius: 12, coins: 7, score: 52, flying: true, weaveAmp: 22, weaveFreq: 3.6, burnResist: 0.5,
  },
  magma_knight: {
    gait: 'heavy_march', weaponStyle: 'smash', swingColor: '#ff7034',
    id: 'magma_knight', name: '熔核重骑', hp: 115, speed: 20, wallDamage: 18, attackInterval: 1.5,
    radius: 15, coins: 9, score: 65, shieldReduction: 0.35, burnResist: 0.5,
  },
  frost_wolf: {
    gait: 'gallop', weaponStyle: 'bite', swingColor: '#7ce8ff',
    id: 'frost_wolf', name: '寒霜巨狼', hp: 54, speed: 48, wallDamage: 13, attackInterval: 1.1,
    radius: 14, coins: 8, score: 60, freezeResist: 0.45, weaveAmp: 14, weaveFreq: 2.8,
  },
  ice_golem: {
    gait: 'heavy_march', weaponStyle: 'smash', swingColor: '#66e0ff',
    id: 'ice_golem', name: '冰晶傀儡', hp: 128, speed: 18, wallDamage: 20, attackInterval: 1.6,
    radius: 16, coins: 10, score: 70, shieldReduction: 0.32, freezeResist: 0.5,
  },
  void_wisp: {
    gait: 'glide_fly', weaponStyle: 'ranged_cast', swingColor: '#bb70ff',
    id: 'void_wisp', name: '虚空幽灵', hp: 52, speed: 30, wallDamage: 14, attackInterval: 2.3,
    radius: 13, coins: 9, score: 68,
    flying: true, rangedStopY: 270, projectileKind: 'voidorb', weaveAmp: 18, weaveFreq: 2.6,
  },
  abyss_stalker: {
    gait: 'scurry', weaponStyle: 'slash', swingColor: '#c77dff',
    id: 'abyss_stalker', name: '深渊刺客', hp: 60, speed: 50, wallDamage: 15, attackInterval: 1,
    radius: 13, coins: 10, score: 72, weaveAmp: 34, weaveFreq: 4.5,
  },
  obsidian_lancer: {
    gait: 'heavy_march', weaponStyle: 'ram', swingColor: '#e0b95a',
    id: 'obsidian_lancer', name: '黑曜枪骑', hp: 132, speed: 24, wallDamage: 22, attackInterval: 1.4,
    radius: 15, coins: 11, score: 80, shieldReduction: 0.38,
  },
  crimson_warlock: {
    gait: 'glide_fly', weaponStyle: 'ranged_cast', swingColor: '#ff4d6d',
    id: 'crimson_warlock', name: '猩红术士', hp: 68, speed: 26, wallDamage: 16, attackInterval: 2.4,
    radius: 14, coins: 11, score: 82, flying: true, rangedStopY: 265, projectileKind: 'darkwave',
  },
  drake_wyvern: {
    gait: 'glide_fly', weaponStyle: 'ranged_cast', swingColor: '#ff7b3a',
    id: 'drake_wyvern', name: '暗焰幼龙', hp: 82, speed: 32, wallDamage: 18, attackInterval: 2.2,
    radius: 15, coins: 12, score: 90,
    flying: true, rangedStopY: 245, projectileKind: 'fireball', burnResist: 0.3,
  },
  doom_crusader: {
    gait: 'heavy_march', weaponStyle: 'slash', swingColor: '#ff5d73',
    id: 'doom_crusader', name: '终焉死骑', hp: 145, speed: 22, wallDamage: 28, attackInterval: 1.45,
    radius: 16, coins: 13, score: 95, shieldReduction: 0.42, burnResist: 0.25, freezeResist: 0.25,
  },
};

/** @type {Record<string, MonsterConfig>} */
export const MONSTER_TYPES = {
  goblin: {
    gait: 'scurry', weaponStyle: 'slash', swingColor: '#a8e063',
    id: 'goblin',
    name: '哥布林',
    hp: 36,
    speed: 30,
    wallDamage: 8,
    attackInterval: 1.2,
    radius: 13,
    coins: 3,
    score: 20,
  },
  bat: {
    gait: 'glide_fly', weaponStyle: 'bite', swingColor: '#c084fc',
    id: 'bat',
    name: '暗影蝙蝠',
    hp: 22,
    speed: 48,
    wallDamage: 6,
    attackInterval: 1.0,
    radius: 12,
    coins: 4,
    score: 25,
    weaveAmp: 24,
    weaveFreq: 3.4,
  },
  skeleton: {
    gait: 'march', weaponStyle: 'ranged_cast', swingColor: '#e6e2d3',
    id: 'skeleton',
    name: '骷髅弓手',
    hp: 34,
    speed: 26,
    wallDamage: 7,
    attackInterval: 2.6,
    radius: 13,
    coins: 5,
    score: 35,
    rangedStopY: 315,
  },
  shield: {
    gait: 'heavy_march', weaponStyle: 'ram', swingColor: '#cbd5e1',
    id: 'shield',
    name: '重甲盾兵',
    hp: 95,
    speed: 19,
    wallDamage: 12,
    attackInterval: 1.5,
    radius: 15,
    coins: 7,
    score: 50,
    shieldReduction: 0.4,
  },
  ram: {
    gait: 'march', weaponStyle: 'ram', swingColor: '#f5b971',
    id: 'ram',
    name: '冲城锤手',
    hp: 75,
    speed: 29,
    wallDamage: 24,
    attackInterval: 1.4,
    radius: 15,
    coins: 7,
    score: 45,
  },
  boss_troll: boss('boss_troll', {
    combatRole: 'melee', gait: 'heavy_march', weaponStyle: 'smash', swingColor: '#7ec850',
    name: '重甲巨魔', hp: 680, speed: 16, wallDamage: 30, attackInterval: 1.6,
    radius: 26, coins: 50, score: 450, shieldReduction: 0.2, auraColor: '#7ec850',
    phaseThresholds: [0.5], firstSummonDelay: 7.5, summonInterval: 8, summons: ['goblin', 'goblin'],
  }),
  boss_treant: boss('boss_treant', {
    combatRole: 'melee', gait: 'heavy_march', weaponStyle: 'smash', swingColor: '#5db863',
    name: '古树树妖', hp: 820, speed: 13, wallDamage: 26, attackInterval: 1.7,
    radius: 26, coins: 65, score: 520, shieldReduction: 0.15, auraColor: '#5db863',
    regenRate: 0.008, regenInterval: 2.5, summonInterval: 8.5, summons: ['goblin', 'goblin'],
  }),
  boss_grave_golem: boss('boss_grave_golem', {
    combatRole: 'melee', gait: 'heavy_march', weaponStyle: 'smash', swingColor: '#6ed9a0',
    name: '掘墓尸傀', hp: 860, speed: 15, wallDamage: 28, attackInterval: 1.65,
    radius: 26, coins: 70, score: 560, shieldReduction: 0.18, auraColor: '#6ed9a0',
    summonInterval: 8.5, summons: ['skeleton', 'skeleton'],
  }),
  boss_siege_ogre: boss('boss_siege_ogre', {
    combatRole: 'melee', gait: 'heavy_march', weaponStyle: 'ram', swingColor: '#d98a4a',
    name: '破门食人魔', hp: 940, speed: 17, wallDamage: 38, attackInterval: 1.5,
    radius: 27, coins: 75, score: 600, shieldReduction: 0.16, auraColor: '#d98a4a',
    phaseThresholds: [0.5],
  }),
  boss_rock_chief: boss('boss_rock_chief', {
    combatRole: 'melee', gait: 'heavy_march', weaponStyle: 'smash', swingColor: '#c29b6c',
    name: '岩肤酋长', hp: 980, speed: 14, wallDamage: 32, attackInterval: 1.6,
    radius: 26, coins: 80, score: 640, shieldReduction: 0.28, auraColor: '#c29b6c',
    projectileKind: 'boulder', abilityInterval: 5.5,
  }),
  boss_magma_beast: boss('boss_magma_beast', {
    combatRole: 'melee', gait: 'heavy_march', weaponStyle: 'bite', swingColor: '#ff6b35',
    name: '熔岩巨兽', hp: 920, speed: 22, wallDamage: 34, attackInterval: 1.4,
    radius: 27, coins: 85, score: 680, burnResist: 0.4, auraColor: '#ff6b35',
    phaseThresholds: [0.5],
  }),
  boss_frost_hammer: boss('boss_frost_hammer', {
    combatRole: 'melee', gait: 'heavy_march', weaponStyle: 'smash', swingColor: '#66e0ff',
    name: '冰锤领主', hp: 1020, speed: 16, wallDamage: 35, attackInterval: 1.55,
    radius: 27, coins: 90, score: 720, shieldReduction: 0.2, freezeResist: 0.35,
    auraColor: '#66e0ff', projectileKind: 'icelance', abilityInterval: 5.5,
  }),
  boss_soul_warden: boss('boss_soul_warden', {
    combatRole: 'ranged', gait: 'glide_fly', weaponStyle: 'ranged_cast', swingColor: '#b270ff',
    name: '噬魂狱卒', hp: 960, speed: 20, wallDamage: 24, attackInterval: 2,
    radius: 26, coins: 95, score: 760, rangedStopY: 255, flying: true,
    projectileKind: 'voidorb', auraColor: '#b270ff', summonInterval: 8.5, summons: ['skeleton'],
  }),
  boss_royal_guard: boss('boss_royal_guard', {
    combatRole: 'melee', gait: 'heavy_march', weaponStyle: 'slash', swingColor: '#e0b95a',
    name: '黑曜禁卫长', hp: 1120, speed: 15, wallDamage: 36, attackInterval: 1.5,
    radius: 27, coins: 100, score: 800, shieldReduction: 0.30, auraColor: '#e0b95a',
    phaseThresholds: [0.5], phaseOnEqual: true,
  }),
  boss_doom_troll: boss('boss_doom_troll', {
    combatRole: 'melee', gait: 'heavy_march', weaponStyle: 'smash', swingColor: '#ff4d6d',
    name: '灭城魔巨魔', hp: 1200, speed: 17, wallDamage: 40, attackInterval: 1.45,
    radius: 28, coins: 110, score: 850, shieldReduction: 0.24, auraColor: '#ff4d6d',
    phaseThresholds: [0.6], summonInterval: 8, summons: ['ram', 'goblin'],
  }),

  boss_dragon: boss('boss_dragon', {
    combatRole: 'ranged', gait: 'glide_fly', weaponStyle: 'ranged_cast', swingColor: '#ff6e30',
    name: '暗黑魔龙', hp: 1350, speed: 26, wallDamage: 22, attackInterval: 2.1,
    radius: 28, coins: 100, score: 900, rangedStopY: 205, flying: true, patrol: true,
    projectileKind: 'fireball', auraColor: '#ff6e30', phaseOnEqual: false,
  }),
  boss_vampire: boss('boss_vampire', {
    combatRole: 'ranged', gait: 'glide_fly', weaponStyle: 'ranged_cast', swingColor: '#e63956',
    name: '血翼蝠王', hp: 1420, speed: 29, wallDamage: 24, attackInterval: 1.95,
    radius: 28, coins: 110, score: 980, rangedStopY: 220, flying: true, patrol: true,
    projectileKind: 'bloodbolt', auraColor: '#e63956',
  }),
  boss_lich: boss('boss_lich', {
    combatRole: 'ranged', gait: 'glide_fly', weaponStyle: 'ranged_cast', swingColor: '#4ce896',
    name: '骸骨巫妖', hp: 1480, speed: 24, wallDamage: 24, attackInterval: 2.1,
    radius: 28, coins: 120, score: 1050, rangedStopY: 235, flying: true, patrol: true,
    projectileKind: 'necrobolt', auraColor: '#4ce896', abilityInterval: 9,
  }),
  boss_iron_golem: boss('boss_iron_golem', {
    combatRole: 'melee', gait: 'heavy_march', weaponStyle: 'smash', swingColor: '#f2a649',
    name: '铁血魔像', hp: 1750, speed: 14, wallDamage: 42, attackInterval: 1.6,
    radius: 30, coins: 130, score: 1120, shieldReduction: 0.32, projectileKind: 'boulder',
    auraColor: '#f2a649', phaseThresholds: [0.6, 0.3], abilityInterval: 7.5,
  }),
  boss_troll_king: boss('boss_troll_king', {
    combatRole: 'melee', gait: 'heavy_march', weaponStyle: 'slash', swingColor: '#78d94c',
    name: '狂战巨魔皇', hp: 1680, speed: 18, wallDamage: 40, attackInterval: 1.5,
    radius: 29, coins: 140, score: 1200, shieldReduction: 0.22, auraColor: '#78d94c',
    regenRate: 0.012, regenInterval: 2,
  }),
  boss_inferno: boss('boss_inferno', {
    combatRole: 'melee', gait: 'heavy_march', weaponStyle: 'slash', swingColor: '#ff541f',
    name: '炎魔领主', hp: 1660, speed: 25, wallDamage: 22, attackInterval: 2.2,
    radius: 30, coins: 150, score: 1280, flying: false, patrol: false, abilityInterval: 6.5,
    burnResist: 0.5, projectileKind: 'meteor', auraColor: '#ff541f',
  }),
  boss_frost_giant: boss('boss_frost_giant', {
    combatRole: 'melee', gait: 'heavy_march', weaponStyle: 'smash', swingColor: '#52e3ff',
    name: '永冻冰霜巨人', hp: 1760, speed: 20, wallDamage: 26, attackInterval: 2,
    radius: 30, coins: 160, score: 1360, flying: false, patrol: false, shieldReduction: 0.2,
    freezeResist: 0.5, projectileKind: 'icelance', auraColor: '#52e3ff', abilityInterval: 6.0,
  }),
  boss_abyss_lord: boss('boss_abyss_lord', {
    combatRole: 'ranged', gait: 'glide_fly', weaponStyle: 'ranged_cast', swingColor: '#a95cff',
    name: '深渊恶魔领主', hp: 1720, speed: 28, wallDamage: 26, attackInterval: 1.95,
    radius: 30, coins: 170, score: 1440, rangedStopY: 215, flying: true, patrol: true,
    projectileKind: 'voidorb', auraColor: '#a95cff', abilityInterval: 6.5,
  }),
  boss_obsidian_knight: boss('boss_obsidian_knight', {
    combatRole: 'melee', gait: 'heavy_march', weaponStyle: 'slash', swingColor: '#d4af37',
    name: '黑曜圣骑王', hp: 1860, speed: 17, wallDamage: 46, attackInterval: 1.5,
    radius: 30, coins: 180, score: 1520, shieldReduction: 0.34, projectileKind: 'darkwave',
    auraColor: '#d4af37', abilityInterval: 6.5,
  }),
  boss_emperor_dragon: boss('boss_emperor_dragon', {
    combatRole: 'ranged', gait: 'glide_fly', weaponStyle: 'ranged_cast', swingColor: '#ffd166',
    name: '终焉魔龙皇', bossTitle: '终焉主宰', hp: 2150, speed: 28, wallDamage: 26, attackInterval: 2,
    radius: 32, coins: 220, score: 2000, rangedStopY: 195, flying: true, patrol: true,
    shieldReduction: 0.15, burnResist: 0.25, freezeResist: 0.25, projectileKind: 'imperial_fire',
    auraColor: '#ffd166', phaseThresholds: [0.7, 0.45, 0.2], phaseOnEqual: false,
  }),
};

// 兼容原版枚举范围（5 种初始兵和 20 个首领）。全部兵种均可通过 MONSTER_TYPES[id] 访问。
// 遍历完整普通怪名册时使用 REGULAR_MONSTER_IDS。
export const REGULAR_MONSTER_IDS = [
  ...Object.keys(MONSTER_TYPES).filter(id => !MONSTER_TYPES[id].isBoss),
  ...Object.keys(chapterRegulars),
];
for (const [id, config] of Object.entries(chapterRegulars)) {
  Object.defineProperty(MONSTER_TYPES, id, { value: config, enumerable: false });
}
