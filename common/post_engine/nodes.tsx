/**
 * 基础元素的渲染件：每种元素 = 把 style.ts 解析出的样式铺到一个绝对定位矩形上。
 * 网格换算在 templateTheme.ts，图层顺序在 layouts.tsx，这里只出 DOM。
 *
 * 图层顺序：image → shape → chart → card → text → leader → chrome → 调试参考线。
 */

import React from "react";
import { AbsoluteFill, staticFile } from "remotion";
import { chromeTheme, debugTheme, leaderTheme } from "./theme";
import { centerFrame, gridMetrics, gridPoint, gridRect, safeRect, type GridMetrics, type Rect } from "./templateTheme";
import { colorOr, contractTextStyle, mergeStyle, pickStyle, resolveImage, resolvePreset, resolveShape, resolveText } from "./style";
import type {
  CanvasSpec,
  ChartElement,
  ChromeElement,
  ColorTokens,
  GridSpan,
  ImageElement,
  LeaderElement,
  ShapeElement,
  TextElement,
  TextRun,
  TextStyleProps,
} from "./types";

/** 一次渲染共用的上下文：合并后的画布/配色 + 页码 */
export interface RenderCtx {
  canvas: CanvasSpec;
  colors: ColorTokens;
  pageNo: number;
  total: number;
}

const VALIGN: Record<string, "flex-start" | "center" | "flex-end"> = {
  top: "flex-start",
  middle: "center",
  bottom: "flex-end",
};

/** run 的样式继承链：theme 预设（style 名）→ 元素级字段 → run 级字段；没写预设名就用 body */
export function mergeRun(base: TextStyleProps, run: Partial<TextRun>): TextStyleProps {
  return mergeStyle<TextStyleProps>(resolvePreset(run.style ?? base.style ?? "body"), base, pickStyle(run));
}

/** 字符串当单段文本，数组当富文本 —— 卡片槽位和 chrome 都吃这个 */
export const runsOf = (v: string | TextRun[] | undefined): TextRun[] =>
  v === undefined ? [] : typeof v === "string" ? [{ text: v }] : v;

// ── 富文本（所有文字最终都走这里）──

/**
 * run 里的 "\n" 要先切成行再渲染：带 transform（斜体/旋转）的 run 是 inline-block，
 * 让它自己跨行换行会把整段行距撑开 —— 换行只能发生在块级行上。
 * stack = true 时每个 run 自带一行。
 */
function toLines(runs: TextRun[], stack?: boolean): TextRun[][] {
  const out: TextRun[][] = [];
  for (const group of stack ? runs.map((r) => [r]) : [runs]) {
    let cur: TextRun[] = [];
    for (const run of group) {
      String(run.text ?? "")
        .split("\n")
        .forEach((p, i) => {
          if (i > 0) {
            out.push(cur);
            cur = [];
          }
          if (p !== "") cur.push({ ...run, text: p });
        });
    }
    out.push(cur);
  }
  return out;
}

export const RichText: React.FC<{
  base?: TextStyleProps;
  runs: TextRun[];
  ctx: RenderCtx;
  /** true = 每个 run 独占一行 */
  stack?: boolean;
}> = ({ base = {}, runs, ctx, stack }) => (
  <>
    {toLines(runs, stack).map((line, i) => {
      // 对齐（尤其 justify）必须写在块级行上，inline 的 span 写 textAlign 不生效
      const align = (line.length ? mergeRun(base, line[0]) : base).align;
      return (
        <div key={i} style={{ textAlign: align }}>
          {line.length === 0 ? (
            <span style={resolveText(mergeRun(base, {}), ctx.colors, ctx.canvas).css}>{"\u00A0"}</span>
          ) : (
            line.map((run, k) => {
              const { css, box } = resolveText(mergeRun(base, run), ctx.colors, ctx.canvas);
              if (!box) return <span key={k} style={css}>{run.text}</span>;
              // 底块和字形都得是 inline-block：外层留 inline 的话，
              // 背景按外层自己的字体 em 盒画（≈1em 高），字形却撑在 line-height 的行盒里，
              // 结果白底只盖住下半截。两层同高才包得住整行字。
              return (
                <span key={k} style={{ ...box, display: "inline-block" }}>
                  <span style={{ ...css, display: "inline-block" }}>{run.text}</span>
                </span>
              );
            })
          )}
        </div>
      );
    })}
  </>
);

