/**
 * 图文模板引擎的画布/网格/配色计算工具（纯函数，不含数值常量）。
 *
 * 默认画布、安全区比例、网格行列、配色与金属渐变都来自 out/post/theme.json（见 theme.ts）；
 * 这里只负责把它们换算成绝对像素：
 *   画布 → safeRect（安全区）→ gridMetrics（单元格尺寸）→ gridRect（某个 span 的矩形）。
 * 坐标 1 基、含起含止；行/列允许小数（如 row 4.75），用于网格内微调。
 */

import type { CSSProperties } from "react";
import { metalStops } from "./theme";
import type {
  CanvasSpec,
  ColorLevel,
  ColorRole,
  ColorTokens,
  GridSpan,
  SafeAreaSpec,
  Segment,
} from "./types";

/** 思源黑体（本地已加载）；粗体=900，斜体用 skewX 合成 */
export const TEMPLATE_FONT = "'Noto Sans SC', system-ui, -apple-system, sans-serif";

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** 安全区矩形（像素） */
export function safeRect(canvas: CanvasSpec): Rect {
  const s: SafeAreaSpec = canvas.safe;
  const x = canvas.width * s.left;
  const y = canvas.height * s.top;
  return {
    x,
    y,
    w: canvas.width * (1 - s.left - s.right),
    h: canvas.height * (1 - s.top - s.bottom),
  };
}

export interface GridMetrics {
  originX: number;
  originY: number;
  cellW: number;
  cellH: number;
  gutter: number;
  rows: number;
  cols: number;
}

export function gridMetrics(canvas: CanvasSpec): GridMetrics {
  const sr = safeRect(canvas);
  const { rows, cols, gutter } = canvas.grid;
  return {
    originX: sr.x,
    originY: sr.y,
    cellW: (sr.w - (cols - 1) * gutter) / cols,
    cellH: (sr.h - (rows - 1) * gutter) / rows,
    gutter,
    rows,
    cols,
  };
}

/** 把网格跨度换算成绝对像素矩形 */
export function gridRect(span: GridSpan, m: GridMetrics): Rect {
  const { from, to } = span;
  const x = m.originX + (from.col - 1) * (m.cellW + m.gutter);
  const y = m.originY + (from.row - 1) * (m.cellH + m.gutter);
  const w = (to.col - from.col + 1) * m.cellW + (to.col - from.col) * m.gutter;
  const h = (to.row - from.row + 1) * m.cellH + (to.row - from.row) * m.gutter;
  return { x, y, w, h };
}

/** 语义色 → 具体色值（默认取 mid 级） */
export function resolveColor(colors: ColorTokens, role?: ColorRole, level: ColorLevel = "mid"): string {
  if (!role) return colors.primary.mid;
  return colors[role][level];
}

/** 由 emphasis 生成文字样式（斜体用 skewX 合成，避免伪斜；tracking 为字间距 em） */
export function textStyle(opts: {
  size: number;
  color: string;
  bold?: boolean;
  italic?: boolean;
  lineHeight?: number;
  tracking?: number;
  opacity?: number;
}): CSSProperties {
  return {
    fontFamily: TEMPLATE_FONT,
    fontSize: opts.size,
    lineHeight: opts.lineHeight ?? 1.05,
    fontWeight: opts.bold ? 900 : 400,
    color: opts.color,
    opacity: opts.opacity,
    letterSpacing: opts.tracking !== undefined ? `${opts.tracking}em` : undefined,
    transform: opts.italic ? "skewX(-8deg)" : undefined,
    transformOrigin: "left top",
    whiteSpace: "pre-wrap",
  };
}

/** 分段着色的基础样式入参：默认色/字重来自元素，段内可覆盖 */
export function segmentColor(
  colors: ColorTokens,
  seg: Segment,
  baseRole?: ColorRole,
  baseLevel?: ColorLevel,
): string {
  return resolveColor(colors, seg.role ?? baseRole, seg.level ?? baseLevel ?? "mid");
}

/** 金属光泽渐变（上亮下暗的银灰），配合 background-clip:text 体现「金属光泽灰」。
 *  stop 列表来自 out/post/theme.json → template.metalGradient.stops。 */
export const METALLIC_TEXT: CSSProperties = {
  backgroundImage: `linear-gradient(180deg, ${metalStops.join(", ")})`,
  WebkitBackgroundClip: "text",
  backgroundClip: "text",
  WebkitTextFillColor: "transparent",
  color: "transparent",
};
