/**
 * 游戏核心常量与竖屏逻辑坐标系配置 (360 x 640)
 */
export const GAME_TITLE = '魔弩守城：冰火防线';

export const LOGICAL_W = 360;
export const LOGICAL_H = 640;

export const TOP_HUD_H = 44;
export const BATTLE_TOP = 50;
export const WALL_Y = 472;
export const WALL_H = 38;
export const CROSSBOW_X = 180;
export const CROSSBOW_Y = 492;
export const HUD_BOTTOM_Y = 514;
export const BANNER_SAFE_H = 44;

// 向上为 -PI / 2，允许左右约 ±71.6° 范围瞄准
export const MIN_AIM_ANGLE = -Math.PI / 2 - 1.25;
export const MAX_AIM_ANGLE = -Math.PI / 2 + 1.25;

// 诺基亚复古左右按键转向角速度 (rad/s)
export const RETRO_ROTATE_SPEED = 2.35;

// 通关第 3 关后解锁无尽模式
export const ENDLESS_UNLOCK_STAGE = 3;
