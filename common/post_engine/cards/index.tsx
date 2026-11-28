/**
 * 卡片预设注册表 + 卡片组的排布。
 *
 * scene.json 里写 `{ "type":"card", "preset":"feature-column", "span":…, "data":[…] }`，
 * 这里按 span 把矩形等分成 cols×rows，每张卡交给配方组件渲染（配方内部全是 shape + text）。
 * 加一种卡片 = 新写一个配方文件 + 在这里注册 + 在 theme.json → cards 配一份皮。
 */

import React from "react";
import type { RenderCtx } from "../nodes";
import { cardThemes, type CardThemeSpec } from "../theme";
import type { Rect } from "../templateTheme";
import { mergeStyle } from "../style";
import type { CardElement } from "../types";
import { FeatureColumnCard } from "./featureColumn";
import type { CardPreset } from "./types";

/** theme.json 缺这一项时的兜底，保证不会因为配置写错直接白屏 */
const FALLBACK_CFG: CardThemeSpec = {
  pad: 32,
  accentBar: 5,
  accent: { role: "secondary", level: "mid" },
  hairline: "rgba(255,255,255,0.16)",
  rule: "rgba(255,255,255,0.22)",
  slots: {},
};

export const cardPresets: Record<string, CardPreset> = {
  "feature-column": { name: "feature-column", Card: FeatureColumnCard },
};

export const DEFAULT_CARD_PRESET = "feature-column";

export const CardGroup: React.FC<{ el: CardElement; rect: Rect; ctx: RenderCtx }> = ({ el, rect, ctx }) => {
  const name = el.preset ?? DEFAULT_CARD_PRESET;
  const preset = cardPresets[name] ?? cardPresets[DEFAULT_CARD_PRESET];
  const cfg = mergeStyle<CardThemeSpec>(FALLBACK_CFG, cardThemes[name], {
    pad: el.pad,
    accent: el.accent,
  });
  const cols = Math.max(1, Math.min(el.cols ?? el.data.length, el.data.length));
  const gap = el.gap ?? cfg.gap ?? ctx.canvas.grid.gutter;
  const rows = Math.ceil(el.data.length / cols);
  const w = (rect.w - (cols - 1) * gap) / cols;
  const h = (rect.h - (rows - 1) * gap) / rows;

  return (
    <>
      {el.data.map((item, i) => {
        const col = i % cols;
        const row = Math.floor(i / cols);
        return (
          <preset.Card
            key={i}
            rect={{ x: rect.x + col * (w + gap), y: rect.y + row * (h + gap), w, h }}
            item={item}
            cfg={cfg}
            ctx={ctx}
            elSlotStyle={el.slotStyle}
            elPanel={el.panel}
            itemSlotStyle={item.slotStyle}
          />
        );
      })}
    </>
  );
};
