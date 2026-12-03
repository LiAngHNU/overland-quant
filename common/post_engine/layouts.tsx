/**
 * 图文模板版式（唯一版式引擎，静态 PNG）。
 *
 * 两层结构：
 *   配置 out/post/theme.json → 画布/安全区/网格/配色/文本预设/卡片皮/引线默认值；
 *   数据 out/post/<期>/scene-XX/script/scene.json → 这一页放哪些元素、各占哪个 span、写什么字。
 * 全局改一处 → theme.json；只改这一页 → 在元素上写同名可选字段。
 *
 * 元素一律 `{ type, span, data }`，文本不分标题/正文/卡片种类，全靠样式预设 + 字段覆盖（见 types.ts）。
 * 图层顺序固定：image → shape → chart → card → text → leader → chrome；
 * 同层想压到上面就给元素写 z。
 */

import React from "react";
import { AbsoluteFill } from "remotion";
import { CardGroup } from "./cards";
import {
  ChartNode,
  ChromeNode,
  DebugGrid,
  DebugMargin,
  ImageNode,
  LeaderNode,
  ShapeNode,
  TextNode,
  chromeEdges,
  rectOf,
  type RenderCtx,
} from "./nodes";
import { pickStyle, resolvePreset, mergeStyle } from "./style";
import { mergeCanvas, mergeColors, templateCanvas, templateColors } from "./theme";
import { gridMetrics, safeRect, textPositionRect } from "./templateTheme";
import type { CanvasSpec, TemplateDoc, TemplateElement, TextElement } from "./types";

/** 图层：底图在最下，页眉页码最上 */
const LAYER: Record<string, number> = {
  image: 0,
  shape: 1,
  chart: 2,
  card: 3,
  text: 4,
  leader: 5,
  chrome: 6,
};

/** 没写 span/rect 的旧文本块按「几行字」估高，沿安全区从上往下流式排 */
function flowHeight(el: TextElement, canvas: CanvasSpec): number {
  const st = mergeStyle(resolvePreset(el.style ?? "body"), pickStyle(el));
  const size = st.size ?? 40;
  const lh = st.lineHeight ?? 1.2;
  const data = el.data as unknown;
  const lines =
    typeof data === "string"
      ? data.split("\n").length
      : (data as { text?: string }[]).reduce((n, r) => n + String(r.text ?? "").split("\n").length, 0);
  return Math.round(size * lh * (lines || 1));
}

const isContractText = (el: TemplateElement): el is TextElement & { data: string } =>
  el.type === "text" && typeof (el as { data?: unknown }).data === "string";

/** text 用 level（越小越靠上 → 排序取负，越靠后画越压上）；其它层沿用 z（大的在上） */
const stackOf = (el: TemplateElement): number =>
  el.type === "text"
    ? -(((el as TextElement).level ?? (el as { z?: number }).z) ?? 0)
    : ((el as { z?: number }).z ?? 0);

export const TemplateLayout: React.FC<{ page: TemplateDoc; pageNo: number; total: number }> = ({
  page,
  pageNo,
  total,
}) => {
  // canvas/colors 缺省走 theme.json；写了就按字段深合并覆盖（可只改 bg，也可只改 safe）
  const canvas = mergeCanvas(templateCanvas, page.canvas);
  const colors = mergeColors(templateColors, page.colors);
  const m = gridMetrics(canvas);
  const sr = safeRect(canvas);
  const ctx: RenderCtx = { canvas, colors, pageNo, total };
  const edges = chromeEdges(canvas);

  let flowY = sr.y;
  const placed = page.elements.map((el, i) => {
    let rect;
    if (el.type === "text" && !el.span && !el.rect) {
      if (isContractText(el) && Array.isArray(el.position)) {
        rect = textPositionRect(el.position, m);
      } else {
        const h = flowHeight(el, canvas);
        rect = { x: sr.x, y: flowY, w: sr.w, h };
        flowY = rect.y + rect.h + m.gutter;
      }
    } else {
      rect = rectOf(el, m, canvas);
    }
    return { el, i, rect };
  });

  placed.sort(
    (a, b) =>
      (LAYER[a.el.type] ?? 9) - (LAYER[b.el.type] ?? 9) ||
      stackOf(a.el) - stackOf(b.el) ||
      a.i - b.i,
  );

  const render = (el: TemplateElement, rect: (typeof placed)[number]["rect"], key: number) => {
    switch (el.type) {
      case "text":
        return <TextNode key={key} el={el} rect={rect} ctx={ctx} />;
      case "image":
        return <ImageNode key={key} el={el} rect={rect} ctx={ctx} />;
      case "shape":
        return <ShapeNode key={key} el={el} rect={rect} ctx={ctx} />;
      case "chart":
        return <ChartNode key={key} el={el} rect={rect} ctx={ctx} />;
      case "card":
        return <CardGroup key={key} el={el} rect={rect} ctx={ctx} />;
      case "leader":
        return <LeaderNode key={key} el={el} ctx={ctx} m={m} />;
      case "chrome":
        return <ChromeNode key={key} el={el} ctx={ctx} edges={edges} />;
      default:
        return null;
    }
  };

  return (
    <AbsoluteFill style={{ background: canvas.bg, fontFamily: canvas.font }}>
      {placed.map(({ el, rect, i }) => render(el, rect, i))}
      {page.showGrid && <DebugGrid canvas={canvas} />}
      {page.showMargin && <DebugMargin canvas={canvas} />}
    </AbsoluteFill>
  );
};
