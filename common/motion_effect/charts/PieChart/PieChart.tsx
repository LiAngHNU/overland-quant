/**
 * PieChart 饼图/环形图组件。
 *
 * ⚠️ Remotion 约束：
 * - 所有动画由 useCurrentFrame() 驱动
 * - interpolate 一律加 extrapolateRight: 'clamp'
 * - 参数化 SVG 组件，不用位图
 */

import React from "react";
import { useCurrentFrame } from "remotion";
import type { PieChartProps } from "./schema";
import { interpolate } from "../../../lib/animation";
import { colors, fontSizes, spacing } from "../../../lib/theme";

export const PieChart: React.FC<PieChartProps> = ({
  title,
  slices,
  donut = false,
  innerRadiusRatio = 0.5,
  showPercentages = true,
  showLegend = true,
  enterDuration = 30,
  radius = 350,
  centerX = 960,
  centerY = 540,
}) => {
  const frame = useCurrentFrame();
  const progress = interpolate(frame, [0, enterDuration], [0, 1]);

  // TODO: 实现完整的饼图 SVG 渲染
  // - 计算总值
  // - 绘制扇区（带展开动画）
  // - 绘制百分比标签
  // - 绘制图例
  // - 绘制标题

  return (
    <svg width={1920} height={1080} viewBox="0 0 1920 1080">
      {/* 背景 */}
      <rect width={1920} height={1080} fill={colors.bg} />

      {/* 标题 */}
      {title && (
        <text
          x={centerX}
          y={spacing.xl}
          textAnchor="middle"
          fill={colors.text}
          fontSize={fontSizes.lg}
          fontFamily="Inter, sans-serif"
        >
          {title}
        </text>
      )}

      {/* TODO: 扇区、标签、图例 */}
      <text
        x={centerX}
        y={centerY}
        textAnchor="middle"
        fill={colors.textMuted}
        fontSize={fontSizes.md}
      >
        PieChart — progress: {progress.toFixed(2)}
      </text>
    </svg>
  );
};
