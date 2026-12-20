import { GAME_TITLE } from './constants.js';
import { ARROW_TYPES, fireStats, iceStats, pierceStats } from './arrows.js';
import { MAJOR_BOSS_IDS } from './monsters.js';
import { critMultiplier, critPercent, damageScale, fireRatePercent, hastePercent, wallHealth } from './upgrades.js';

export function detectDefaultLanguage(env = globalThis) {
  const override = /(?:^|[?&])lang=(en|zh)(?:&|$)/.exec(env.location?.search || '');
  if (override) return override[1];
  const telegram = env.Telegram?.WebApp?.initDataUnsafe?.user?.language_code;
  // Node 21+ provides a navigator even when no browser is running.
  const headless = env.wx?.createCanvas || (env.process?.versions?.node && env.navigator?.userAgent?.startsWith('Node.js/'));
  const browser = !headless && (env.navigator?.language || env.navigator?.languages?.[0]);
  const locale = typeof telegram === 'string' && telegram ? telegram : browser;
  if (typeof locale !== 'string' || !locale) return 'zh';
  return locale.toLowerCase().startsWith('zh') ? 'zh' : 'en';
}

export function resolveLanguage(pref, env = globalThis) {
  return pref === 'en' || pref === 'zh' ? pref : detectDefaultLanguage(env);
}

export const getGameTitle = (lang) => lang === 'en' ? 'CROSSBOW WALL:FROST & FIRE' : GAME_TITLE;

const chapters = [
  'Border Siege', 'Shadow Woods', 'Bone Wastes', 'Iron Fortress', 'Troll Valley',
  'Flame Gorge', 'Frozen Tundra', 'Abyssal Hall', 'Obsidian Throne', 'Final Bastion',
];

const stages = [
  'Border Tower', 'Shadow Trail', 'Bone Moor', 'Iron Pass', 'Troll Siege',
  'Ember Gorge', 'Ice Keep', 'Ghost Hall', 'Obsidian Line', 'Dragonfall',
  'Mistpine Path', 'Raven Roost', 'Silk Bridge', 'Whisper Well', 'Hungry Roots',
  'Firefly Pool', 'Thorn Walk', 'Lost Hunt', 'Eclipse Altar', 'Black Wings',
  'Worn Graves', 'Spear Dunes', 'Wisp Road', 'Bone Post', 'Gravebreaker',
  'Fallen Flags', 'Wailing Cave', 'Dead Legion', 'Skull Shrine', 'Dragon Tomb',
  'Rust Gate', 'Watchfire', 'Steel Sentry', 'Broken Blade', 'Iron Fist',
  'Smoke Ridge', 'Red Parade', 'Iron Foundry', 'Shieldfall', 'Winged Siege',
  'Giant Ford', 'Rock Watch', 'Drum Rift', 'Hidden Crag', 'Rock Chief',
  'Tusk Camp', 'Rope Bridge', 'Stone Court', 'War Drums', 'Beastmaster',
  'Cinder Trail', 'Sulfur Spring', 'Charred Span', 'Ash Tower', 'Lava Tyrant',
  'Firestorm', 'Flame Pit', 'Boiling River', 'Siege Beacon', 'Fire Drake',
  'Frost Ferry', 'Ice Spires', 'Whiteout', 'Glacier Rift', 'Frost Hammer',
  'Sunken Bell', 'Snowslide', 'Aurora Fort', 'Night Crown', 'Frost Unbound',
  'Sinking Steps', 'Lantern Hall', 'Silent Bells', 'Dark Tide', 'Soul Warden',
  'Deep Echoes', 'Void Bridge', 'Lost Temple', 'Styx End', 'Abyss Rising',
  'Onyx Gate', 'Black Spire', 'Mirror Hall', 'Dark Watch', 'Throne Guard',
  'Split Crown', 'Starfall', 'Royal Guard', 'Sunless Dome', 'Throne War',
  'Doom Bell', 'Dusk Hold', 'Riven Sky', 'Last Convoy', 'Doom Troll',
  'Endless Host', 'Skyfire Tower', 'Lone Citadel', 'Before Dawn', 'Dragon Emperor',
];

export function getChapterTitle(chapter, lang) {
  return lang === 'en' ? `Ch.${chapter.id} · ${chapters[chapter.id - 1]}` : chapter.title;
}

export const getStageName = (stage, lang) => lang === 'en' ? stages[stage.id - 1] : stage.name;

