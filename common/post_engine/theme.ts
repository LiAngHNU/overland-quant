/**
 * 图文（post）全局配置读取层 —— 真源只有一份：`out/post/theme.json`。
 *
 * 想改什么就改那份 JSON，这里只负责「读出来 + 给类型 + 做默认值合并」：
 *   template.canvas / template.colors → 模板引擎的默认画布、安全区、网格、配色
 *   template.metalGradient           → metal:true 的金属渐变
 *   template.overlay                 → 底图遮罩、卡片托板、分隔线
 *   chrome / text / feature / annotation → 各元素的默认字号与位置（scene.json 可逐页覆盖）
 *   magazine                          → 上一代 1080×1920 固定版式（postTheme.ts 用）
 *
 * ⚠️ TS 只能校验这里声明的接口，改 JSON 字段名时记得同步下面的 interface。
 *    画幅尺寸（TemplatePage 组合的 width/height）也从 template.canvas 取，改尺寸只改一处。
 */

import themeJson from "../../out/post/theme.json";
import type { CanvasSpec, ColorLevel, ColorRole, ColorTokens } from "./types";

export interface ChromeTheme {
  headerSize: number;
  headerTracking: number;
  pageNumSize: number;
  footerSize: number;
  bandFactor: number;
  bandNudgeTop: number;
  bandNudgeBottom: number;
  headerLevel: ColorLevel;
  footerLevel: ColorLevel;
}

export interface TextTheme {
  headingLineHeight: number;
  bodyLineHeight: number;
  flowBodyRows: number;
  flowHeadingRows: number;
}

export interface FeatureTheme {
  indexSize: number;
  titleSize: number;
  bodySize: number;
  valueSize: number;
  microRatio: number;
  pad: number;
  titleLineHeight: number;
  bodyLineHeight: number;
  bodyLevel: ColorLevel;
  accent: ColorRole;
}

export interface AnnotationTheme {
  size: number;
  valueRatio: number;
  indexRatio: number;
  captionExtend: number;
}

export interface OverlayTheme {
  scrim: string;
  annotationBand: string;
  featurePanel: string;
  hairline: string;
  rule: string;
}

export interface PostTheme {
  template: {
    canvas: CanvasSpec;
    colors: ColorTokens;
    metalGradient: { stops: string[] };
    overlay: OverlayTheme;
  };
  chrome: ChromeTheme;
  text: TextTheme;
  feature: FeatureTheme;
  annotation: AnnotationTheme;
  magazine: {
    width: number;
    height: number;
    font: string;
    grid: { marginX: number; marginY: number; columns: number; gutter: number };
    colors: Record<"bg" | "ink" | "red" | "cyan" | "gray" | "line" | "stripe", string>;
    typeScale: Record<"focus" | "data" | "title" | "subtitle" | "body" | "label" | "micro", number>;
  };
}

/** 原样导出，方便在 Studio/脚本里直接看整份配置 */
export const postTheme = themeJson as unknown as PostTheme;

export const templateCanvas: CanvasSpec = postTheme.template.canvas;
export const templateColors: ColorTokens = postTheme.template.colors;
export const metalStops: string[] = postTheme.template.metalGradient.stops;
export const overlay: OverlayTheme = postTheme.template.overlay;
export const chrome: ChromeTheme = postTheme.chrome;
export const textTheme: TextTheme = postTheme.text;
export const featureTheme: FeatureTheme = postTheme.feature;
export const annotationTheme: AnnotationTheme = postTheme.annotation;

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