// ── text ──

/**
 * 新契约：data 是一整段字符串，样式来自 contractTextStyle（字段或预设）。
 * 换行直接切块级行，避免带 transform 的 inline-block 自己跨行把行距撑开。
 */
export const ContractTextNode: React.FC<{ el: TextElement; rect: Rect; ctx: RenderCtx }> = ({ el, rect, ctx }) => {
  const { style, subscript } = contractTextStyle(el);
  const { css, box } = resolveText(style, ctx.colors, ctx.canvas);
  const align = style.align ?? "left";
  const size = style.size ?? 40;
  const lines = (el as unknown as { data: string }).data.split("\n");

  return (
    <div
      style={{
        position: "absolute",
        left: rect.x,
        top: rect.y,
        width: rect.w,
        height: rect.h,
        display: "flex",
        flexDirection: "column",
        justifyContent: VALIGN[style.verticalAlign ?? "middle"],
        overflow: "visible",
      }}
    >
      <div style={{ width: "100%", textAlign: align }}>
        {lines.map((line, i) => {
          const lineCss: React.CSSProperties = subscript
            ? {
                ...css,
                fontSize: size * 0.62,
                position: "relative",
                top: subscript === "UP" ? "-0.34em" : "0.2em",
              }
            : css;
          const glyph = (
            <span style={{ ...lineCss, display: "inline-block" }}>{line || "\u00A0"}</span>
          );
          return (
            <div key={i} style={{ textAlign: align }}>
              {box ? <span style={{ ...box, display: "inline-block" }}>{glyph}</span> : glyph}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const TextNode: React.FC<{ el: TextElement; rect: Rect; ctx: RenderCtx }> = ({ el, rect, ctx }) => {
  // 新契约 data 是字符串；旧页（001）data 是 TextRun[]，继续走 RichText
  if (typeof (el as { data?: unknown }).data === "string") {
    return <ContractTextNode el={el} rect={rect} ctx={ctx} />;
  }
  // 预设里的 verticalAlign 也要生效（如 note/body 贴顶），所以这里合并预设而不是只看元素字段
  const base = mergeStyle<TextStyleProps>(resolvePreset(el.style ?? "body"), pickStyle(el));
  const legacy = el as TextElement & { data: TextRun[]; stack?: boolean };
  return (
    <div
      style={{
        position: "absolute",
        left: rect.x,
        top: rect.y,
        width: rect.w,
        height: rect.h,
        display: "flex",
        flexDirection: "column",
        justifyContent: VALIGN[base.verticalAlign ?? "middle"],
        overflow: "visible",
      }}
    >
      <div style={{ textAlign: base.align }}>
        <RichText base={base} runs={legacy.data} ctx={ctx} stack={legacy.stack} />
      </div>
    </div>
  );
};

// ── image ──

export const ImageNode: React.FC<{ el: ImageElement; rect: Rect; ctx: RenderCtx }> = ({ el, rect, ctx }) => {
  const box: Rect = el.fullBleed ? { x: 0, y: 0, w: ctx.canvas.width, h: ctx.canvas.height } : rect;
  // 素材路径已由 templates/loadScene.ts（或 render-post 的 materializeAssets）改写成相对静态目录的
  // scenes/<slug>/<sceneId>/xxx.png；必须再经 staticFile() 才拿得到 Remotion 服务真正挂载的地址。
  const url = /^(https?:|data:|\/)/.test(el.data) ? el.data : staticFile(el.data);
  const r = resolveImage(el, box, url, ctx.colors, ctx.canvas);
  return (
    <div style={r.frame}>
      <div style={r.layer} />
      {r.feathers.map((f, i) => (
        <div key={`feather-${i}`} style={f} />
      ))}
      {r.scrim && <div style={{ position: "absolute", inset: 0, background: r.scrim }} />}
    </div>
  );
};

// ── shape ──

export const ShapeNode: React.FC<{ el: ShapeElement; rect: Rect; ctx: RenderCtx }> = ({ el, rect, ctx }) => (
  <div style={resolveShape(el.shape, el.data ?? {}, rect, ctx.colors, ctx.canvas).style} />
);

// ── chart（先占位，各类图表的配置项后面再定）──

export const ChartNode: React.FC<{ el: ChartElement; rect: Rect; ctx: RenderCtx }> = ({ el, rect, ctx }) => (
  <div
    style={{
      position: "absolute",
      left: rect.x,
      top: rect.y,
      width: rect.w,
      height: rect.h,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      border: `2px dashed ${colorOr({ role: "secondary", level: "mid" }, ctx.colors, "#888")}`,
      color: colorOr({ role: "secondary", level: "light" }, ctx.colors, "#aaa"),
      fontSize: 40,
      fontFamily: ctx.canvas.font,
    }}
  >
    {el.label ?? "图表占位"}
  </div>
);

// ── leader：整幅 SVG 铺满画布，只画线不占网格 ──

export const LeaderNode: React.FC<{ el: LeaderElement; ctx: RenderCtx; m: GridMetrics }> = ({ el, ctx, m }) => {
  const dotR = leaderTheme.dotRadius;
  return (
    <svg
      width={ctx.canvas.width}
      height={ctx.canvas.height}
      viewBox={`0 0 ${ctx.canvas.width} ${ctx.canvas.height}`}
      style={{ position: "absolute", left: 0, top: 0 }}
    >
      {el.data.map((ln, k) => {
        const a = gridPoint(ln.from, m);
        const b = gridPoint(ln.to, m);
        const via = ln.via ?? el.via ?? leaderTheme.via;
        const elbow = via === "h" ? { x: b.x, y: a.y } : { x: a.x, y: b.y };
        const w = ln.width ?? el.width ?? leaderTheme.width;
        const color = colorOr(ln.color ?? el.color ?? leaderTheme.color, ctx.colors, "#888");
        const dot = ln.dot ?? el.dot ?? leaderTheme.dot;
        const dashed = ln.dashed ?? el.dashed ?? leaderTheme.dashed;
        return (
          <g key={k} opacity={ln.opacity ?? el.opacity ?? 1}>
            <polyline
              points={`${a.x},${a.y} ${elbow.x},${elbow.y} ${b.x},${b.y}`}
              fill="none"
              stroke={color}
              strokeWidth={w}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray={dashed ? `${w * 2.4} ${w * 1.8}` : undefined}
            />
            {(dot === "start" || dot === "both") && <circle cx={a.x} cy={a.y} r={dotR} fill={color} />}
            {(dot === "end" || dot === "both") && <circle cx={b.x} cy={b.y} r={dotR} fill={color} />}
          </g>
        );
      })}
    </svg>
  );
};

// ── chrome：贴在 9:15 居中可视框的四角 ──

/** 可视框四角到画布边的距离（页眉左上、页码右上、页脚右下都从这套值取） */
export type ChromeEdges = Record<"l" | "r" | "t" | "b", number>;

export function chromeEdges(canvas: CanvasSpec): ChromeEdges {
  const fr = centerFrame(canvas, chromeTheme.frame);
  const f = chromeTheme.frame;
  return {
    l: Math.round(fr.x + f.insetX),
    r: Math.round(canvas.width - (fr.x + fr.w) + f.insetX),
    t: Math.round(fr.y + f.insetY),
    b: Math.round(canvas.height - (fr.y + fr.h) + f.insetY),
  };
}

const cornerStyle = (corner: string, e: ChromeEdges): React.CSSProperties => {
  const x = { l: e.l, r: e.r, t: e.t, b: e.b };
  switch (corner) {
    case "top-right":
      return { right: x.r, top: x.t };
    case "bottom-left":
      return { left: x.l, bottom: x.b };
    case "bottom-right":
      return { right: x.r, bottom: x.b };
    default:
      return { left: x.l, top: x.t };
  }
};

export const ChromeNode: React.FC<{ el: ChromeElement; ctx: RenderCtx; edges: ChromeEdges }> = ({ el, ctx, edges }) => {
  const slot = chromeTheme.slots[el.slot] ?? { corner: "top-left", preset: "label" };
  const base = mergeStyle<TextStyleProps>(resolvePreset(slot.preset ?? "label"), pickStyle(el));
  const runs = el.data
    ? runsOf(el.data)
    : el.slot === "pagenum"
      ? [{ text: String(ctx.pageNo).padStart(2, "0") }]
      : [{ text: "" }];
  const inset: ChromeEdges = {
    l: slot.insetX ?? edges.l,
    r: slot.insetX ?? edges.r,
    t: slot.insetY ?? edges.t,
    b: slot.insetY ?? edges.b,
  };
  return (
    <div style={{ position: "absolute", ...cornerStyle(slot.corner, inset) }}>
      <RichText base={base} runs={runs} ctx={ctx} />
    </div>
  );
};

// ── 定位helper ──

/** 元素 → 像素矩形：rect 优先（逃生舱），其次 span（网格），都没有就整块安全区 */
export function rectOf(el: object, m: GridMetrics, canvas: CanvasSpec): Rect {
  const p = el as { span?: GridSpan; rect?: Rect };
  if (p.rect) return p.rect;
  if (p.span) return gridRect(p.span, m);
  const sr = safeRect(canvas);
  return { x: sr.x, y: sr.y, w: sr.w, h: sr.h };
}

// ── 调试参考线 ──

/** showGrid：安全区边框 + 网格线 */
export const DebugGrid: React.FC<{ canvas: CanvasSpec }> = ({ canvas }) => {
  const sr = safeRect(canvas);
  const m = gridMetrics(canvas);
  const v = Array.from({ length: canvas.grid.cols - 1 }, (_, i) => sr.x + (i + 1) * (m.cellW + m.gutter) - m.gutter / 2);
  const h = Array.from({ length: canvas.grid.rows - 1 }, (_, i) => sr.y + (i + 1) * (m.cellH + m.gutter) - m.gutter / 2);
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div
        style={{
          position: "absolute",
          left: sr.x,
          top: sr.y,
          width: sr.w,
          height: sr.h,
          border: `2px dashed ${debugTheme.safeArea}`,
        }}
      />
      {v.map((x, i) => (
        <div key={`v${i}`} style={{ position: "absolute", left: x, top: sr.y, width: 1, height: sr.h, background: debugTheme.gridLine }} />
      ))}
      {h.map((y, i) => (
        <div key={`h${i}`} style={{ position: "absolute", left: sr.x, top: y, width: sr.w, height: 1, background: debugTheme.gridLine }} />
      ))}
    </AbsoluteFill>
  );
};

/** showMargin：9:15 居中可视框（小红书全屏不裁切区） */
export const DebugMargin: React.FC<{ canvas: CanvasSpec }> = ({ canvas }) => {
  const fr = centerFrame(canvas, chromeTheme.frame);
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div
        style={{
          position: "absolute",
          left: fr.x,
          top: fr.y,
          width: fr.w,
          height: fr.h,
          border: `2px dashed ${debugTheme.frame}`,
        }}
      />
    </AbsoluteFill>
  );
};
