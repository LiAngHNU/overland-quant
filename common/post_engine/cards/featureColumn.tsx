import React from "react";
import { RichText, runsOf } from "../nodes";
import { colorOr, mergeStyle, resolveColor } from "../style";
import type { CardItem, ColorValue, TextStyleProps } from "../types";
import type { CardArgs } from "./types";

/**
 * feature-column：多列说明卡（缺点/优点/参数都能用）。
 *
 * 顶条强调色粗线 → 序号(左) + 英文标签(右) → 标题 → 细线 → 正文 →
 * 撑满剩余高度 → 细线 → 结论词 + 英文注。正文长会把结论词顶到卡底，卡高跟着 span 变。
 * 槽位字号走 presets（card-index / card-label / card-title / card-body / card-value / card-value-label），
 * 名字可在 theme.json → cards.feature-column.slots 里改名。
 */

/** 槽位的最终样式底：预设名 ← 元素级 slotStyle ← 单卡 slotStyle */
const slotBase = (
  args: Pick<CardArgs, "cfg" | "elSlotStyle" | "itemSlotStyle">,
  name: string,
): TextStyleProps =>
  mergeStyle<TextStyleProps>(
    { style: args.cfg.slots?.[name] ?? `card-${name}` },
    args.elSlotStyle?.[name],
    args.itemSlotStyle?.[name],
  );

/** 托板：卡片级 > 元素级 > 配置级；false = 透明 */
const panelCss = (
  item: CardItem,
  elPanel: CardArgs["elPanel"],
  cfg: CardArgs["cfg"],
  colors: CardArgs["ctx"]["colors"],
): React.CSSProperties | undefined => {
  const raw = (item.panel ?? elPanel ?? cfg.panel) as ColorValue | false | Record<string, unknown> | undefined;
  if (raw === false || raw === undefined) return undefined;
  if (typeof raw === "object" && !("role" in raw) && (raw as { gradient?: { angle?: number; stops: string[] } }).gradient) {
    const g = (raw as { gradient: { angle?: number; stops: string[] } }).gradient;
    return { backgroundImage: `linear-gradient(${g.angle ?? 180}deg, ${g.stops.join(", ")})` };
  }
  if (typeof raw === "object" && !("role" in raw) && (raw as { color?: ColorValue }).color) {
    return { backgroundColor: resolveColor((raw as { color: ColorValue }).color, colors) };
  }
  return { backgroundColor: colorOr(raw as ColorValue, colors, "rgba(10,12,16,0.7)") };
};

export const FeatureColumnCard: React.FC<CardArgs> = (args) => {
  const { rect, item, cfg, ctx, elSlotStyle, itemSlotStyle, elPanel } = args;
  // 窄卡（跨列少或 span 小）自动收一收内边距，免得文字顶到边
  const pad = rect.w < cfg.pad * 5 ? Math.round(cfg.pad * 0.72) : cfg.pad;
  const accent = item.accent ?? cfg.accent;
  const panel = panelCss(item, elPanel, cfg, ctx.colors);
  const gapY = { title: Math.round(pad * 0.9), rule: Math.round(pad * 0.7), body: Math.round(pad * 0.8) };

  return (
    <div
      style={{
        position: "absolute",
        left: rect.x,
        top: rect.y,
        width: rect.w,
        height: rect.h,
        boxSizing: "border-box",
        display: "flex",
        flexDirection: "column",
        padding: `${pad}px ${pad}px ${Math.round(pad * 0.85)}px`,
        borderTop: `${cfg.accentBar}px solid ${colorOr(accent, ctx.colors, "#E60012")}`,
        overflow: "visible",
        ...panel,
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 8 }}>
        <RichText base={slotBase(args, "index")} runs={runsOf(item.index)} ctx={ctx} />
        <RichText base={slotBase(args, "label")} runs={runsOf(item.label)} ctx={ctx} />
      </div>

      <div style={{ marginTop: gapY.title }}>
        <RichText base={slotBase(args, "title")} runs={runsOf(item.title)} ctx={ctx} />
      </div>

      <div style={{ marginTop: gapY.rule, height: 1, background: cfg.rule }} />

      <div style={{ marginTop: gapY.body }}>
        <RichText base={slotBase(args, "body")} runs={runsOf(item.body)} ctx={ctx} />
      </div>

      <div style={{ flex: 1 }} />

      {(item.value || item.valueLabel) && (
        <div>
          <div style={{ borderTop: `1px solid ${cfg.hairline}`, marginBottom: Math.round(pad * 0.7) }} />
          <RichText base={slotBase(args, "value")} runs={runsOf(item.value)} ctx={ctx} />
          {item.valueLabel && (
            <div style={{ marginTop: 12 }}>
              <RichText base={slotBase(args, "valueLabel")} runs={runsOf(item.valueLabel)} ctx={ctx} />
            </div>
          )}
        </div>
      )}
    </div>
  );
};
