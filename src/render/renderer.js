import { ARROW_TYPES, SKILL_ARROW_ORDER } from '../config/arrows.js';
import {
  BANNER_SAFE_H,
  CROSSBOW_X,
  CROSSBOW_Y,
  ENDLESS_UNLOCK_STAGE,
  HUD_BOTTOM_Y,
  LOGICAL_H,
  LOGICAL_W,
  TOP_HUD_H,
  WALL_Y,
} from '../config/constants.js';
import { getArrowLabel, getChapterTitle, getGameTitle, getStageName, getUpgradeText, t } from '../config/i18n.js';
import { webSdk } from '../platform/webSdk.js';
import { CHAPTERS, STAGES } from '../config/stages.js';
import { ARMORY_UPGRADES, getUpgradeCost } from '../config/upgrades.js';
import { platform } from '../platform/platform.js';
import { getAsset } from './assetLoader.js';
import { drawIcon } from './icons.js';

const GOLD = '#ffda83';
const IVORY = '#fff1d1';
const STEEL = '#b6cadd';
const INK = '#0b1421';
const DISPLAY = '"Songti SC", "STSong", "SimSun", serif';
const BODY = '"PingFang SC", "Microsoft YaHei", sans-serif';
const SKILL_ICONS = { ice: 'snowflake', fire: 'flame', pierce: 'lightning' };
const ICON_COLORS = {
  snowflake: ARROW_TYPES.ice.color, flame: ARROW_TYPES.fire.color,
  lightning: ARROW_TYPES.pierce.color, crit: '#ff917c', quiver: '#78e4ff',
};
const SIZES = {
  goblin: [42, 42], bat: [46, 46], skeleton: [42, 42], shield: [46, 46],
  ram: [46, 46],
  wolf_rider: [48, 46], venom_spider: [46, 46], dark_archer: [44, 44],
  ghoul: [44, 44], bone_mage: [44, 44], iron_hound: [46, 46],
  siege_sapper: [44, 44], troll_axeman: [48, 48], stone_thrower: [48, 48],
  ember_imp: [44, 44], magma_knight: [48, 48], frost_wolf: [46, 46],
  ice_golem: [50, 50], void_wisp: [46, 46], abyss_stalker: [46, 46],
  obsidian_lancer: [48, 48], crimson_warlock: [46, 46], drake_wyvern: [50, 46],
  doom_crusader: [50, 50],
  boss_troll: [82, 82], boss_treant: [86, 86], boss_grave_golem: [84, 84],
  boss_siege_ogre: [86, 86], boss_rock_chief: [84, 84], boss_magma_beast: [86, 86],
  boss_frost_hammer: [86, 86], boss_soul_warden: [82, 82], boss_royal_guard: [86, 86],
  boss_doom_troll: [88, 88],
  boss_dragon: [104, 90], boss_vampire: [102, 88], boss_lich: [96, 84],
  boss_iron_golem: [106, 92], boss_troll_king: [102, 88], boss_inferno: [106, 92],
  boss_frost_giant: [106, 92], boss_abyss_lord: [106, 92], boss_obsidian_knight: [104, 90],
  boss_emperor_dragon: [122, 102],
};
const METALS = {
  iron: ['#bccad4', '#586c83', '#293a50', '#111c2e'],
  gold: ['#fff3b0', '#efba61', '#ae6425', '#653315'],
};
const BUTTONS = {
  iron: ['#4c637a', '#223248', '#101b2c'],
  red: ['#e66c36', '#ab3d28', '#591b1a'],
  blue: ['#288798', '#145466', '#0e303d'],
  muted: ['#384352', '#212936', '#151d27'],
};

function gaitPose(m, flying, idlePhase) {
  const pose = { hopY: 0, swayX: 0, rot: 0, sx: 1, sy: 1 };
  if (m.freezeTimer > 0) return pose;
  if (!flying && m.y >= (m.rangedStopY || WALL_Y - m.radius - 2)) {
    const breath = Math.sin(idlePhase);
    pose.sx -= breath * 0.02;
    pose.sy += breath * 0.03;
    return pose;
  }

  const sp = m.stepPhase || 0;
  const step = Math.sin(sp);
  switch (m.gait || (flying ? 'glide_fly' : 'march')) {
    case 'scurry':
      pose.hopY = -Math.abs(step) * 5;
      pose.rot = step * 0.11;
      pose.sx += (0.5 - Math.abs(step)) * 0.12;
      pose.sy = 1 / pose.sx;
      break;
    case 'gallop': {
      const hop = Math.max(0, step);
      pose.hopY = -hop * 7.5;
      pose.rot = Math.cos(sp) * 0.10;
      pose.sx -= hop * 0.08;
      pose.sy += hop * 0.11;
      break;
    }
    case 'crawl': {
      const belly = Math.sin(sp * 2);
      pose.hopY = -Math.abs(step) * 1.8;
      pose.swayX = step * 2.6;
      pose.rot = step * 0.13;
      pose.sx += belly * 0.09;
      pose.sy -= belly * 0.07;
      break;
    }
    case 'march': {
      const bounce = Math.cos(sp * 2) * 0.04;
      pose.hopY = -Math.abs(step) * 3.5;
      pose.rot = step * 0.065;
      pose.sx += bounce;
      pose.sy -= bounce;
      break;
    }
    case 'heavy_march': {
      const stomp = Math.abs(step) ** 0.72;
      const land = Math.max(0, 1 - stomp * 2.2);
      pose.hopY = -stomp * (m.isBoss ? 5.2 : 4.2);
      pose.rot = step * (m.isBoss ? 0.055 : 0.075);
      pose.sx += land * 0.09;
      pose.sy -= land * 0.075;
      break;
    }
    case 'glide_fly': {
      const flap = Math.sin(idlePhase + sp * 0.5);
      pose.hopY = m.isBoss ? flap * 4.8 - 5 : flap * 4 - 4;
      pose.rot = flap * 0.04;
      pose.sx += flap * 0.09;
      pose.sy -= flap * 0.085;
      break;
    }
  }
  return pose;
}

function attackPose(m) {
  const pose = { y: 0, rot: 0, sx: 1, sy: 1 };
  const p = m.attackAnim || 0;
  const dir = m.id % 2 === 0 ? 1 : -1;
  const slash = m.weaponStyle === 'slash';
  const smash = m.weaponStyle === 'smash';
  const ram = m.weaponStyle === 'ram';
  if (m.attackPhase === 'windup') {
    pose.y = -p * (smash ? 9 : ram ? 7 : 5);
    pose.rot = -p * dir * (slash ? 0.24 : smash ? 0.2 : 0.1);
    pose.sx -= p * 0.07;
    pose.sy += p * 0.08;
  } else if (m.attackPhase === 'strike' || m.attackPhase === 'recovery') {
    // 从挥击末帧的位移与倾角连续回正。
    const striking = m.attackPhase === 'strike';
    const snap = striking ? 1 - p : 0;
    const settle = striking ? 1 : (1 - p) ** 2;
    if (m.weaponStyle === 'ranged_cast') {
      pose.y = -4 * snap;
      pose.sx = pose.sy = 1 + snap * 0.12;
    } else {
      pose.y = (m.isBoss ? 14 : 11) * (0.7 * settle + 0.3 * snap);
      pose.sx += snap * 0.11;
      pose.sy -= snap * 0.09;
    }
    pose.rot = dir * (slash ? 0.28 : smash ? 0.18 : 0.08) * (0.8 * settle + 0.2 * snap);
  }
  return pose;
}

function gradient(ctx, y, h, colors) {
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
  return g;
}

function polygon(ctx, points, fill, border, width = 1) {
  ctx.beginPath();
  ctx.moveTo(points[0], points[1]);
  for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (border) {
    ctx.strokeStyle = border;
    ctx.lineWidth = width;
    ctx.stroke();
  }
}

function box(ctx, x, y, w, h, r, fill, border) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (border) {
    ctx.lineWidth = 1;
    ctx.strokeStyle = border;
    ctx.stroke();
  }
}

function glow(ctx, x, y, r, color) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

