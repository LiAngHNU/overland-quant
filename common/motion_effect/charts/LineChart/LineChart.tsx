/**
 * LineChart 折线图组件。
 *
 * ⚠️ Remotion 约束：
 * - 所有动画由 useCurrentFrame() 驱动
 * - interpolate 一律加 extrapolateRight: 'clamp'（使用 lib/animation.ts）
 * - 参数化 SVG 组件，不用位图
 */

import React from "react";
import { useCurrentFrame } from "remotion";
import type { LineChartProps } from "./schema";
import { interpolate } from "../../../lib/animation";
import { colors, fontSizes, spacing } from "../../../lib/theme";

export const LineChart: React.FC<LineChartProps> = ({
  title,
  series,
  xLabel,
  yLabel,
  showPoints = true,
  showGrid = true,
  enterDuration = 30,
  chartWidth = 1600,
  chartHeight = 800,
}) => {
  const frame = useCurrentFrame();
  const progress = interpolate(frame, [0, enterDuration], [0, 1]);

  // TODO: 实现完整的折线图 SVG 渲染
  // - 计算数据范围
  // - 绘制网格线
  // - 绘制坐标轴
  // - 绘制折线（带入场动画）
  // - 绘制数据点
  // - 绘制标题和轴标签

  return (
    <svg width={chartWidth} height={chartHeight} viewBox={`0 0 ${chartWidth} ${chartHeight}`}>
      {/* 背景 */}
      <rect width={chartWidth} height={chartHeight} fill={colors.bg} rx={16} />

      {/* 标题 */}
      {title && (
        <text
          x={chartWidth / 2}
          y={spacing.lg}
          textAnchor="middle"
          fill={colors.text}
          fontSize={fontSizes.lg}
          fontFamily="Inter, sans-serif"
        >
          {title}
        </text>
      )}

      {/* TODO: 网格线、坐标轴、折线、数据点 */}
      <text
        x={chartWidth / 2}
        y={chartHeight / 2}
        textAnchor="middle"
        fill={colors.textMuted}
        fontSize={fontSizes.md}
      >
        LineChart — progress: {progress.toFixed(2)}
      </text>
    </svg>
  );
};