const monsters = {
  goblin: 'Goblin', bat: 'Shadow Bat', skeleton: 'Bone Archer', shield: 'Shield Guard', ram: 'Siege Ram',
  wolf_rider: 'Wolf Rider', venom_spider: 'Venom Spider', dark_archer: 'Shadow Ranger',
  ghoul: 'Crypt Ghoul', bone_mage: 'Bone Cultist', iron_hound: 'Clockwork Hound',
  siege_sapper: 'Siege Sapper', troll_axeman: 'Troll Axeman', stone_thrower: 'Boulder Ogre',
  ember_imp: 'Ember Imp', magma_knight: 'Magma Knight', frost_wolf: 'Frostfang Wolf',
  ice_golem: 'Crystal Golem', void_wisp: 'Void Wisp', abyss_stalker: 'Abyss Stalker',
  obsidian_lancer: 'Obsidian Lancer', crimson_warlock: 'Crimson Warlock', drake_wyvern: 'Drake Wyvern',
  doom_crusader: 'Doom Crusader',
  boss_troll: 'Armored Troll', boss_treant: 'Ancient Treant', boss_grave_golem: 'Crypt Golem',
  boss_siege_ogre: 'Siege Ogre', boss_rock_chief: 'Rock Chieftain', boss_magma_beast: 'Magma Beast',
  boss_frost_hammer: 'Frost Hammer', boss_soul_warden: 'Soul Warden', boss_royal_guard: 'Obsidian Guard',
  boss_doom_troll: 'Doom Troll', boss_dragon: 'Shadow Dragon', boss_vampire: 'Bloodwing Lord',
  boss_lich: 'Arch Lich', boss_iron_golem: 'Iron Colossus', boss_troll_king: 'Troll King',
  boss_inferno: 'Inferno Lord', boss_frost_giant: 'Frost Titan', boss_abyss_lord: 'Abyss Archdemon',
  boss_obsidian_knight: 'Obsidian Knight', boss_emperor_dragon: 'Dragon Emperor',
};

export const getMonsterName = (cfg, lang) => lang === 'en' ? monsters[cfg.id] : cfg.name;

export function getBossTitle(cfg, lang) {
  if (lang !== 'en') return cfg.bossTitle || '';
  const chapter = MAJOR_BOSS_IDS.indexOf(cfg.id) + 1;
  if (chapter === 10) return 'Final Overlord';
  return chapter ? `Ch.${chapter} Lord` : '';
}

const arrows = {
  normal: ['Bolt', 'Crossbow Bolt'], ice: ['Frost', 'Frost Orb'],
  fire: ['Fire', 'Fireball'], pierce: ['Bolt', 'Thunderbolt'],
};

export function getArrowLabel(id, lang, kind = 'short') {
  if (lang === 'en') return arrows[id][kind === 'full' ? 1 : 0];
  return kind === 'full' ? ARROW_TYPES[id].name : ARROW_TYPES[id].shortLabel;
}

const upgrades = {
  damage: ['Damage', lv => `Damage +${Math.round((damageScale(lv) - 1) * 100)}%`],
  fireRate: ['Fire Rate', lv => `Fire rate +${fireRatePercent(lv)}%`],
  critChance: ['Crit Strike', lv => `${critPercent(lv)}% crit · ${critMultiplier(lv)}× damage`],
  wallHp: ['Wall Armor', lv => `${wallHealth(lv)} Wall HP`],
  iceLevel: [arrows.ice[1], lv => {
    const s = iceStats(lv);
    return `${Math.round(s.iceSlowFactor * 100)}% slow · R${s.iceSplashRadius} · ${s.iceFreezeDuration.toFixed(1)}s ice · CD ${s.iceCooldown}s`;
  }],
  fireLevel: [arrows.fire[1], lv => {
    const s = fireStats(lv);
    return `R${Math.round(s.fireSplashRadius)} · ${Math.round(s.fireBurnMul * 100)}%/s burn · CD ${s.fireCooldown.toFixed(1)}s`;
  }],
  pierceLevel: [arrows.pierce[1], lv => {
    const s = pierceStats(lv);
    return `+${Math.round((s.pierceBonusMul - 1) * 100)}% dmg · ${s.lightningChainCount} chains · CD ${Number(s.pierceCooldown.toFixed(2))}s`;
  }],
  skillCooldown: ['Spell Haste', lv => `Spell cooldown −${hastePercent(lv)}%`],
};

export function getUpgradeText(item, lv, lang) {
  if (lang !== 'en') return { name: item.name, current: item.describeCurrent(lv), next: item.describeNext(lv) };
  const [name, describe] = upgrades[item.key];
  return {
    name,
    current: lv === 0 ? 'Locked · Unlock to Cast' : describe(lv),
    next: lv >= item.maxLevel ? t(lang, 'maxed') : describe(lv + 1),
  };
}

