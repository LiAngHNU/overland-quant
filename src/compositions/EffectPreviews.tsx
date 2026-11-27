/**
 * EffectPreviews — 每个 effect 的预览 Composition。
 *
 * 使用各模板自带的 demo.ts 数据注册预览，方便在 Remotion Studio 中快速查看效果。
 *
 * ⚠️ Remotion 约束：
 * - 所有动画由 useCurrentFrame() 驱动
 * - interpolate 一律加 extrapolateRight: 'clamp'
 */

import React from "react";
import { AbsoluteFill } from "remotion";
import { LineChart } from "../../common/motion_effect/charts/LineChart";
import { lineChartDemo } from "../../common/motion_effect/charts/LineChart/demo";
import { PieChart } from "../../common/motion_effect/charts/PieChart";
import { pieChartDemo } from "../../common/motion_effect/charts/PieChart/demo";
import { ItemSelector } from "../../common/motion_effect/selection/ItemSelector";
import { itemSelectorDemo } from "../../common/motion_effect/selection/ItemSelector/demo";
import { ChapterTitle } from "../../common/motion_effect/text/ChapterTitle";
import { chapterTitleDemo } from "../../common/motion_effect/text/ChapterTitle/demo";
import { DimensionLine } from "../../common/motion_effect/metrics/DimensionLine";
import { dimensionLineDemo } from "../../common/motion_effect/metrics/DimensionLine/demo";
import { AngleArc } from "../../common/motion_effect/metrics/AngleArc";
import { angleArcDemo } from "../../common/motion_effect/metrics/AngleArc/demo";
import { colors } from "../../common/lib/theme";

/**
 * 通用 Effect 预览包装器。
 * 在 Root.tsx 中通过泛型调用注册每个模板的预览。
 *
 * TODO: 当模板数量增加时，可改为自动扫描 effects/ 目录注册。
 */
export const EffectPreviews = <T extends Record<string, unknown>>({
  data,
}: {
  data?: T;
}) => {
  // 此组件在 Root.tsx 中按模板分别调用，
  // 实际渲染由 Composition 的 defaultProps 决定。
  // 这里提供一个 fallback 展示所有预览。
  return (
    <AbsoluteFill
      style={{
        backgroundColor: colors.bg,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <LineChart {...lineChartDemo} />
    </AbsoluteFill>
  );
};

/**
 * LineChart 预览专用组件。
 */
export const LineChartPreview: React.FC = () => {
  return (
    <AbsoluteFill
      style={{
        backgroundColor: colors.bg,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <LineChart {...lineChartDemo} />
    </AbsoluteFill>
  );
};

/**
 * PieChart 预览专用组件。
 */
export const PieChartPreview: React.FC = () => {
  return (
    <AbsoluteFill
      style={{
        backgroundColor: colors.bg,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <PieChart {...pieChartDemo} />
    </AbsoluteFill>
  );
};

/**
 * ItemSelector 预览专用组件。
 */
export const ItemSelectorPreview: React.FC = () => {
  return (
    <AbsoluteFill style={{ backgroundColor: colors.bg }}>
      <ItemSelector {...itemSelectorDemo} />
    </AbsoluteFill>
  );
};

/**
 * ChapterTitle 预览专用组件。
 */
export const ChapterTitlePreview: React.FC = () => {
  return (
    <AbsoluteFill style={{ backgroundColor: "#000000" }}>
      <ChapterTitle {...chapterTitleDemo} />
    </AbsoluteFill>
  );
};

/**
 * DimensionLine 预览专用组件。
 */
export const DimensionLinePreview: React.FC = () => {
  return (
    <AbsoluteFill style={{ backgroundColor: colors.bg }}>
      <DimensionLine {...dimensionLineDemo} />
    </AbsoluteFill>
  );
};

/**
 * AngleArc 预览专用组件。
 */
export const AngleArcPreview: React.FC = () => {
  return (
    <AbsoluteFill style={{ backgroundColor: colors.bg }}>
      <AngleArc {...angleArcDemo} />
    </AbsoluteFill>
  );
};
