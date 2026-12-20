import { platform } from '../platform/platform.js';

const paths = {
  bg_battlefield: 'assets/bg_battlefield.jpg',
  bg_chapter_2: 'assets/bg_chapter_2.jpg',
  bg_chapter_3: 'assets/bg_chapter_3.jpg',
  bg_chapter_4: 'assets/bg_chapter_4.jpg',
  bg_chapter_5: 'assets/bg_chapter_5.jpg',
  bg_chapter_6: 'assets/bg_chapter_6.jpg',
  bg_chapter_7: 'assets/bg_chapter_7.jpg',
  bg_chapter_8: 'assets/bg_chapter_8.jpg',
  bg_chapter_9: 'assets/bg_chapter_9.jpg',
  bg_chapter_10: 'assets/bg_chapter_10.jpg',
  wall_fortress: 'assets/wall_fortress.png',
  crossbow_turret: 'assets/crossbow_turret.png',
  goblin: 'assets/monster_goblin.png',
  bat: 'assets/monster_bat.png',
  skeleton: 'assets/monster_skeleton.png',
  shield: 'assets/monster_shield.png',
  ram: 'assets/monster_ram.png',
  wolf_rider: 'assets/monster_wolf_rider.png',
  venom_spider: 'assets/monster_venom_spider.png',
  dark_archer: 'assets/monster_dark_archer.png',
  ghoul: 'assets/monster_ghoul.png',
  bone_mage: 'assets/monster_bone_mage.png',
  iron_hound: 'assets/monster_iron_hound.png',
  siege_sapper: 'assets/monster_siege_sapper.png',
  troll_axeman: 'assets/monster_troll_axeman.png',
  stone_thrower: 'assets/monster_stone_thrower.png',
  ember_imp: 'assets/monster_ember_imp.png',
  magma_knight: 'assets/monster_magma_knight.png',
  frost_wolf: 'assets/monster_frost_wolf.png',
  ice_golem: 'assets/monster_ice_golem.png',
  void_wisp: 'assets/monster_void_wisp.png',
  abyss_stalker: 'assets/monster_abyss_stalker.png',
  obsidian_lancer: 'assets/monster_obsidian_lancer.png',
  crimson_warlock: 'assets/monster_crimson_warlock.png',
  drake_wyvern: 'assets/monster_drake_wyvern.png',
  doom_crusader: 'assets/monster_doom_crusader.png',
  boss_troll: 'assets/boss_troll.png',
  boss_dragon: 'assets/boss_dragon.png',
  boss_abyss_lord: 'assets/boss_abyss_lord.png',
  boss_doom_troll: 'assets/boss_doom_troll.png',
  boss_emperor_dragon: 'assets/boss_emperor_dragon.png',
  boss_frost_giant: 'assets/boss_frost_giant.png',
  boss_frost_hammer: 'assets/boss_frost_hammer.png',
  boss_grave_golem: 'assets/boss_grave_golem.png',
  boss_inferno: 'assets/boss_inferno.png',
  boss_iron_golem: 'assets/boss_iron_golem.png',
  boss_lich: 'assets/boss_lich.png',
  boss_magma_beast: 'assets/boss_magma_beast.png',
  boss_obsidian_knight: 'assets/boss_obsidian_knight.png',
  boss_rock_chief: 'assets/boss_rock_chief.png',
  boss_royal_guard: 'assets/boss_royal_guard.png',
  boss_siege_ogre: 'assets/boss_siege_ogre.png',
  boss_soul_warden: 'assets/boss_soul_warden.png',
  boss_treant: 'assets/boss_treant.png',
  boss_troll_king: 'assets/boss_troll_king.png',
  boss_vampire: 'assets/boss_vampire.png',
};

const images = new Map();

// 异步加载不阻塞首帧。微信 Image 不一定提供 complete / naturalWidth。
export function loadAllAssets() {
  for (const [key, path] of Object.entries(paths)) {
    if (images.has(key)) continue;
    const img = platform.createImage();
    if (!img) continue;
    const entry = { img, wxLoaded: false };
    images.set(key, entry);
    img.onload = () => { entry.wxLoaded = platform.isWeChat; };
    img.onerror = () => {
      images.delete(key);
      console.warn('[assets] 加载失败', path);
    };
    img.src = path;
  }
}

export function getAsset(key) {
  const entry = images.get(key);
  if (!entry) return null;
  const { img, wxLoaded } = entry;
  return wxLoaded || (img.complete && img.naturalWidth !== 0) ? img : null;
}