const callouts = {
  '巨魔狂暴!': 'Troll Rage!', '+回血': '+Heal', '+吸血': '+Drain', '白骨护盾!': 'Bone Ward!',
  '龙皇圣盾!': 'Royal Aegis!', '终焉龙威!': 'Dragon Fury!', '暗影闪现!': 'Shadow Blink!',
  '虚空闪现!': 'Void Blink!', '钢铁壁垒!': 'Steel Wall!', '黑曜圣盾!': 'Obsidian Ward!',
  '狂暴冲锋!': 'Wild Charge!', '熔岩暴走!': 'Lava Surge!', '铁壁护盾!': 'Iron Ward!',
  '灭城狂怒!': 'Siege Fury!', '亡骸复苏!': 'Rise Again!', '熔炉过载!': 'Overheat!',
  '嗜血狂战!': 'Bloodlust!', '熔岩新星!': 'Lava Nova!', '极寒冰甲!': 'Frost Armor!',
  '深渊裂隙!': 'Abyss Rift!', '黑曜方阵!': 'Dark Phalanx!',
};

export const bossCallout = (label, lang) => lang === 'en' ? callouts[label] ?? label : label;

// Keep the two translations together. Numeric values and names come from the engine.
const messages = {
  language: ['中文', 'EN'],
  languageChanged: ['已切换：中文', 'Language: English'],
  modeKeys: ['操作模式 · 诺基亚按键', 'Ctrl · Keys'],
  modeTouch: ['操作模式 · 触屏滑瞄', 'Ctrl · Touch'],
  useKeys: ['切换至诺基亚按键', 'Use Keys'],
  useTouch: ['切换至触屏滑瞄', 'Use Touch'],
  keysChanged: ['已切换：诺基亚复古按键', 'Key controls enabled'],
  touchChanged: ['已切换：触屏滑瞄', 'Touch controls enabled'],
  muted: ['音效关', 'Sound Off'],
  audible: ['音效开', 'Sound On'],
  unmute: ['开启音效', 'Sound On'],
  mute: ['关闭音效', 'Sound Off'],
  back: ['返回', 'Back'],
  progress: ['通关 {n} / {total}', 'Clear {n} / {total}'],
  playStage: ['第 {id} 关 · {name}', 'Stage {id} · {name}'],
  stages: ['选择关卡', 'Stages'],
  armory: ['兵工厂', 'Armory'],
  endlessBest: ['无尽模式 · 最佳 {wave} 波', 'Endless · Best Wave {wave}'],
  endlessLocked: ['无尽模式 · 通关第 {id} 关解锁', 'Endless · Clear Stage {id}'],
  ranks: ['好友排行', 'Rankings'],
  share: ['分享战绩', 'Share'],
  turretTab: ['重弩与城防', 'Bow & Wall'],
  spellTab: ['元素技能', 'Spells'],
  locked: ['未解锁', 'Locked'],
  current: ['当前 {desc}', 'Now  {desc}'],
  next: ['→ 下级 {desc}', 'Next  {desc}'],
  maxed: ['已满级', 'Max Level'],
  unlock: ['解锁 {cost}', 'Unlock {cost}'],
  stage: ['第 {id} 关', 'Stage {id}'],
  reward: ['通关 +{n}', 'Clear +{n}'],
  bossBadge: ['BOSS', 'BOSS'],
  newFoeBadge: ['新怪', 'NEW'],
  majorBossBadge: ['终极BOSS', 'FINAL BOSS'],
  localBest: ['本地最高战绩', 'Personal Best'],
  campaign: ['主线通关', 'Stages Cleared'],
  stageRecord: ['{n} / {total} 关', '{n} / {total}'],
  bestWave: ['无尽波次', 'Endless Wave'],
  waveRecord: ['{wave} 波', '{wave}'],
  bestScore: ['无尽得分', 'Endless Score'],
  score: ['{score} 分', '{score} pts'],
  rankHint: ['在微信小游戏中查看好友排行', 'Scores are saved on this device.'],
  invite: ['邀请好友来挑战', 'Challenge Friends'],
  waveHud: ['第 {id} 关 · {wave}/{total} 波', 'Stage {id} · {wave}/{total}'],
  endlessHud: ['无尽 · 第 {wave} 波', 'Endless · Wave {wave}'],
  warning: ['强敌来袭', 'Boss Incoming!'],
  lord: ['章节领主', 'Chapter Lord'],
  bossBannerMid: ['强敌来袭 · {name}', 'Boss · {name}'],
  bossBannerMajor: ['【{title}】{name} 降临！', '{title} · {name}'],
  wallHp: ['城池血量 {hp} / {max}', 'Wall HP {hp} / {max}'],
  adSpace: ['广告位', 'Ad Space'],
  cast: ['点击释放', 'Cast'],
  pause: ['战斗暂停', 'Paused'],
  resume: ['继续战斗', 'Resume'],
  menu: ['返回主界面', 'Main Menu'],
  breached: ['城墙告破', 'Wall Breached'],
  repair: ['恢复一半城墙耐久，清除近处小怪', 'Restore 50% HP and clear nearby foes.'],
  refresh: ['刷新技能冷却并击退余敌 · 每局一次', 'Reset spells and push foes back · Once per run'],
  revive: ['看视频复活', 'Watch Ad to Revive'],
  decline: ['放弃并结算', 'End Run'],
  win: ['守城成功', 'Wall Defended'],
  defeat: ['城墙失守', 'Wall Lost'],
  endlessResult: ['无尽第 {wave} 波', 'Endless Wave {wave}'],
  result: ['{stage}  ·  {score} 分  ·  击杀 {kills}', '{stage}  ·  {score} pts  ·  {kills} kills'],
  double: ['看视频领取双倍金币', 'Watch Ad for 2× Coins'],
  doubled: ['已领取双倍金币', 'Coins Doubled'],
  noCoins: ['本局未获得金币', 'No Coins Earned'],
  nextStage: ['出战第 {id} 关', 'Play Stage {id}'],
  retry: ['再战一局', 'Retry'],
  video: ['激励视频', 'Rewarded Ad'],
  mockRevive: ['开发模拟 · 复活清屏', 'Preview · Revive'],
  mockDouble: ['开发模拟 · 双倍金币', 'Preview · Double Coins'],
  mockSkip: ['立即完成模拟', 'Finish Preview'],
  atCap: ['已达到最高等级', 'Already at max level'],
  shortCoins: ['金币不足', 'Not enough coins'],
  unlocked: ['已解锁{name}', '{name} unlocked'],
  upgraded: ['{name} 升至 Lv.{lv}', '{name} upgraded to Lv.{lv}'],
  needStage: ['需先通关第 {id} 关', 'Clear Stage {id} first'],
  needEndless: ['通关第 {id} 关解锁无尽模式', 'Clear Stage {id} to unlock Endless'],
  stageWave: ['第 {id} 关 · 第 {wave}/{total} 波', 'Stage {id} · Wave {wave}/{total}'],
  newFoeBanner: ['第 {stage} 关 · 新敌：{name}', 'Stage {stage} · New Foe: {name}'],
  endlessWave: ['无尽模式 · 第 {wave} 波', 'Endless · Wave {wave}'],
  needUnlock: ['请先在兵工厂解锁该元素技能', 'Unlock this spell in the Armory'],
  cooling: ['冷却中 {time}s', 'Cooldown {time}s'],
  noTarget: ['场上暂无目标', 'No targets in range'],
  reviveFailed: ['需完整观看才能复活清屏', 'Watch the full ad to revive'],
  revived: ['城防重整 · 冰火冲击清屏！', 'Wall restored · Frost & Fire!'],
  doubleFailed: ['未完成观看，未能双倍领取', 'Watch the full ad to double coins'],
  bonus: ['额外获得 +{n} 金币！', '+{n} bonus coins!'],
  shareEndless: ['我在《魔弩守城》无尽模式坚守到第 {wave} 波，砍下 {score} 分！', 'I reached Wave {wave} in Crossbow Wall Endless with {score} points!'],
  shareWin: ['我在《魔弩守城》守住了第 {id} 关，你能防住吗？', 'I defended Stage {id} ({name}) in Crossbow Wall. Can you?'],
  shareStage: ['我在《魔弩守城》挑战第 {id} 关，你能防住吗？', 'Can you defend Stage {id} ({name}) in Crossbow Wall?'],
  shareMenu: ['{title}：寒冰冻结、火球爆破、雷电连锁，来守住城墙！', '{title} · Hold the wall with frost, fire and lightning!'],
  shareUnavailable: ['微信小游戏真机内可直接转发给好友', 'Sharing is unavailable on this device'],
  clearBonus: ['+{n}金币 清波奖励', 'Wave clear +{n}'],
  waveClear: ['第 {wave}/{total} 波 · 清波奖励 +{n}金币', 'Wave {wave}/{total} · Clear bonus +{n}'],
  crit: ['暴击', 'CRIT'],
  burn: ['灼烧', 'BURN'],
  heal: ['+回血', callouts['+回血']],
  drain: ['+吸血', callouts['+吸血']],
  coins: ['+{n}金币', '+{n}'],
};

export function t(lang, key, vars) {
  const value = messages[key][lang === 'en' ? 1 : 0];
  return vars ? value.replace(/\{(\w+)\}/g, (_, name) => vars[name]) : value;
}
