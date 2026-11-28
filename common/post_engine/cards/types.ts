import type React from "react";
import type { RenderCtx } from "../nodes";
import type { CardThemeSpec } from "../theme";
import type { Rect } from "../templateTheme";
import type { CardItem, ColorValue, TextStyleProps } from "../types";

/** 传给卡片配方的一张卡：像素矩形 + 槽位内容 + 叠好的皮 */
export interface CardArgs {
  rect: Rect;
  item: CardItem;
  /** theme.cards[preset] 与 scene.json 覆盖合并后的结果 */
  cfg: CardThemeSpec;
  ctx: RenderCtx;
  /** 元素级槽位样式覆盖（scene.json 里 card 元素的 slotStyle） */
  elSlotStyle?: Record<string, TextStyleProps>;
  /** 元素级托板覆盖（false = 不要托板） */
  elPanel?: ColorValue | false;
  /** 单卡槽位样式覆盖（data[i].slotStyle） */
  itemSlotStyle?: Record<string, TextStyleProps>;
}

export interface CardPreset {
  name: string;
  /** 一张卡 = 一组 shape + text 基础元素按 flex 组合，跟着 span 自适应 */
  Card: React.FC<CardArgs>;
}