function text(ctx, str, x, y, size, color = IVORY, align = 'center', maxWidth = LOGICAL_W, font = BODY) {
  ctx.font = `bold ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(String(str), x, y, maxWidth);
}

/** 原生 Canvas 2D 全场景渲染器 */
export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.turretSprite = null;
    this.flashMasks = new Map();

    this.scale = 1;
    this.offsetX = 0;
    this.offsetY = 0;
    this.viewW = LOGICAL_W;
    this.viewH = LOGICAL_H;
    this.dpr = 1;

    /** @type {Array<{ id: string, x: number, y: number, w: number, h: number, payload?: any }>} */
    this.buttons = [];
    this.resize();
  }

  resize() {
    const vp = platform.getViewportSize();
    this.viewW = vp.width;
    this.viewH = vp.height;
    this.dpr = vp.dpr;

    this.canvas.width = Math.round(vp.width * vp.dpr);
    this.canvas.height = Math.round(vp.height * vp.dpr);

    this.scale = Math.min(vp.width / LOGICAL_W, vp.height / LOGICAL_H);
    this.offsetX = (vp.width - LOGICAL_W * this.scale) / 2;
    this.offsetY = (vp.height - LOGICAL_H * this.scale) / 2;
  }

  /**
   * 屏幕 CSS 像素坐标 -> 逻辑坐标系 (0..360, 0..640)
   */
  screenToLogical(sx, sy) {
    return {
      x: (sx - this.offsetX) / this.scale,
      y: (sy - this.offsetY) / this.scale,
    };
  }

  /**
   * 从最上层按钮开始命中检测
   */
  hitTestButton(lx, ly) {
    for (let i = this.buttons.length - 1; i >= 0; i--) {
      const b = this.buttons[i];
      if (lx >= b.x && lx <= b.x + b.w && ly >= b.y && ly <= b.y + b.h) {
        return b;
      }
    }
    return null;
  }

  #addButton(id, x, y, w, h, payload = null) {
    this.buttons.push({ id, x, y, w, h, payload });
  }

  render(engine) {
    const ctx = this.ctx;
    this.buttons = [];

    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    // 铺满背景，避免异形屏留黑边
    ctx.fillStyle = '#0e131e';
    ctx.fillRect(0, 0, this.viewW, this.viewH);

    ctx.translate(this.offsetX, this.offsetY);
    ctx.scale(this.scale, this.scale);
    ctx.imageSmoothingEnabled = true;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.rect(0, 0, LOGICAL_W, LOGICAL_H);
    ctx.clip();

    const lang = engine.getLanguage();
    switch (engine.scene) {
      case 'menu':
        this.#renderMenu(ctx, engine, lang);
        break;
      case 'stageSelect':
      case 'armory':
      case 'leaderboard':
        this.#drawLandscape(ctx, engine.getActiveMapKey());
        ctx.fillStyle = 'rgba(6, 11, 20, 0.72)';
        ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
        if (engine.scene === 'armory') this.#renderArmory(ctx, engine, lang);
        if (engine.scene === 'stageSelect') this.#renderStageSelect(ctx, engine, lang);
        if (engine.scene === 'leaderboard') this.#renderLeaderboard(ctx, engine, lang);
        break;
      default:
        this.#renderBattlefield(ctx, engine, lang);
        this.#drawHud(ctx, engine, lang);
        if (engine.scene !== 'playing') this.#renderModal(ctx, engine, lang);
    }
    if (engine.uiToastTimer > 0 && engine.uiToast) {
      const w = Math.min(330, 46 + engine.uiToast.length * 13);
      box(ctx, 180 - w / 2, 107, w, 32, 16, '#111c2e', '#d8ac61');
      text(ctx, engine.uiToast, 180, 123, 12, GOLD, 'center', w - 18);
    }
    ctx.restore();
  }

  // --- 锻铁与鎏金控件 ---

  #drawBeveledPanel(ctx, x, y, w, h, metal = 'iron', rivets = true) {
    box(ctx, x, y + 2, w, h, 9, '#080e17');
    box(ctx, x, y, w, h, 9, gradient(ctx, y, h, METALS[metal]), '#070e18');
    box(ctx, x + 2, y + 2, w - 4, h - 4, 7, '#0b121f');
    box(ctx, x + 3, y + 3, w - 6, h - 6, 6, gradient(ctx, y, h, ['#38495d', '#243449', '#141f30']));
    box(ctx, x + 6, y + 3, w - 12, 1, 0.5, 'rgba(255,255,255,0.25)');
    if (!rivets) return;
    for (const rx of [x + 8, x + w - 8]) {
      for (const ry of [y + 8, y + h - 8]) {
        box(ctx, rx - 2, ry - 2, 4, 4, 2, gradient(ctx, ry - 2, 4, METALS[metal]), INK);
      }
    }
  }

  #drawStyledButton(ctx, id, x, y, w, h, label, options = {}) {
    const { icon, tone = 'iron', size = 14, payload, pill = false, accent } = options;
    const rim = accent || (tone === 'red' || tone === 'blue' ? 'gold' : 'iron');
    const r = pill ? h / 2 : 8;
    const colors = BUTTONS[tone];
    const fg = tone === 'muted' ? '#b4bfcc' : IVORY;
    box(ctx, x, y + 2, w, h, r, '#060c16');
    box(ctx, x, y, w, h, r, gradient(ctx, y, h, METALS[rim]), '#090f1a');
    box(ctx, x + 2, y + 2, w - 4, h - 4, r - 2, colors[2]);
    box(ctx, x + 3, y + 3, w - 6, h - 9, r - 3, gradient(ctx, y, h - 6, colors.slice(0, 2)));
    box(ctx, x + 4, y + 3, w - 8, h * 0.38, r - 4, gradient(ctx, y, h / 2, ['rgba(255,255,255,0.22)', 'rgba(255,255,255,0)']));
    const iconSize = Math.min(h - 12, size + (label ? 5 : 10));
    const gap = icon && label ? 6 : 0;
    const available = w - 14 - (icon ? iconSize + gap : 0);
    ctx.font = `bold ${size}px ${BODY}`;
    const tw = label ? Math.min(available, ctx.measureText(label).width) : 0;
    const mid = y + h / 2 - 1;
    if (icon) drawIcon(ctx, icon, x + (w - tw - gap) / 2, mid, iconSize, tone === 'muted' ? STEEL : GOLD);
    if (label) {
      const tx = x + (w + (icon ? iconSize + gap : 0)) / 2;
      text(ctx, label, tx, mid + 1.5, size, 'rgba(5,10,22,0.75)', 'center', available);
      text(ctx, label, tx, mid, size, fg, 'center', available);
    }
    if (id) this.#addButton(id, x, y, w, h, payload);
  }

  #coinPill(ctx, x, y, amount, w = 90) {
    box(ctx, x, y, w, 27, 14, 'rgba(7,17,29,0.92)', '#ae854a');
    drawIcon(ctx, 'coin', x + 15, y + 13.5, 19);
    text(ctx, amount, x + w / 2 + 9, y + 14, 14, GOLD, 'center', w - 34);
  }

  #drawHeader(ctx, title, engine) {
    this.#drawBeveledPanel(ctx, -4, -5, 368, 62, 'gold', false);
    this.#drawStyledButton(ctx, 'menu_back', 11, 10, 70, 34, t(engine.getLanguage(), 'back'), { icon: 'back', size: 13 });
    text(ctx, title, 180, 28, 21, GOLD, 'center', 150, DISPLAY);
    this.#coinPill(ctx, 262, 14, engine.save.coins, 86);
  }

  #drawLandscape(ctx, mapKey = 'bg_battlefield') {
    const bg = getAsset(mapKey) || getAsset('bg_battlefield');
    if (bg) ctx.drawImage(bg, 0, 0, LOGICAL_W, LOGICAL_H);
    else {
      ctx.fillStyle = '#254540';
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
    }
    ctx.fillStyle = gradient(ctx, 0, 205, ['rgba(10,16,40,0.65)', 'rgba(12,20,42,0)']);
    ctx.fillRect(0, 0, LOGICAL_W, 205);
  }

  // --- 城徽与主菜单 ---

  #drawCrest(ctx, lang) {
    const en = lang === 'en';
    const [title, subtitle] = getGameTitle(lang).split(en ? ':' : '：');
    const gilt = gradient(ctx, 61, 130, METALS.gold);
    // 两侧叠甲与燕尾旗
    for (const sign of [-1, 1]) {
      ctx.save();
      ctx.translate(180, 0);
      ctx.scale(sign, 1);
      for (let i = 2; i >= 0; i--) {
        const x = 168 - i * 9;
        const y = 67 + i * 16;
        polygon(ctx, [98, y + 17, x, y, x - 12, y + 23, 101, y + 40], gradient(ctx, y, 38, METALS.iron), '#332117', 3);
        polygon(ctx, [105, y + 18, x - 3, y + 2, x - 9, y + 10], GOLD);
      }
      polygon(ctx, [76, 140, 154, 145, 138, 161, 150, 179, 70, 173], '#86251e', '#461d17', 3);
      polygon(ctx, [98, 146, 117, 166, 96, 179], '#491516');
      ctx.restore();
    }
    const plaque = [38, 94, 62, 75, 135, 75, 180, 54, 225, 75, 298, 75, 322, 94,
      309, 143, 249, 153, 180, 194, 111, 153, 51, 143];
    polygon(ctx, plaque, gradient(ctx, 70, 100, ['#475970', '#172236', '#0d1729']), '#241915', 10);
    polygon(ctx, plaque, 'transparent', gilt, 5);
    drawIcon(ctx, 'shield', 180, 66, 44, GOLD);
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `900 ${en ? 27 : 50}px ${DISPLAY}`;
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#100f18';
    const width = en ? 222 : LOGICAL_W;
    ctx.strokeText(title, 180, 116, width);
    ctx.fillStyle = '#8c4516';
    ctx.fillText(title, 180, 116, width);
    ctx.fillStyle = gradient(ctx, 90, 45, ['#fffde7', '#ffe9a3', '#ffc85f', '#e49035']);
    ctx.fillText(title, 180, 113, width);
    ctx.restore();
    polygon(ctx, [78, 148, 180, 141, 282, 148, 276, 180, 180, 175, 84, 180],
      gradient(ctx, 143, 38, ['#df5731', '#972721', '#6a1b1c']), GOLD, 1.8);
    text(ctx, en ? subtitle : subtitle.split('').join(' '), 180, 160, en ? 14 : 19,
      IVORY, 'center', en ? 120 : 128, DISPLAY);
    drawIcon(ctx, 'snowflake', 108, 162, 20, '#8ee8ff');
    drawIcon(ctx, 'flame', 252, 161, 22, '#ff8840');
  }

  #renderMenu(ctx, e, lang) {
    this.#drawLandscape(ctx, e.getActiveMapKey());
    ctx.fillStyle = gradient(ctx, 0, 640, ['rgba(5,13,30,0.3)', 'rgba(10,20,34,0.45)', 'rgba(5,14,28,0.1)']);
    ctx.fillRect(0, 0, 360, 640);
    this.#drawWall(ctx, e.time, 1, 0);
    this.#drawTurret(ctx, -Math.PI / 2 + Math.sin(e.time * 0.85) * 0.46, 0, false);
    ctx.save();
    for (let i = 0; i < 34; i++) {
      const age = (e.time * (0.11 + i % 5 * 0.017) + i * 0.37) % 1;
      const x = (i * 103) % 360 + 12 * Math.sin(age * 8 + i);
      const y = WALL_Y - age * 438;
      ctx.globalAlpha = Math.sin(age * Math.PI);
      glow(ctx, x, y, 5, '#ff7b1d');
      box(ctx, x - 0.8, y - 1.5, 1.6, 3, 0.8, '#ffe596');
    }
    ctx.restore();
    this.#coinPill(ctx, 14, 14, e.save.coins);
    box(ctx, 233, 14, 113, 27, 14, '#0e1a2c', '#657991');
    drawIcon(ctx, 'shield', 250, 27, 19);
    text(ctx, t(lang, 'progress', { n: e.save.maxClearedStage, total: STAGES.length }),
      299, 28, lang === 'en' ? 11 : 13, IVORY, 'center', lang === 'en' ? 83 : LOGICAL_W);
    this.#drawCrest(ctx, lang);

    const stage = STAGES[Math.min(e.save.maxClearedStage, STAGES.length - 1)];
    this.#drawStyledButton(ctx, 'menu_start', 53, 207, 254, 55,
      t(lang, 'playStage', { id: stage.id, name: getStageName(stage, lang) }),
      { tone: 'red', icon: 'play', size: lang === 'en' ? 16 : 20 });
    this.#drawStyledButton(ctx, 'menu_stages', 53, 275, 122, 42, t(lang, 'stages'), { icon: 'shield' });
    this.#drawStyledButton(ctx, 'menu_armory', 185, 275, 122, 42, t(lang, 'armory'), { icon: 'sword', accent: 'gold' });
    if (e.hasAffordableUpgrade()) box(ctx, 298, 272, 12, 12, 6, '#ff4a2e', '#ffdf93');
    const unlocked = e.isEndlessUnlocked();
    this.#drawStyledButton(ctx, 'menu_endless', 53, 328, 254, 40,
      unlocked ? t(lang, 'endlessBest', { wave: e.save.endlessBestWave })
        : t(lang, 'endlessLocked', { id: ENDLESS_UNLOCK_STAGE }),
      { icon: unlocked ? 'skull' : 'lock', tone: unlocked ? 'blue' : 'muted', size: 13 });
    this.#drawStyledButton(ctx, 'menu_rank', 53, 380, 122, 36, t(lang, 'ranks'), { icon: 'trophy', size: 13 });
    this.#drawStyledButton(ctx, 'menu_share', 185, 380, 122, 36, t(lang, 'share'), { icon: 'share', size: 13 });
    ctx.fillStyle = gradient(ctx, 522, 118, ['rgba(8,16,27,0)', '#091422', '#07101b']);
    ctx.fillRect(0, 522, 360, 118);
    this.#drawSettings(ctx, e, 577, lang);
  }

  #drawSettings(ctx, e, y, lang) {
    const { controlMode, muted } = e.save.settings;
    const mode = t(lang, controlMode === 'retro' ? 'modeKeys' : 'modeTouch');
    this.#drawStyledButton(ctx, 'toggle_mode', 12, y, 166, 38, mode, { pill: true, size: 13 });
    this.#drawStyledButton(ctx, 'toggle_mute', 184, y, 100, 38, t(lang, muted ? 'muted' : 'audible'),
      { icon: muted ? 'soundOff' : 'soundOn', pill: true, size: lang === 'en' ? 11 : 13 });
    this.#drawStyledButton(ctx, 'toggle_lang', 290, y, 58, 38, t(lang, 'language'),
      { pill: true, size: 13, accent: 'gold' });
  }

  #renderArmory(ctx, e, lang) {
    this.#drawHeader(ctx, t(lang, 'armory'), e);
    const tabs = [['turret', t(lang, 'turretTab'), 'shield'], ['arrows', t(lang, 'spellTab'), 'quiver']];
    tabs.forEach(([key, label, icon], i) => {
      this.#drawStyledButton(ctx, 'armory_tab', 12 + i * 172, 68, 164, 40, label,
        { icon, payload: key, tone: e.armoryTab === key ? 'blue' : 'iron' });
    });
    const items = ARMORY_UPGRADES.filter((item) => item.category === e.armoryTab);
    const step = 515 / items.length;
    items.forEach((item, i) => {
      const top = 119 + i * step;
      const y = top + (step - 103) / 2;
      const lv = e.save.upgrades[item.key];
      const cost = getUpgradeCost(item, lv);
      const maxed = lv >= item.maxLevel;
      const buyable = cost <= e.save.coins;
      const color = ICON_COLORS[item.icon] || GOLD;
      this.#drawBeveledPanel(ctx, 11, top, 338, step - 8, maxed ? 'gold' : 'iron');
      box(ctx, 24, y + 12, 40, 40, 10, INK, '#8e744a');
      glow(ctx, 44, y + 31, 19, 'rgba(244,188,90,0.21)');
      drawIcon(ctx, item.icon, 44, y + 32, 28, color);
      const { name, current, next } = getUpgradeText(item, lv, lang);
      text(ctx, name, 76, y + 23, lang === 'en' ? 14 : 16, IVORY, 'left', lang === 'en' ? 93 : LOGICAL_W);
      if (lv === 0) {
        box(ctx, 173, y + 12, 61, 21, 10, INK, '#637488');
        drawIcon(ctx, 'lock', 185, y + 22, 13, STEEL);
        text(ctx, t(lang, 'locked'), 210, y + 23, 11, STEEL, 'center', lang === 'en' ? 35 : LOGICAL_W);
      } else {
        text(ctx, `Lv.${lv}/${item.maxLevel}`, 234, y + 24, 12, GOLD, 'right');
      }
      const barY = Math.round(y + 37);
      box(ctx, 75, barY, 162, 11, 4, gradient(ctx, barY, 11, ['#060e1c', '#4c5e70']), '#142035');
      box(ctx, 77, barY + 2, 158, 7, 2, '#0f1b2b');
      if (lv > 0) {
        const width = Math.round(158 * lv / item.maxLevel);
        box(ctx, 77, barY + 2, width, 7, 2, gradient(ctx, barY + 2, 7, METALS.gold));
        box(ctx, 78, barY + 3, width - 2, 1, 0.5, '#fff5b0');
      }
      ctx.fillStyle = 'rgba(5,12,25,0.42)';
      for (let notch = 1; notch <= 10; notch++) {
        ctx.fillRect(77 + Math.round(158 * notch / 11), barY + 2, 1, 7);
      }
      text(ctx, t(lang, 'current', { desc: current }), 26, y + 63, 12, STEEL, 'left', 211);
      if (!maxed) text(ctx, t(lang, 'next', { desc: next }), 26, y + 80, 12, '#91ead3', 'left', 211);
      if (maxed) {
        drawIcon(ctx, 'trophy', 291, y + 33, 29);
        text(ctx, t(lang, 'maxed'), 291, y + 65, 14, GOLD);
      } else {
        this.#drawStyledButton(ctx, 'buy_upgrade', 244, y + 25, 93, 44, lv === 0 ? t(lang, 'unlock', { cost }) : String(cost),
          { icon: 'coin', tone: buyable ? 'red' : 'muted', payload: item.key, size: lv === 0 ? (lang === 'en' ? 11 : 13) : 16 });
      }
    });
  }

  #renderStageSelect(ctx, e, lang) {
    this.#drawHeader(ctx, t(lang, 'stages'), e);
    const chapter = CHAPTERS[e.stagePage];
    const en = lang === 'en';
    box(ctx, 12, 59, 336, 33, 7, gradient(ctx, 59, 33, ['#233649', '#0d1828']), '#65778b');
    // 直接绘制 ◀ / ▶，避免部分设备的中文字体缺少三角符号。
    for (const dir of [-1, 1]) {
      const prev = dir < 0;
      const enabled = prev ? e.stagePage > 0 : chapter.end < STAGES.length;
      const x = prev ? 35 : 325;
      this.#drawStyledButton(ctx, prev ? 'stage_page_prev' : 'stage_page_next', x - 23, 59, 46, 32, '',
        { tone: enabled ? 'iron' : 'muted' });
      polygon(ctx, [x + 6 * dir, 74, x - 5 * dir, 67, x - 5 * dir, 81], enabled ? GOLD : '#76869a');
    }
    text(ctx, `${getChapterTitle(chapter, lang)}  (${chapter.start}-${chapter.end})`, 180, 76, 15, GOLD, 'center', 232, DISPLAY);

    STAGES.slice(chapter.start - 1, chapter.end).forEach((stage, i) => {
      const x = 12 + i % 2 * 172;
      const y = 98 + Math.floor(i / 2) * 104;
      const locked = stage.id > e.save.maxClearedStage + 1;
      const current = stage.id === e.save.maxClearedStage + 1;
      const icon = locked ? 'lock' : current ? 'play' : 'trophy';
      this.#drawBeveledPanel(ctx, x, y, 164, 96, current ? 'gold' : 'iron');
      text(ctx, t(lang, 'stage', { id: stage.id }), x + 15, y + 21, 12,
        current ? GOLD : STEEL, 'left', en && stage.bossType ? 49 : LOGICAL_W);
      drawIcon(ctx, icon, x + 139, y + 21, 17, locked ? STEEL : GOLD);
      const nameWidth = en && !stage.bossType && !stage.newMonsterType ? 134 : 91;
      text(ctx, getStageName(stage, lang), x + 15, y + 46, en ? 14 : 18,
        locked ? STEEL : IVORY, 'left', nameWidth, DISPLAY);
      drawIcon(ctx, 'coin', x + 22, y + 73, 16);
      text(ctx, t(lang, 'reward', { n: stage.clearRewardCoins }), x + 34, y + 74, 12, GOLD, 'left', 71);
      if (stage.bossType) {
        const major = stage.id % 10 === 0;
        const width = major ? 59 : 40;
        box(ctx, x + 127 - width, y + 13, width, 16, 8,
          major ? '#86212e' : '#492132', major ? GOLD : '#df825e');
        text(ctx, t(lang, major ? 'majorBossBadge' : 'bossBadge'), x + 127 - width / 2, y + 21, 10,
          major ? GOLD : '#ffbc94', 'center', width - 6);
        const boss = getAsset(stage.bossType);
        if (major) glow(ctx, x + 131, y + 58, 27, 'rgba(255,190,63,0.55)');
        if (boss) ctx.drawImage(boss, x + 106, y + 34, 50, 49);
      } else if (stage.newMonsterType) {
        box(ctx, x + 87, y + 13, 40, 16, 8, '#1a5c52');
        text(ctx, t(lang, 'newFoeBadge'), x + 107, y + 21, 10, '#67f0c8', 'center', 34);
        const foe = getAsset(stage.newMonsterType);
        if (foe) ctx.drawImage(foe, x + 112, y + 40, 38, 38);
      }
      this.#addButton('pick_stage', x, y, 164, 96, stage.id);
    });
  }

  #renderLeaderboard(ctx, e, lang) {
    this.#drawHeader(ctx, t(lang, 'ranks'), e);
    this.#drawBeveledPanel(ctx, 14, 68, 332, 486, 'gold');
    const shared = platform.getOpenDataContext()?.canvas;
    let rendered = false;
    if (shared) {
      try {
        ctx.drawImage(shared, 24, 78, 312, 466);
        rendered = true;
      } catch (_err) {
        // 开放数据域尚未就绪，暂时显示本地记录。
      }
    }
    if (!rendered) {
      glow(ctx, 180, 165, 85, 'rgba(255,195,85,0.28)');
      drawIcon(ctx, 'trophy', 180, 165, 68);
      text(ctx, t(lang, 'localBest'), 180, 226, 21, GOLD, 'center', 260, DISPLAY);
      const rows = [
        [t(lang, 'campaign'), t(lang, 'stageRecord', { n: e.save.maxClearedStage, total: STAGES.length })],
        [t(lang, 'bestWave'), t(lang, 'waveRecord', { wave: e.save.endlessBestWave })],
        [t(lang, 'bestScore'), t(lang, 'score', { score: e.save.endlessBestScore })],
      ];
      rows.forEach(([name, value], i) => {
        const y = 275 + 54 * i;
        box(ctx, 42, y, 276, 44, 6, '#121e2f', '#46576a');
        text(ctx, name, 58, y + 22, 14, STEEL, 'left');
        text(ctx, value, 302, y + 22, 16, GOLD, 'right');
      });
      text(ctx, t(lang, 'rankHint'), 180, 490, 13, STEEL);
    }
    this.#drawStyledButton(ctx, 'menu_share', 56, 570, 248, 45, t(lang, 'invite'), { icon: 'share', tone: 'blue' });
  }

  // --- 战场与城防 ---

  #drawWall(ctx, time, ratio, flash) {
    const wall = getAsset('wall_fortress');
    const h = 376 / 3;
    const y = CROSSBOW_Y - h * 0.34;
    if (wall) ctx.drawImage(wall, (LOGICAL_W - 376) / 2, y, 376, h);
    else this.#drawBeveledPanel(ctx, -1, WALL_Y, 362, 76);
    for (const x of [52, 308]) {
      const pulse = Math.sin(time * 11 + x) + Math.sin(time * 17 + x);
      glow(ctx, x, WALL_Y + 4, 36 + pulse * 3, 'rgba(255,128,26,0.69)');
      glow(ctx, x, WALL_Y + 4, 11 + pulse, '#fff5a8');
    }
    if (ratio < 0.6) {
      for (const x of [83, 275, ...(ratio < 0.3 ? [126, 234] : [])]) {
        polygon(ctx, [x, 465, x + 6, 476, x + 1, 481, x + 10, 495, x + 5, 499, x + 7, 514,
          x + 1, 498, x + 5, 494, x - 4, 481, x + 2, 475], '#16141a');
        for (let i = 0; i < 5; i++) {
          const t = (time * 0.7 + i / 5 + x * 0.23) % 1;
          const sx = x + Math.sin(t * 6 + x) * 7;
          glow(ctx, sx, 485 - 61 * t, 10 + t * 21, `rgba(16,15,24,${0.8 * (1 - t)})`);
        }
      }
    }
    if (flash > 0) {
      ctx.fillStyle = `rgba(255,65,36,${flash * 2.4})`;
      ctx.fillRect(0, WALL_Y, LOGICAL_W, HUD_BOTTOM_Y - WALL_Y);
    }
  }

  // 原图弩臂内有两块不透明白底。只在离屏画布上镂空一次，露出下方的铜座。
  #getTurretSprite() {
    if (this.turretSprite) return this.turretSprite;
    const img = getAsset('crossbow_turret');
    if (!img) return null;
    const sprite = platform.createOffscreenCanvas(96, 96);
    const c = sprite.getContext('2d');
    c.drawImage(img, 0, 0, 96, 96);
    c.save();
    c.globalCompositeOperation = 'destination-out';
    const gap = [9, 40, 20, 31, 28, 26, 39, 26, 37, 30, 25, 35, 22, 44, 19, 48];
    polygon(c, gap, INK);
    c.translate(96, 0);
    c.scale(-1, 1);
    polygon(c, gap, INK);
    c.restore();
    this.turretSprite = sprite;
    return sprite;
  }

  #drawTurret(ctx, angle, recoil, guide) {
    const turret = this.#getTurretSprite();
    const color = ARROW_TYPES.normal.color;
    ctx.save();
    ctx.translate(CROSSBOW_X, CROSSBOW_Y);
    ctx.rotate(angle + Math.PI / 2);
    if (guide) {
      for (let i = 0; i < 16; i++) {
        const p = 1 - i / 16;
        ctx.globalAlpha = p * 0.8;
        const y = -47 - i * 11;
        box(ctx, -2 * p, y, 4 * p, 7, 2, ARROW_TYPES.normal.trailColor);
        box(ctx, -p, y, 2 * p, 6, 1, color);
      }
      ctx.globalAlpha = 1;
    }
    ctx.translate(0, recoil * 5);
    if (turret) ctx.drawImage(turret, -34, -39, 68, 68);
    else drawIcon(ctx, 'arrow', 0, -9, 46, color);
    glow(ctx, 0, -35, 9, color);
    polygon(ctx, [0, -41, 3, -33, 0, -35, -3, -33], '#e3eff8', color);
    ctx.restore();
  }

  // 按怪物类型缓存白色剪影，避免受击高亮影响背景或每帧读取像素。
  #flashMask(m, img) {
    if (!this.flashMasks.has(m.type)) {
      const mask = platform.createOffscreenCanvas(img.width, img.height);
      const c = mask.getContext('2d');
      c.drawImage(img, 0, 0);
      c.save();
      c.globalCompositeOperation = 'source-in';
      c.fillStyle = '#ffffff';
      c.fillRect(0, 0, img.width, img.height);
      c.restore();
      this.flashMasks.set(m.type, mask);
    }
    return this.flashMasks.get(m.type);
  }

  // 地面光环使用压扁的局部坐标，旋转法阵不会带动怪物本身。
  #drawBossAura(ctx, m, w, time) {
    const color = m.auraColor || '#ff8455';
    const r = w * 0.51;
    ctx.save();
    ctx.globalAlpha = 0.52 + 0.08 * Math.sin(time * 4);
    glow(ctx, 0, 0, r * 1.35, color);
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.85, 0, Math.PI * 2);
    ctx.stroke();
    if (m.bossTier === 'major') {
      ctx.globalAlpha = 0.93;
      ctx.rotate(time * 0.55);
      this.#drawRuneRing(ctx, r, color);
      ctx.rotate(-time * 1.25);
      if (m.type === 'boss_emperor_dragon') this.#drawRuneRing(ctx, r * 1.14, '#ff395c');
      for (let i = 0; i < 2; i++) {
        const a = r * 0.84;
        polygon(ctx, [0, -a, a * 0.866, a / 2, -a * 0.866, a / 2], 'transparent', color, 2);
        ctx.rotate(Math.PI);
      }
    }
    ctx.restore();
  }

  #drawRuneRing(ctx, r, color) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    for (let i = 0; i < 12; i++) {
      ctx.beginPath();
      ctx.arc(0, 0, r, 0.075, Math.PI / 6 - 0.075);
      ctx.stroke();
      polygon(ctx, [r - 6, 0, r, -3, r + 5, 0, r, 3], i % 3 ? color : IVORY);
      ctx.rotate(Math.PI / 6);
    }
    ctx.restore();
  }

  #drawBossShield(ctx, m, r, time) {
    const color = m.auraColor || '#9beeff';
    const a = r * 0.866;
    const hex = [0, -r, a, -r / 2, a, r / 2, 0, r, -a, r / 2, -a, -r / 2];
    ctx.save();
    ctx.globalAlpha = 0.76 + Math.sin(time * 7) * 0.18;
    polygon(ctx, hex, 'rgba(158,232,255,0.12)', color, 4);
    polygon(ctx, hex, 'transparent', '#ffffff', 1.2);
    for (let i = 0; i < 6; i++) {
      polygon(ctx, [0, -r - 4, 4, -r, 0, -r + 7, -4, -r], color, '#ffffff');
      polygon(ctx, [-6, -r + 9, 0, -r + 13, 6, -r + 9, 0, -r + 16], '#ffffff');
      ctx.rotate(Math.PI / 3);
    }
    ctx.restore();
  }

  #drawMonster(ctx, m, time) {
    const img = getAsset(m.type);
    const [w, h] = SIZES[m.type] || [46, 46];
    const flying = Boolean(m.flying || m.gait === 'glide_fly' || m.type === 'bat' || m.type === 'boss_dragon');
    const frozen = m.freezeTimer > 0;
    const idlePhase = time * (m.isBoss ? 4 : flying ? 11 : 5) + m.id * 2.4;
    const gait = gaitPose(m, flying, idlePhase);
    const attack = attackPose(m);
    const tilt = frozen ? 0 : Math.max(-0.22, Math.min(0.22, (m.vx || 0) * (flying ? 0.0032 : 0.0019)));
    const recoil = m.hitRecoil || 0;
    const bob = gait.hopY + attack.y - recoil * (m.isBoss ? 3.5 : 5.5);
    const lift = Math.max(0, -(gait.hopY + (flying ? 0 : attack.y * 0.35)));
    const shadowScale = Math.max(0.55, 1 - lift * (flying ? 0.024 : 0.032));

    ctx.save();
    ctx.translate(m.x, m.y);
    ctx.save();
    ctx.translate(0, h * 0.44);
    ctx.scale(1, 0.31);
    if (m.isBoss) this.#drawBossAura(ctx, m, w, time);
    ctx.scale(shadowScale, shadowScale);
    ctx.globalAlpha *= Math.max(0.32, 0.85 - lift * 0.03);
    glow(ctx, 0, 0, w * 0.53, '#04070e');
    ctx.restore();

    ctx.translate(gait.swayX, bob);
    if (!frozen && m.weaponStyle === 'ranged_cast' && m.attackPhase === 'windup') {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha *= (0.28 + 0.5 * m.attackAnim) * (0.9 + 0.1 * Math.sin(time * 24));
      glow(ctx, 0, h * 0.12, h * 0.8, m.swingColor);
      ctx.restore();
    }
    if (m.slowTimer > 0 || frozen) {
      glow(ctx, 0, 0, h * 0.78, '#59dfff');
      ctx.beginPath();
      ctx.arc(0, 0, h * 0.49, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(121,235,255,0.8)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    ctx.save();
    const pivotY = h * 0.42;
    ctx.translate(0, pivotY);
    ctx.rotate(gait.rot + tilt + attack.rot);
    ctx.scale(gait.sx * attack.sx * (1 + recoil * 0.085), gait.sy * attack.sy * (1 - recoil * 0.07));
    ctx.translate(0, -pivotY);
    if (img) {
      ctx.drawImage(img, -w / 2, -h / 2, w, h);
      if (m.hitFlash > 0) {
        ctx.globalAlpha = Math.min(0.9, m.hitFlash * 10);
        ctx.drawImage(this.#flashMask(m, img), -w / 2, -h / 2, w, h);
      }
    } else {
      drawIcon(ctx, 'skull', 0, 0, h * 0.75, IVORY);
    }
    ctx.restore();

    if (frozen) {
      ctx.save();
      ctx.scale(w / 44, h / 44);
      polygon(ctx, [-22, -9, -10, -23, 9, -24, 22, -7, 19, 13, 7, 22, -12, 20, -22, 9],
        'rgba(114,216,255,0.29)', '#b9faff', 1.6);
      for (const x of [-16, -6, 7, 16]) {
        const top = Math.abs(x) > 10 ? -18 : -3;
        polygon(ctx, [x - 6, 13, x, top, x + 6, 12, x, 21], 'rgba(40,167,255,0.42)', '#8deaff');
        polygon(ctx, [x - 6, 13, x, top, x, 19], 'rgba(219,255,255,0.65)');
      }
      ctx.restore();
    }
    if (m.burnTimer > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha *= Math.min(1, m.burnTimer * 3);
      const flames = gradient(ctx, -h * 0.1, h * 0.56,
        ['rgba(238,41,3,0)', 'rgba(255,61,4,0.49)', 'rgba(255,151,12,0.84)', 'rgba(219,50,5,0)']);
      for (let i = -3; i <= 3; i++) {
        const t = (time * 1.65 + i * 0.37 + 2) % 1;
        const x = w * 0.1 * i;
        const base = h * (0.46 - Math.abs(i) * 0.027);
        const height = h * (0.18 + 0.35 * Math.sin(Math.PI * t));
        const sway = Math.sin(t * Math.PI * 2) * w * 0.09;
        const width = w * 0.075;
        const tip = base - height;
        ctx.beginPath();
        ctx.moveTo(x - width, base);
        ctx.bezierCurveTo(x - width * 2, base - height * 0.6, x + sway, tip + width, x - sway, tip);
        ctx.bezierCurveTo(x + sway * 1.6, tip + width, x + width, base - height * 0.3, x + width, base);
        ctx.fillStyle = flames;
        ctx.fill();
        glow(ctx, x, base - h * 0.09, h * 0.19, 'rgba(245,73,8,0.52)');
        glow(ctx, x + sway, h * (0.2 - 0.86 * t), 2, '#ffbd53');
      }
      ctx.restore();
    }
    if (m.shieldBuffTimer > 0) this.#drawBossShield(ctx, m, w * 0.54, time);
    if (!m.isBoss && m.hp < m.maxHp) this.#bar(ctx, -16, -h / 2 - 7, 32, 5, m.hp / m.maxHp, '#ff7561', '#9a1b21');
    ctx.restore();
  }

  #drawZone(ctx, zone) {
    const { kind, x, y, radius: r, seed } = zone;
    const ice = kind === 'frost';
    const fire = kind === 'scorch';
    const age = zone.maxLife - zone.life;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, 0.64);
    ctx.rotate(seed);
    ctx.globalAlpha *= Math.min(1, zone.life * 1.6, 0.4 + age * 5);

    // 暗色坑底与薄冰边缘透出地表纹理。裂隙位置仅取决于落点种子。
    const bed = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
    bed.addColorStop(0, ice ? 'rgba(218,254,255,0.73)' : 'rgba(11,6,20,0.94)');
    bed.addColorStop(0.54, ice ? 'rgba(41,148,215,0.58)' : 'rgba(22,12,19,0.72)');
    bed.addColorStop(0.72, ice ? 'rgba(112,228,255,0.38)' : fire ? 'rgba(98,43,16,0.55)' : 'rgba(38,21,56,0.4)');
    bed.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = bed;
    ctx.fillRect(-r, -r, 2 * r, 2 * r);
    const rays = ice ? 13 : fire ? 17 : 10;
    for (let i = 0; i < rays; i++) {
      const noise = Math.sin(i * 73.3 + seed);
      ctx.rotate((2 * Math.PI + noise * 2.7) / rays);
      const span = r * (0.65 + noise * 0.24);
      const kink = r * 0.12 * Math.cos(seed * 3 + i * 23);
      const fork = r * 0.13 * Math.sin(seed + i * 8);
      if (ice) {
        polygon(ctx, [0, 0, span * 0.46, kink, span, 0, span * 0.74, span * 0.24],
          i % 2 ? 'rgba(189,249,255,0.13)' : 'rgba(4,68,149,0.18)');
      } else {
        polygon(ctx, [span * 0.2, 0, span * 0.65, kink, span * 1.06, fork, span * 0.6, kink + 3],
          'rgba(18,9,15,0.48)');
      }
      ctx.beginPath();
      ctx.moveTo(span * (fire ? 0.42 : 0.06), 0);
      ctx.lineTo(span * 0.46, kink);
      ctx.lineTo(span * 0.59, kink * 0.37);
      ctx.lineTo(span * 0.71, kink * 0.46 + fork * 0.7);
      ctx.lineTo(span * 0.83, fork * 0.48);
      ctx.lineTo(span, fork);
      ctx.moveTo(span * 0.46, kink);
      ctx.lineTo(span * 0.57, kink - fork);
      ctx.lineTo(span * 0.76, kink - fork * 0.7);
      ctx.lineWidth = ice ? 2.4 : 3;
      ctx.strokeStyle = ice ? 'rgba(4,74,143,0.56)' : 'rgba(13,6,15,0.67)';
      ctx.stroke();
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha *= ice ? 0.42 + noise * 0.24 : zone.life / zone.maxLife * (0.46 + noise * 0.33);
      ctx.lineWidth = ice ? 1.1 : 1.5;
      ctx.strokeStyle = ice ? '#adfaff' : fire ? '#ff5618' : '#9965ff';
      ctx.stroke();
      if (noise > 0) glow(ctx, span * 0.46, kink, 3 + noise * 4, ice ? '#79eeff' : fire ? '#ff8419' : '#ceabff');
      ctx.restore();
    }
    ctx.restore();
  }

  #drawSpell(ctx, spell, time) {
    const ice = spell.type === 'ice';
    const r = spell.radius;
    ctx.save();
    ctx.translate(spell.x, spell.y);
    ctx.rotate(spell.angle + Math.PI / 2);

    // 弯曲的热流或冷雾衔接离散尾迹，弥补快速移动时的间隙。
    for (let i = 0; i < 9; i++) {
      const t = (time * 2.6 + i / 9) % 1;
      const x = Math.sin(8 * t + time * 12) * (3 + 9 * t) + Math.cos(i * 13) * 4;
      glow(ctx, x, r * (0.6 + t * 3.2), r * (0.7 + t),
        ice ? `rgba(143,227,255,${0.36 * (1 - t)})` : `rgba(54,32,34,${0.7 * (1 - t)})`);
    }
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha *= 0.68;
    glow(ctx, 0, 0, r * 3.1, ice ? '#30dcff' : '#ff600d');
    ctx.restore();

    if (ice) {
      const glass = ctx.createRadialGradient(-4, -6, 1, 0, 0, r);
      glass.addColorStop(0, '#ffffff');
      glass.addColorStop(0.24, 'rgba(160,249,255,0.9)');
      glass.addColorStop(0.66, 'rgba(14,82,174,0.76)');
      glass.addColorStop(0.9, 'rgba(8,157,226,0.8)');
      glass.addColorStop(1, '#c2ffff');
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fillStyle = glass;
      ctx.fill();
      ctx.save();
      ctx.rotate(time * 2.4);
      for (let i = 0; i < 8; i++) {
        polygon(ctx, [2, 1, -4.8, -11.6, 4.8, -11.6],
          i % 2 ? 'rgba(215,255,255,0.26)' : 'rgba(0,51,137,0.28)', 'rgba(202,255,255,0.46)', 0.6);
        ctx.rotate(Math.PI / 4);
      }
      ctx.restore();
      ctx.globalCompositeOperation = 'lighter';
      glow(ctx, 3, 5, 9, '#65deff');
      ctx.beginPath();
      ctx.arc(0, 0, r - 2, 3.6, 4.95);
      ctx.strokeStyle = '#d5ffff';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.rotate(time * -2.1);
      for (let i = 0; i < 3; i++) {
        glow(ctx, 0, -r, 6, '#83cfff');
        polygon(ctx, [0, -r - 6, 1, -r - 1, 4, -r, 1, -r + 1, 0, -r + 6, -1, -r + 1, -4, -r, -1, -r - 1], IVORY);
        ctx.rotate(2 * Math.PI / 3);
      }
    } else {
      const plume = gradient(ctx, -8, 63, ['#fff16a', '#ff6f0a', 'rgba(235,41,6,0.72)', 'rgba(138,14,7,0)']);
      for (let i = -3; i <= 3; i++) {
        const x = i * 4;
        const tip = 54 - Math.abs(i) * 8 + 8 * Math.sin(time * 25 + i * 4);
        const sway = Math.sin(time * 17 + i * 2) * 9;
        ctx.beginPath();
        ctx.moveTo(x - 4, -4);
        ctx.bezierCurveTo(x - 15, 14, x + sway * 2, tip * 0.65, x - sway, tip);
        ctx.bezierCurveTo(x + sway, tip * 0.72, x + 11, 13, x + 4, -4);
        ctx.fillStyle = plume;
        ctx.fill();
      }
      const molten = ctx.createRadialGradient(-3, -5, 1, 0, 0, r);
      molten.addColorStop(0, '#fffef2');
      molten.addColorStop(0.42, '#fff582');
      molten.addColorStop(0.74, '#ff990c');
      molten.addColorStop(1, '#d93107');
      ctx.fillStyle = molten;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 7; i++) {
        const phase = time * 13 + i * 2.7;
        glow(ctx, 9 * Math.sin(phase), 5 + 10 * Math.cos(phase * 1.5), 7 + 3 * Math.sin(phase), '#ff700f');
      }
      glow(ctx, -2, -5, r, 'rgba(255,193,86,0.67)');
      ctx.beginPath();
      ctx.arc(0, 0, r - 2, Math.PI * 0.99, Math.PI * 1.77);
      ctx.strokeStyle = '#ffda78';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
    ctx.restore();
  }

  #drawLightning(ctx, arc) {
    const sky = arc.isSkyBolt;
    ctx.save();
    ctx.globalAlpha *= Math.min(1, 1.8 * arc.life / arc.maxLife);
    if (sky) {
      ctx.save();
      ctx.translate(arc.x1, arc.y1 + 13);
      ctx.scale(1, 0.48);
      for (let i = -2; i <= 2; i++) {
        glow(ctx, i * 29, i % 2 * 13, 56 - Math.abs(i) * 7, 'rgba(28,12,59,0.95)');
      }
      ctx.globalCompositeOperation = 'lighter';
      glow(ctx, 0, 0, 86, '#883bff');
      glow(ctx, 0, 0, 35, '#d2faff');
      ctx.restore();
    }
    ctx.globalCompositeOperation = 'lighter';
    if (sky) {
      glow(ctx, arc.x2, arc.y2, 54, '#a05bff');
      glow(ctx, arc.x2, arc.y2, 24, '#b4ffff');
    }
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const trace = (points, width) => {
      ctx.beginPath();
      ctx.moveTo(points[0].x, points[0].y);
      for (let i = 1; i < points.length; i++) ctx.lineTo(points[i].x, points[i].y);
      ctx.shadowColor = '#923aff';
      ctx.shadowBlur = width * 1.8;
      ctx.strokeStyle = 'rgba(116,39,255,0.56)';
      ctx.lineWidth = width;
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(108,220,255,0.74)';
      ctx.lineWidth = width * 4 / 9;
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = width * 2 / 9;
      ctx.stroke();
    };
    trace(arc.points, sky ? 9 : 4.5);
    ctx.globalAlpha *= 0.72;
    for (const fork of arc.branches) trace(fork, 3);
    ctx.restore();
  }

  #drawAttackEffect(ctx, fx) {
    const fade = Math.max(0, fx.life / fx.maxLife);
    const t = 1 - fade;
    const { color, radius: r } = fx;
    const edge = '#fffdf2';
    // 以攻击半径为单位，普通怪与领主共用同一套轮廓。
    ctx.save();
    ctx.translate(fx.x, fx.y);
    ctx.scale(r, r);
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha *= fade;
    ctx.lineJoin = 'round';
    const ring = (radius, ink, width) => {
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.lineWidth = width;
      ctx.strokeStyle = ink;
      ctx.stroke();
    };

    switch (fx.style) {
      case 'slash': {
        const sweep = 1 - fade ** 3;
        ctx.scale(fx.dir, 1);
        ctx.rotate(-0.38 + sweep * 0.56);
        ctx.translate(-0.42 + sweep * 0.86, -0.1);
        const blade = ctx.createLinearGradient(-1.45, 0, 1.2, 0);
        blade.addColorStop(0, 'rgba(0,0,0,0)');
        blade.addColorStop(0.45 + t * 0.4, color);
        blade.addColorStop(1, edge);
        ctx.beginPath();
        ctx.moveTo(-1.45, -0.68);
        ctx.bezierCurveTo(-0.86, 0.26, 0.55, 0.66, 1.2, -0.45);
        ctx.bezierCurveTo(0.2, 0.22, -0.86, -0.04, -1.45, -0.68);
        ctx.fillStyle = blade;
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(-0.96 + t * 1.4, 0.02 + t * 0.14);
        ctx.quadraticCurveTo(0.42, 0.61 - t * 0.3, 1.2, -0.45);
        ctx.strokeStyle = edge;
        ctx.lineWidth = 0.055;
        ctx.stroke();
        glow(ctx, 0.85, -0.12, 0.46, color);
        break;
      }
      case 'smash': {
        if (t < 0.35) {
          glow(ctx, 0, 0, 0.9 * (1 - t / 0.35), color);
          glow(ctx, 0, 0, 0.44 * (1 - t / 0.35), edge);
        }
        ctx.scale(1, 0.42);
        const wave = 0.36 + 1.4 * (1 - fade ** 2);
        ring(wave, color, 0.12 * fade + 0.025);
        ring(wave * 0.78, edge, 0.045);
        ctx.rotate(fx.dir * 0.22);
        for (let i = 0; i < 10; i++) {
          const length = (0.65 + 0.5 * wave) * (0.9 + 0.22 * Math.sin(i * 17));
          const kink = i % 2 ? 0.13 : -0.13;
          polygon(ctx, [0.1, 0, length * 0.49, kink, length * 0.58, 0, length, kink,
            length * 0.54, -0.08, length * 0.46, kink - 0.09], i % 3 ? color : edge);
          ctx.rotate(Math.PI / 5);
        }
        break;
      }
      case 'ram': {
        ctx.scale(1 + t * 0.35, 1);
        ctx.translate(0, t * 0.26);
        const cone = gradient(ctx, -1.12, 1.28, ['rgba(0,0,0,0)', color, edge]);
        polygon(ctx, [-0.52, -1.12, 0, -0.64, 0.52, -1.12, 0, 0.18], cone);
        for (let i = 0; i < 2; i++) {
          const w = 1.18 - i * 0.28;
          const y = 0.14 - i * 0.32;
          polygon(ctx, [-w, y - 0.39, 0, y - 0.16, w, y - 0.39, 0, y + 0.06], i ? edge : color);
        }
        glow(ctx, 0, 0.1, 0.6, color);
        break;
      }
      case 'bite': {
        const gap = 0.52 * Math.max(0, 1 - t / 0.35) ** 2;
        if (t >= 0.28) glow(ctx, 0, 0, 0.94 * fade, edge);
        for (const side of [-1, 1]) {
          ctx.save();
          ctx.scale(1, side);
          ctx.translate(0, gap);
          ctx.beginPath();
          ctx.moveTo(-0.81, 0.18);
          ctx.quadraticCurveTo(0, 0.96, 0.81, 0.18);
          ctx.strokeStyle = color;
          ctx.lineWidth = 0.09;
          ctx.stroke();
          for (const x of [-0.57, 0, 0.57]) {
            const base = x ? 0.39 : 0.56;
            polygon(ctx, [x - 0.15, base, x * 0.82 + side * 0.09, x ? -0.13 : 0.13,
              x + 0.15, base], edge, color, 0.05);
          }
          ctx.restore();
        }
        break;
      }
      case 'ranged_cast': {
        const pulse = 0.48 + (1 - fade ** 2) * 0.86;
        glow(ctx, 0, 0, 1.18, color);
        ring(pulse, color, 0.09);
        ring(pulse * 0.84, edge, 0.035);
        ctx.rotate(fx.dir * t * 0.8);
        const d = pulse * 0.8;
        polygon(ctx, [0, -d, d, 0, 0, d, -d, 0], 'transparent', color, 0.07);
        for (let i = 0; i < 4; i++) {
          polygon(ctx, [-0.09, 0, 0, -pulse * 1.3, 0.09, 0], edge);
          ctx.rotate(Math.PI / 2);
        }
        break;
      }
    }
    ctx.restore();
  }

  #drawParticle(ctx, p) {
    const fade = p.life / p.maxLife;
    const r = p.size * fade + p.sizeEnd * (1 - fade);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.globalAlpha *= fade;
    if (p.kind === 'dust') {
      ctx.scale(1, 0.58);
      ctx.globalAlpha *= 0.55;
      glow(ctx, 0, 0, r, p.color);
    } else if (p.kind === 'smoke') {
      glow(ctx, 0, 0, r, p.color);
    } else if (p.kind === 'dot') {
      box(ctx, -r / 2, -r / 2, r, r, r / 2, p.color);
    } else if (p.kind === 'shard') {
      ctx.rotate(p.rot);
      polygon(ctx, [0, -r, r * 0.43, 0, 0, r, -r * 0.43, 0], '#237db5', p.color, 0.7);
      polygon(ctx, [0, -r, r * 0.43, 0, 0, r], p.color);
      ctx.globalCompositeOperation = 'lighter';
      glow(ctx, 0, -r * 0.6, r, '#67caff');
      polygon(ctx, [0, -r, 0, 0, -r * 0.43, 0], '#e1ffff');
    } else {
      ctx.globalCompositeOperation = 'lighter';
      if (p.kind === 'spark') {
        ctx.rotate(Math.atan2(p.vy, p.vx));
        const length = 3 + Math.hypot(p.vx, p.vy) * 0.05;
        glow(ctx, 0, 0, 4 * r, p.color);
        polygon(ctx, [-length, 0, 0, -r, 2, 0, 0, r], p.color);
        polygon(ctx, [-length * 0.6, 0, 0, -r / 2, 1, 0, 0, r / 2], '#fffce7');
      } else if (p.kind === 'flash') {
        glow(ctx, 0, 0, r * 1.5, p.color);
        glow(ctx, 0, 0, r * 0.76, '#ffffff');
      } else if (p.kind === 'ring') {
        ctx.beginPath();
        ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 1 + 2.5 * fade;
        ctx.stroke();
        ctx.globalAlpha *= 0.24;
        ctx.lineWidth *= 4;
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  #drawEnemyProjectile(ctx, p, time) {
    const r = p.radius;
    ctx.save();
    ctx.translate(p.x, p.y);
    // 局部正 Y 指向飞行方向。
    ctx.rotate(Math.atan2(-p.vx, p.vy));
    switch (p.kind) {
      case 'fireball':
      case 'meteor':
      case 'imperial_fire': {
        const imperial = p.kind === 'imperial_fire';
        const meteor = p.kind === 'meteor';
        const color = imperial ? '#ffd166' : meteor ? '#ff4317' : '#ff8526';
        const tail = (meteor ? 4.4 : 3.2) * r;
        glow(ctx, 0, 0, 3 * r, color);
        polygon(ctx, [-r, 0, -r, -2 * r, -r * 0.45, -r, 0, -tail, r * 0.7, -r, r, 0],
          imperial ? '#e61d42' : '#e74013', color);
        box(ctx, -r, -r, 2 * r, 2 * r, r, imperial ? '#ad1531' : '#b22509', color);
        drawIcon(ctx, 'flame', 0, 0, 2 * r, imperial ? GOLD : color);
        glow(ctx, 0, r * 0.35, r * 0.73, '#fffce6');
        if (imperial) {
          for (const x of [-r, r]) polygon(ctx, [0, r, x * 1.55, -r, x, r * 0.6], GOLD);
        }
        break;
      }
      case 'bloodbolt':
        glow(ctx, 0, -r, r * 3, '#ff164b');
        polygon(ctx, [-r, 0, 0, -4 * r, r, 0], '#ac0025', '#ff5277');
        box(ctx, -r, -r, r * 2, r * 2, r, '#bf0039', '#ff97ad');
        glow(ctx, -2, -2, r * 0.8, '#fff4fd');
        break;
      case 'necrobolt':
        glow(ctx, 0, 0, r * 3, '#00ff99');
        polygon(ctx, [-r, 0, 0, -2.8 * r, r, 0], '#0ab779');
        drawIcon(ctx, 'skull', 0, 0, r * 2.4, '#97ffb3');
        break;
      case 'boulder':
        ctx.rotate(time * 5);
        ctx.scale(r / 10, r / 10);
        polygon(ctx, [-10, -4, -6, -10, 3, -9, 10, -2, 7, 7, -2, 10, -9, 5], '#79645a', '#36292a', 2);
        polygon(ctx, [-9, -4, -5, -9, 3, -8, 1, -3, -5, 1], '#d4b493');
        polygon(ctx, [-4, 4, 1, -2, 8, -2, 6, 6, -2, 9], '#493e43');
        break;
      case 'icelance':
        glow(ctx, 0, 0, 3 * r, '#39dfff');
        polygon(ctx, [0, 2.3 * r, -r, -r, 0, -2 * r, r, -r], '#32bdeb', '#c2ffff');
        polygon(ctx, [0, 2.3 * r, 0, -2 * r, r * 0.62, -r], '#ffffff');
        break;
      case 'voidorb':
        glow(ctx, 0, 0, r * 3.4, '#b53fff');
        box(ctx, -r, -r, r * 2, r * 2, r, '#190537', '#edafff');
        ctx.rotate(time * 4);
        ctx.scale(1, 0.4);
        ctx.beginPath();
        ctx.arc(0, 0, r * 1.8, 0, Math.PI * 2);
        ctx.strokeStyle = '#efc7ff';
        ctx.lineWidth = 1.8;
        ctx.stroke();
        break;
      case 'darkwave':
        glow(ctx, 0, 0, 2 * r, '#e23549');
        ctx.beginPath();
        ctx.moveTo(-1.6 * r, -r);
        ctx.quadraticCurveTo(0, r, 1.6 * r, -r);
        ctx.quadraticCurveTo(0, 2.6 * r, -1.6 * r, -r);
        ctx.fillStyle = '#a91437';
        ctx.fill();
        ctx.strokeStyle = GOLD;
        ctx.lineWidth = 1.8;
        ctx.stroke();
        break;
      default:
        glow(ctx, 0, 0, r * 2.5, '#ddcbaf');
        drawIcon(ctx, 'skull', 0, 0, r * 2.5, IVORY);
    }
    ctx.restore();
  }

  #renderBattlefield(ctx, e, lang) {
    ctx.save();
    if (e.screenShake > 0 && e.scene === 'playing') {
      const amp = Math.min(6, e.screenShake * 16);
      ctx.translate(Math.sin(e.time * 119) * amp * 0.5, Math.cos(e.time * 151) * amp * 0.5);
    }
    this.#drawLandscape(ctx, e.getActiveMapKey());
    for (const zone of e.spellZones) this.#drawZone(ctx, zone);
    this.#drawWall(ctx, e.time, e.wallHp / e.maxWallHp, e.wallHitFlash);
    for (const p of e.particles) if (p.kind === 'dust') this.#drawParticle(ctx, p);
    const sortedMonsters = [...e.monsters].sort((a, b) => a.y - b.y);
    for (const m of sortedMonsters) this.#drawMonster(ctx, m, e.time);
    for (const fx of e.attackEffects) this.#drawAttackEffect(ctx, fx);
    for (const p of e.enemyProjectiles) this.#drawEnemyProjectile(ctx, p, e.time);
    for (const a of e.arrows) {
      const type = ARROW_TYPES[a.type];
      ctx.save();
      ctx.translate(a.x, a.y);
      ctx.rotate(a.angle + Math.PI / 2);
      polygon(ctx, [-2.5, 0, 0, 31, 2.5, 0], type.trailColor);
      box(ctx, -1.1, 0, 2.2, 15, 1, type.color, '#392e26');
      glow(ctx, 0, -1, 7, type.color);
      polygon(ctx, [0, -7, -3, 2, 0, 0, 3, 2], IVORY, type.color);
      ctx.restore();
    }
    for (const p of e.particles) if (p.kind === 'smoke') this.#drawParticle(ctx, p);
    for (const spell of e.spells) this.#drawSpell(ctx, spell, e.time);
    for (const arc of e.lightningArcs) this.#drawLightning(ctx, arc);
    for (const p of e.particles) if (p.kind !== 'smoke' && p.kind !== 'dust') this.#drawParticle(ctx, p);
    this.#drawTurret(ctx, e.aimAngle, e.recoil, e.scene === 'playing');
    for (const t of e.floatingTexts) {
      ctx.globalAlpha = Math.min(1, 2 * t.life / t.maxLife);
      const margin = lang === 'en' ? Math.max(30, t.text.length * 5) : 30;
      const x = Math.max(margin, Math.min(LOGICAL_W - margin, t.x));
      text(ctx, t.text, x, t.y + 1, 13, INK);
      text(ctx, t.text, x, t.y, 13, t.color);
    }
    ctx.restore();

    const flash = e.screenFlash;
    if (flash.life > 0) {
      ctx.save();
      ctx.globalAlpha *= flash.alpha * flash.life / flash.maxLife;
      ctx.fillStyle = flash.color;
      ctx.fillRect(0, 0, LOGICAL_W, WALL_Y + 30);
      ctx.restore();
    }
  }

  // --- 战斗仪表与指挥台 ---

  #bar(ctx, x, y, w, h, ratio, top, bottom) {
    const r = Math.min(h / 2, 5);
    box(ctx, x, y, w, h, r, '#080e16', '#79808a');
    const filled = (w - 2) * Math.max(0, Math.min(1, ratio));
    if (filled > 0) {
      box(ctx, x + 1, y + 1, filled, h - 2, r - 1, gradient(ctx, y, h, [top, bottom]));
      box(ctx, x + 1, y + 1, filled, (h - 2) * 0.35, r - 1, 'rgba(255,255,255,0.22)');
    }
  }

  #drawBossBar(ctx, boss, y, lang) {
    const major = boss.bossTier === 'major';
    const ratio = boss.hp / boss.maxHp;
    if (!major) {
      this.#drawBeveledPanel(ctx, 34, y, 292, 30, 'gold', false);
      box(ctx, 37, y + 3, 286, 24, 6, gradient(ctx, y, 30, ['#732c35', '#291425']));
      drawIcon(ctx, boss.shieldBuffTimer > 0 ? 'shield' : 'skull', 51, y + 15, 18, GOLD);
      const barX = lang === 'en' ? 168 : 131;
      text(ctx, boss.name, 65, y + 15, 12, IVORY, 'left', barX - 69);
      this.#bar(ctx, barX, y + 9, 313 - barX, 12, ratio, '#ff8163', '#ad1b3c');
      return;
    }
    this.#drawBeveledPanel(ctx, 32, y, 296, 38, 'gold', false);
    box(ctx, 35, y + 3, 290, 32, 6, gradient(ctx, y, 38, ['#542034', '#170f21']));
    for (const x of [36, 324]) {
      for (const cy of [y + 5, y + 33]) {
        polygon(ctx, [x - 5, cy, x, cy - 5, x + 5, cy, x, cy + 5], GOLD, '#864220');
        polygon(ctx, [x - 2, cy, x, cy - 3, x + 2, cy, x, cy + 3], '#ab1936');
      }
    }
    box(ctx, 45, y + 5, 64, 14, 7, '#802c30', '#d79d4e');
    text(ctx, boss.bossTitle, 77, y + 12, 10, GOLD, 'center', 58);
    text(ctx, boss.name, 116, y + 12, lang === 'en' ? 11 : 13, IVORY, 'left', 92);
    if (boss.shieldBuffTimer > 0) drawIcon(ctx, 'shield', 219, y + 12, 15, '#9beeff');
    text(ctx, `${Math.ceil(boss.hp)}/${boss.maxHp}`, 314, y + 12, 11, IVORY, 'right', 83);
    this.#bar(ctx, 45, y + 22, 270, 10, ratio, '#ff8251', '#b80f34');
    for (const threshold of boss.phaseThresholds || []) {
      const x = 46 + 268 * threshold;
      ctx.fillStyle = '#fff7c6';
      ctx.fillRect(x - 0.8, y + 22, 1.6, 10);
      polygon(ctx, [x - 3, y + 21, x, y + 25, x + 3, y + 21], GOLD, '#8d4726', 0.6);
    }
  }

  #drawHud(ctx, e, lang) {
    this.#drawBeveledPanel(ctx, -4, -4, 368, TOP_HUD_H + 4, 'gold', false);
    const wave = e.mode === 'stage'
      ? t(lang, 'waveHud', { id: e.stageId, wave: e.waveIndex + 1, total: e.totalWaves })
      : t(lang, 'endlessHud', { wave: e.waveIndex + 1 });
    text(ctx, wave, 12, 22, 14, GOLD, 'left', 126);
    text(ctx, t(lang, 'score', { score: e.score }), 181, 22, 14, IVORY, 'center', 78);
    this.#coinPill(ctx, 227, 8.5, e.runCoins, 77);
    this.#drawStyledButton(ctx, 'pause_btn', 313, 4, 39, 34, '', { icon: 'pause' });

    let hudY = 54;
    for (const boss of e.monsters) {
      if (!boss.isBoss || boss.hp <= 0) continue;
      this.#drawBossBar(ctx, boss, hudY, lang);
      hudY += boss.bossTier === 'major' ? 42 : 34;
    }
    const warning = e.bossWarningTimer > 0;
    if (warning || e.bannerTimer > 0) {
      const y = Math.max(64, hudY + 6);
      let message = e.bannerMessage;
      if (warning) {
        message = t(lang, 'warning');
        if (e.bossWarningName) {
          message = t(lang, e.bossWarningTier === 'major' ? 'bossBannerMajor' : 'bossBannerMid', {
            title: e.bossWarningTitle || t(lang, 'lord'), name: e.bossWarningName,
          });
        }
      }
      ctx.save();
      ctx.globalAlpha = Math.min(1, (warning ? e.bossWarningTimer : e.bannerTimer) * 5);
      polygon(ctx, [42, y, 318, y, 307, y + 16, 318, y + 32, 42, y + 32, 53, y + 16],
        warning ? '#81261e' : 'rgba(11,20,33,0.88)', '#d7a855');
      text(ctx, message, 180, y + 16, 14, GOLD, 'center', 233);
      ctx.restore();
    }
    this.#drawCommandDeck(ctx, e, lang);
  }

  #drawCommandDeck(ctx, e, lang) {
    const y = HUD_BOTTOM_Y;
    const safeY = LOGICAL_H - BANNER_SAFE_H;
    this.#drawBeveledPanel(ctx, -4, y, 368, LOGICAL_H - y + 5, 'gold', false);
    const ratio = e.wallHp / e.maxWallHp;
    const [hi, lo] = ratio > 0.5 ? ['#65e596', '#11613e']
      : ratio > 0.25 ? ['#ffc657', '#9c4f18'] : ['#ff7153', '#a12531'];
    ctx.save();
    if (e.wallHitFlash > 0) {
      ctx.shadowColor = '#ff3030';
      ctx.shadowBlur = 10 * e.wallHitFlash / 0.16;
    }
    const rim = e.wallHitFlash > 0 ? '#ff4040' : gradient(ctx, y + 6, 19, METALS.gold);
    box(ctx, 14, y + 6, 332, 19, 6, rim, INK);
    this.#bar(ctx, 16, y + 8, 328, 15, ratio, hi, lo);
    ctx.shadowColor = '#05111b';
    ctx.shadowBlur = 3;
    ctx.shadowOffsetY = 1;
    drawIcon(ctx, 'shield', 30, y + 15.5, 17);
    text(ctx, t(lang, 'wallHp', { hp: Math.ceil(e.wallHp), max: e.maxWallHp }), 180, y + 16, 13, '#ffffff');
    ctx.restore();

    const retro = e.save.settings.controlMode === 'retro';
    const top = y + 31;
    if (retro) {
      for (const [id, x, dir] of [['retro_left', 7, -1], ['retro_right', 305, 1]]) {
        this.#drawStyledButton(ctx, id, x, top, 48, 50, dir < 0 ? '◀' : '▶',
          { accent: 'gold', tone: e.retroRotateDir === dir ? 'blue' : 'iron', size: 20 });
      }
    }
    SKILL_ARROW_ORDER.forEach((id, i) => {
      const x = retro ? 61 + i * 81 : 14 + i * 113;
      const w = retro ? 76 : 106;
      this.#drawSkillCard(ctx, e, id, x, top, w, i + 1, lang);
      this.#addButton('cast_skill', x, top, w, 50, id);
    });
    ctx.fillStyle = INK;
    ctx.fillRect(0, safeY, LOGICAL_W, BANNER_SAFE_H);
    if (webSdk.hasBannerSlot()) text(ctx, t(lang, 'adSpace'), 180, safeY + BANNER_SAFE_H / 2, 10, '#54657b');
  }

  #drawSkillCard(ctx, e, id, x, top, w, hotkey, lang) {
    const skill = ARROW_TYPES[id];
    const locked = !e.isSkillUnlocked(id);
    const cd = e.skillCooldowns[id];
    const ready = !locked && cd <= 0;
    const compact = w < 90;
    const cx = x + w / 2;
    const color = locked ? '#899db4' : skill.color;
    ctx.save();
    ctx.translate(0, top);
    box(ctx, x, 1, w, 50, 7, '#060c16');
    const casting = e.castHighlightTimer > 0 && e.lastCastArrow === id;
    if (ready || casting) {
      ctx.shadowBlur = casting ? 10 : 6;
      ctx.shadowColor = skill.trailColor;
    }
    box(ctx, x, 0, w, 50, 7, ready || casting ? color : '#53657b', INK);
    ctx.shadowBlur = 0;
    box(ctx, x + 2, 2, w - 4, 46, 5, gradient(ctx, 2, 46, locked ? BUTTONS.muted : BUTTONS.iron));
    if (ready) {
      glow(ctx, cx - 17, 19, 24, skill.trailColor);
      box(ctx, x + 8, 1, w - 16, 1, 0.5, IVORY);
    }
    if (ready || locked) {
      drawIcon(ctx, SKILL_ICONS[id], cx - 22, 16, compact ? 16 : 20, color);
      const labelWidth = lang === 'en' ? (compact ? 26 : 37) : LOGICAL_W;
      text(ctx, getArrowLabel(id, lang), compact ? cx : cx + 5, 17, compact ? 12 : 14,
        locked ? STEEL : IVORY, 'center', labelWidth);
      if (locked) {
        box(ctx, cx - 28, 28, 56, 16, 8, INK);
        drawIcon(ctx, 'lock', cx - 19, 36, 13, STEEL);
        text(ctx, t(lang, 'locked'), cx + 7, 36, 11, STEEL, 'center', lang === 'en' ? 37 : LOGICAL_W);
      } else {
        text(ctx, t(lang, 'cast'), cx, 36, 11, '#f2f7fc');
      }
    } else {
      const height = 46 * cd / e.skillMaxCooldowns[id];
      ctx.fillStyle = 'rgba(3,8,19,0.77)';
      ctx.fillRect(x + 2, 2, w - 4, height);
      ctx.fillStyle = skill.trailColor;
      ctx.fillRect(x + 2, 2 + height, w - 4, 1);
      drawIcon(ctx, SKILL_ICONS[id], x + 12, 12, 14, color);
      ctx.shadowColor = INK;
      ctx.shadowBlur = 4;
      text(ctx, `${Math.max(0.1, cd).toFixed(1)}s`, cx, compact ? 30 : 25, 18, '#ffffff');
      ctx.shadowBlur = 0;
    }
    box(ctx, x + w - 23, 5, 19, 14, 6, INK);
    text(ctx, `[${hotkey}]`, x + w - 13.5, 12, 10, ready ? color : STEEL);
    ctx.restore();
  }

  // --- 暂停、复活、结算和开发模拟广告 ---

  #renderModal(ctx, e, lang) {
    // 移除被遮挡的暂停、转向与技能热区。
    this.buttons = [];
    ctx.fillStyle = 'rgba(4,9,19,0.76)';
    ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
    const action = (id, y, label, icon, tone = 'iron') =>
      this.#drawStyledButton(ctx, id, 62, y, 236, 43, label, { icon, tone, size: 15 });
    const title = (label, y, color = GOLD) => text(ctx, label, 180, y, 23, color, 'center', 260, DISPLAY);

    switch (e.scene) {
      case 'paused': {
        this.#drawBeveledPanel(ctx, 35, 139, 290, 343, 'gold');
        title(t(lang, 'pause'), 179);
        action('resume_btn', 211, t(lang, 'resume'), 'play', 'red');
        const { controlMode, muted } = e.save.settings;
        action('toggle_mode', 266, controlMode === 'retro' ? t(lang, 'useTouch') : t(lang, 'useKeys'), 'rapid');
        action('toggle_mute', 321, muted ? t(lang, 'unmute') : t(lang, 'mute'), muted ? 'soundOff' : 'soundOn');
        this.#drawStyledButton(ctx, 'toggle_lang', 130, 371, 100, 27, t(lang, 'language'),
          { pill: true, accent: 'gold', size: 13 });
        action('quit_menu', 405, t(lang, 'menu'), 'back');
        break;
      }
      case 'revivePrompt':
        this.#drawBeveledPanel(ctx, 31, 144, 298, 338, 'gold');
        drawIcon(ctx, 'shield', 180, 188, 50);
        title(t(lang, 'breached'), 237, '#ffaf83');
        text(ctx, t(lang, 'repair'), 180, 276, 13, IVORY, 'center', lang === 'en' ? 265 : LOGICAL_W);
        text(ctx, t(lang, 'refresh'), 180, 301, 12, STEEL, 'center', lang === 'en' ? 265 : LOGICAL_W);
        action('revive_ad', 333, t(lang, 'revive'), 'adVideo', 'red');
        action('revive_decline', 397, t(lang, 'decline'), 'back');
        break;
      case 'settlement': {
        this.#drawBeveledPanel(ctx, 27, 76, 306, 484, 'gold');
        drawIcon(ctx, e.victory ? 'trophy' : 'skull', 180, 126, 54, e.victory ? GOLD : '#ff9a76');
        title(e.victory ? t(lang, 'win') : t(lang, 'defeat'), 175);
        const stage = e.mode === 'stage' ? t(lang, 'stage', { id: e.stageId })
          : t(lang, 'endlessResult', { wave: e.waveIndex + 1 });
        text(ctx, t(lang, 'result', { stage, score: e.score, kills: e.kills }),
          180, 213, 13, STEEL, 'center', lang === 'en' ? 278 : LOGICAL_W);
        this.#coinPill(ctx, 119, 238, `+${e.runCoins}`, 122);
        if (!e.doubleCoinsClaimed && e.runCoins > 0) {
          action('double_coins', 286, t(lang, 'double'), 'adVideo', 'blue');
        } else {
          text(ctx, e.doubleCoinsClaimed ? t(lang, 'doubled') : t(lang, 'noCoins'), 180, 307, 13, STEEL);
        }
        const next = e.victory && e.mode === 'stage' && e.stageId < STAGES.length;
        action(next ? 'next_stage' : 'retry_stage', 349, next ? t(lang, 'nextStage', { id: e.stageId + 1 }) : t(lang, 'retry'), 'play', 'red');
        this.#drawStyledButton(ctx, 'settle_armory', 62, 407, 113, 41, t(lang, 'armory'), { icon: 'sword', accent: 'gold' });
        this.#drawStyledButton(ctx, 'menu_share', 185, 407, 113, 41, t(lang, 'share'), { icon: 'share' });
        action('quit_menu', 481, t(lang, 'menu'), 'back');
        break;
      }
      case 'mockAd': {
        const ad = e.mockAdState;
        this.#drawBeveledPanel(ctx, 32, 206, 296, 224, 'gold');
        title(t(lang, 'video'), 247);
        text(ctx, ad.slot === 'revive' ? t(lang, 'mockRevive') : t(lang, 'mockDouble'), 180, 284, 13, STEEL);
        this.#bar(ctx, 62, 312, 236, 12, 1 - ad.remaining / ad.duration, GOLD, '#bd6726');
        action('mock_ad_skip', 352, t(lang, 'mockSkip'), 'adVideo', 'blue');
        break;
      }
    }
  }
}
