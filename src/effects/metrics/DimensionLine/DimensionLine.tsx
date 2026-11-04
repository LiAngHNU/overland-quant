/**
 * DimensionLine — 长度标注器组件。
 *
 * 用于展示两点之间的距离，带线条生长、端点显示和数值滚动动画。
 *
 * ⚠️ Remotion 约束：
 * - 所有动画由 useCurrentFrame() 驱动
 * - interpolate 一律加 extrapolateRight: 'clamp'
 */

import React from "react";
import { useCurrentFrame, interpolate, AbsoluteFill } from "remotion";
import { COLORS, FONTS } from "../../../lib/theme";

export interface DimensionLineProps {
  /** 起点 X 坐标 */
  x1: number;
  /** 起点 Y 坐标 */
  y1: number;
  /** 终点 X 坐标 */
  x2: number;
  /** 终点 Y 坐标 */
  y2: number;
  /** 目标数值 */
  value: number;
  /** 单位 */
  unit: string;
  /** 文字位置：线条上方或下方 */
  labelPosition?: "top" | "bottom";
  /** 延迟帧数 */
  delay?: number;
  /** 动画时长（帧） */
  duration?: number;
}

export const DimensionLine: React.FC<DimensionLineProps> = ({
  x1,
  y1,
  x2,
  y2,
  value,
  unit,
  labelPosition = "top",
  delay = 0,
  duration = 30,
}) => {
  const frame = useCurrentFrame();
  const localFrame = Math.max(0, frame - delay);

  // 动画进度 0-1
  const progress = interpolate(localFrame, [0, duration], [0, 1], {
    extrapolateRight: "clamp",
  });

  // 线条长度
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lineLength = Math.sqrt(dx * dx + dy * dy);

  // 当前线条终点（线条生长效果）
  const currentX = x1 + dx * progress;
  const currentY = y1 + dy * progress;

  // 数值滚动
  const displayValue = Math.round(interpolate(progress, [0, 1], [0, value], {
    extrapolateRight: "clamp",
  }));

  // 文字淡入（progress 0.2-0.5 之间）
  const textOpacity = interpolate(progress, [0.2, 0.5], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // 端点透明度
  const endpointOpacity = interpolate(progress, [0.8, 1], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // 中点坐标
  const midX = (x1 + x2) / 2;
  const midY = (y1 + y2) / 2;

  // 计算线条角度（用于旋转端点短线）
  const angle = Math.atan2(dy, dx);
  const perpAngle = angle + Math.PI / 2;

  // 端点短线长度
  const tickLength = 12;

  // 文字偏移方向
  const textOffsetY = labelPosition === "top" ? -24 : 24;

  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {/* SVG 层：线条和端点 */}
      <svg
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          width: "100%",
          height: "100%",
          overflow: "visible",
        }}
      >
        {/* 主线条 */}
        <line
          x1={x1}
          y1={y1}
          x2={currentX}
          y2={currentY}
          stroke={COLORS.lineStroke}
          strokeWidth={2}
        />

        {/* 起点端点短线 */}
        <line
          x1={x1 + Math.cos(perpAngle) * tickLength}
          y1={y1 + Math.sin(perpAngle) * tickLength}
          x2={x1 - Math.cos(perpAngle) * tickLength}
          y2={y1 - Math.sin(perpAngle) * tickLength}
          stroke={COLORS.lineStroke}
          strokeWidth={2}
          opacity={progress > 0 ? 1 : 0}
        />

        {/* 终点端点短线 */}
        <line
          x1={currentX + Math.cos(perpAngle) * tickLength}
          y1={currentY + Math.sin(perpAngle) * tickLength}
          x2={currentX - Math.cos(perpAngle) * tickLength}
          y2={currentY - Math.sin(perpAngle) * tickLength}
          stroke={COLORS.lineStroke}
          strokeWidth={2}
          opacity={progress > 0.9 ? 1 : 0}
        />

        {/* 起点圆圈 */}
        <circle
          cx={x1}
          cy={y1}
          r={4}
          fill={COLORS.lineHighlight}
          opacity={endpointOpacity}
        />

        {/* 终点圆圈 */}
        <circle
          cx={currentX}
          cy={currentY}
          r={4}
          fill={COLORS.lineHighlight}
          opacity={endpointOpacity}
        />
      </svg>

      {/* 文字层 */}
      <div
        style={{
          position: "absolute",
          left: midX,
          top: midY,
          transform: `translate(-50%, ${labelPosition === "top" ? "-100%" : "0%"}) translateY(${textOffsetY}px)`,
          display: "flex",
          alignItems: "baseline",
          gap: 4,
          opacity: textOpacity,
        }}
      >
        <span
          style={{
            fontSize: 56,
            fontWeight: 900,
            fontFamily: FONTS.number,
            background: COLORS.gradientHighlight,
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
            backgroundClip: "text",
            letterSpacing: "0.02em",
          }}
        >
          {displayValue}
        </span>
        <span
          style={{
            fontSize: 28,
            fontWeight: 600,
            fontFamily: FONTS.number,
            color: COLORS.textSecondary,
            letterSpacing: "0.01em",
          }}
        >
          {unit}
        </span>
      </div>
    </AbsoluteFill>
  );
};
