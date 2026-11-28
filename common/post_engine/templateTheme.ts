/**
 * 图文模板引擎的画布/网格换算（纯函数，不含样式，也不含数值常量 —— 数值全在 out/post/theme.json）。
 *
 * 链路：画布 → safeRect（安全区）→ gridMetrics（单元格尺寸）→ gridRect / gridPoint（某个 span 的矩形 / 某个网格点）。
 * 坐标 1 基、含起含止；行/列允许小数（如 row 4.75），用于网格内微调。
 *
 * ⚠️ gridRect 的 to.row 与 gridPoint 的 row 是同一套线性映射但含义不同：
 *    rect 的 to 指「那一格的右下边」，point 指「那一格的左上角」。所以想贴某个 span 的底边，
 *    point 要写成该 span 的下一个行号减去一点点（见 CONTRACT.md 的引线小节）。
 */

import type { CanvasSpec, ChromeFrameSpec, GridPos, GridSpan, Rect, SafeAreaSpec } from "./types";

export type { Rect } from "./types";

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

/**
 * 居中可视框（像素）：在画布里等比居中放一个 ratioW:ratioH 的矩形，取还能放下的最大尺寸。
 * 小红书全屏图上下会被裁，页眉/页码/页脚收在这个框里才不会被吃掉。
 * 1620×3366 配 9:15 → 1620×2700，上下各空 333。
 */
export function centerFrame(canvas: CanvasSpec, f: ChromeFrameSpec): Rect {
  const w = Math.min(canvas.width, (canvas.height * f.ratioW) / f.ratioH);
  const h = (w * f.ratioH) / f.ratioW;
  return { x: (canvas.width - w) / 2, y: (canvas.height - h) / 2, w, h };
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

/**
 * 网格点 → 像素点（引线端点用）：row/col 指向「该单元格的左上角」，
 * 写 2.5 就是沿轴外插半个单元格，可以贴着某个 span 的边角对位。
 */
export function gridPoint(pos: GridPos, m: GridMetrics): { x: number; y: number } {
  return {
    x: m.originX + (pos.col - 1) * (m.cellW + m.gutter),
    y: m.originY + (pos.row - 1) * (m.cellH + m.gutter),
  };
}
