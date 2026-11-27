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
  /** 文字位置：上 / 下 / 左 / 右（垂直线段建议用 left/right） */
  labelPosition?: "top" | "bottom" | "left" | "right";
  /** 小数位数（如 37.5 → 1），默认 0 */
  decimals?: number;
  /** 线条颜色（浅色背景可覆盖为深色），默认 COLORS.lineStroke */
  strokeColor?: string;
  /** 端点高亮色，默认 COLORS.lineHighlight */
  highlightColor?: string;
  /** 单位文字颜色，默认 COLORS.textSecondary */
  unitColor?: string;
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
  decimals = 0,
  strokeColor = COLORS.lineStroke,
  highlightColor = COLORS.lineHighlight,
  unitColor = COLORS.textSecondary,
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

  // 数值滚动（支持小数位数）
  const factor = Math.pow(10, decimals);
  const displayValue = (
    Math.round(
      interpolate(progress, [0, 1], [0, value], { extrapolateRight: "clamp" }) *
        factor
    ) / factor
  ).toFixed(decimals);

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

  // 文字定位：根据 labelPosition 相对中点偏移
  let labelTransform: string;
  if (labelPosition === "top") {
    labelTransform = "translate(-50%, -100%) translateY(-24px)";
  } else if (labelPosition === "bottom") {
    labelTransform = "translate(-50%, 0%) translateY(24px)";
  } else if (labelPosition === "left") {
    labelTransform = "translate(-100%, -50%) translateX(-16px)";
  } else {
    labelTransform = "translate(0%, -50%) translateX(16px)";
  }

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
          stroke={strokeColor}
          strokeWidth={2}
        />

        {/* 起点端点短线 */}
        <line
          x1={x1 + Math.cos(perpAngle) * tickLength}
          y1={y1 + Math.sin(perpAngle) * tickLength}
          x2={x1 - Math.cos(perpAngle) * tickLength}
          y2={y1 - Math.sin(perpAngle) * tickLength}
          stroke={strokeColor}
          strokeWidth={2}
          opacity={progress > 0 ? 1 : 0}
        />

        {/* 终点端点短线 */}
        <line
          x1={currentX + Math.cos(perpAngle) * tickLength}
          y1={currentY + Math.sin(perpAngle) * tickLength}
          x2={currentX - Math.cos(perpAngle) * tickLength}
          y2={currentY - Math.sin(perpAngle) * tickLength}
          stroke={strokeColor}
          strokeWidth={2}
          opacity={progress > 0.9 ? 1 : 0}
        />

        {/* 起点圆圈 */}
        <circle
          cx={x1}
          cy={y1}
          r={4}
          fill={highlightColor}
          opacity={endpointOpacity}
        />

        {/* 终点圆圈 */}
        <circle
          cx={currentX}
          cy={currentY}
          r={4}
          fill={highlightColor}
          opacity={endpointOpacity}
        />
      </svg>

      {/* 文字层 */}
      <div
        style={{
          position: "absolute",
          left: midX,
          top: midY,
          transform: labelTransform,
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
            color: unitColor,
            letterSpacing: "0.01em",
          }}
        >
          {unit}
        </span>
      </div>
    </AbsoluteFill>
  );
};
