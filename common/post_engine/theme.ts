/**
 * 图文全局配置读取层 —— 真源只有一份：`out/post/theme.json`。
 *
 * 想改什么就改那份 JSON，这里只负责「读出来 + 给类型 + 做默认值合并」：
 *   canvas / colors        → 默认画布（尺寸、底色、字体、安全区、6×3 网格）与三级语义色
 *   metalGradient          → 预设里 metal:true 的金属渐变
 *   overlay                → 底图压暗遮罩
 *   chrome                 → 9:15 可视框 + 页眉/页码/页脚贴哪个角、用哪个文本预设
 *   presets                → 文本预设表（h1/lead/label/card-title…），所有文字靠 style 引用
 *   cards                  → 卡片配方的可调参数（结构在 post_engine/cards）
 *   leader / debug         → 引线默认样式、参考线颜色
 *
 * ⚠️ TS 只能校验这里声明的接口，改 JSON 字段名时记得同步下面的 interface。
 *    画幅尺寸（TemplatePage 组合的 width/height）也从 canvas 取，改尺寸只改这一处。
 */

import themeJson from "../../out/post/theme.json";
import type {
  CanvasSpec,
  ChromeFrameSpec,
  ColorTokens,
  ColorValue,
  TextStyleProps,
} from "./types";

export type ChromeCorner = "top-left" | "top-right" | "bottom-left" | "bottom-right";

/** 一个 chrome 槽位：贴哪个角 + 默认文本预设（scene.json 里可再覆盖样式） */
export interface ChromeSlotSpec {
  corner: ChromeCorner;
  preset?: string;
  /** 单独微调这一槽位的内缩，省略取 chrome.frame.insetX/insetY */
  insetX?: number;
  insetY?: number;
}

export interface ChromeTheme {
  frame: ChromeFrameSpec;
  slots: Record<string, ChromeSlotSpec>;
}

/** 文本预设 = 完整样式字段 + 可选继承 */
export type TextPreset = TextStyleProps & { extends?: string };

/** 卡片配方的皮（结构由 common/post_engine/cards/<名字>.ts 决定） */
export interface CardThemeSpec {
  pad: number;
  accentBar: number;
  accent: ColorValue;
  panel?: { color?: ColorValue; gradient?: { angle?: number; stops: string[] } };
  hairline: string;
  rule: string;
  /** 槽位名 → 文本预设名 */
  slots: Record<string, string>;
  gap?: number;
  [extra: string]: unknown;
}

export interface LeaderTheme {
  width: number;
  color: ColorValue;
  /** 直角折线默认走法 */
  via: "h" | "v";
  dot: "none" | "start" | "end" | "both";
  dotRadius: number;
  dashed: boolean;
}

export interface PostTheme {
  canvas: CanvasSpec;
  colors: ColorTokens;
  metalGradient: { angle?: number; stops: string[] };
  overlay: { scrim: string };
  chrome: ChromeTheme;
  presets: Record<string, TextPreset>;
  cards: Record<string, CardThemeSpec>;
  leader: LeaderTheme;
  debug: { gridLine: string; safeArea: string; frame: string };
}

/** 原样导出，方便在 Studio/脚本里直接看整份配置 */
export const postTheme = themeJson as unknown as PostTheme;

/** 模板引擎的默认画布（compose id 的宽高也从这里取） */
export const templateCanvas: CanvasSpec = postTheme.canvas;
export const templateColors: ColorTokens = postTheme.colors;
export const metalGradient = postTheme.metalGradient;
export const overlay = postTheme.overlay;
export const chromeTheme: ChromeTheme = postTheme.chrome;
export const textPresets: Record<string, TextPreset> = postTheme.presets;
export const cardThemes: Record<string, CardThemeSpec> = postTheme.cards;
export const leaderTheme: LeaderTheme = postTheme.leader;
export const debugTheme = postTheme.debug;

/** 合并画布：scene.json 只写想改的字段（含 safe/grid 内部），其余走 theme.json 默认 */
export function mergeCanvas(base: CanvasSpec, patch?: Partial<CanvasSpec>): CanvasSpec {
  if (!patch) return base;
  return {
    ...base,
    ...patch,
    safe: { ...base.safe, ...patch.safe },
    grid: { ...base.grid, ...patch.grid },
  };
}

/** 合并配色：同理，按语义色逐级覆盖 */
export function mergeColors(base: ColorTokens, patch?: Partial<ColorTokens>): ColorTokens {
  if (!patch) return base;
  return {
    primary: { ...base.primary, ...patch.primary },
    secondary: { ...base.secondary, ...patch.secondary },
    tertiary: { ...base.tertiary, ...patch.tertiary },
  };
}
