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
import { LineChart } from "../effects/charts/LineChart";
import { lineChartDemo } from "../effects/charts/LineChart/demo";
import { PieChart } from "../effects/charts/PieChart";
import { pieChartDemo } from "../effects/charts/PieChart/demo";
import { colors } from "../lib/theme";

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
