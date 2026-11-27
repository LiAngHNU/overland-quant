/**
 * AngleArc — 角度标注器组件。
 *
 * 用于展示角度，带弧线生长和数值滚动动画。
 *
 * ⚠️ Remotion 约束：
 * - 所有动画由 useCurrentFrame() 驱动
 * - interpolate 一律加 extrapolateRight: 'clamp'
 */

import React from "react";
import { useCurrentFrame, interpolate, AbsoluteFill } from "remotion";
import { COLORS, FONTS } from "../../../lib/theme";

export interface AngleArcProps {
  /** 圆心 X 坐标（角的顶点） */
  cx: number;
  /** 圆心 Y 坐标 */
  cy: number;
  /** 弧线半径 */
  radius: number;
  /** 起始角度（度） */
  startAngle: number;
  /** 结束角度（度） */
  endAngle: number;
  /** 目标数值 */
  value: number;
  /** 单位 */
  unit: string;
  /** 小数位数（如 37.5 → 1），默认 0 */
  decimals?: number;
  /** 弧线颜色（浅色背景可覆盖为深色），默认 COLORS.lineStroke */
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

const degToRad = (deg: number): number => (deg * Math.PI) / 180;

const polarToCartesian = (
  cx: number,
  cy: number,
  radius: number,
  angleDeg: number
): { x: number; y: number } => {
  const angleRad = degToRad(angleDeg);
  return {
    x: cx + radius * Math.cos(angleRad),
    y: cy + radius * Math.sin(angleRad),
  };
};

export const AngleArc: React.FC<AngleArcProps> = ({
  cx,
  cy,
  radius,
  startAngle,
  endAngle,
  value,
  unit,
  decimals = 0,
  strokeColor = COLORS.lineStroke,
  highlightColor = COLORS.lineHighlight,
  unitColor = COLORS.textSecondary,
  delay = 0,
  duration = 30,
}) => {
  const frame = useCurrentFrame();
  const localFrame = Math.max(0, frame - delay);

  const progress = interpolate(localFrame, [0, duration], [0, 1], {
    extrapolateRight: "clamp",
  });

  const currentEndAngle = interpolate(progress, [0, 1], [startAngle, endAngle], {
    extrapolateRight: "clamp",
  });

  const factor = Math.pow(10, decimals);
  const displayValue = (
    Math.round(
      interpolate(progress, [0, 1], [0, value], {
        extrapolateRight: "clamp",
      }) * factor
    ) / factor
  ).toFixed(decimals);

  const textOpacity = interpolate(progress, [0.2, 0.5], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const startPoint = polarToCartesian(cx, cy, radius, startAngle);
  const endPoint = polarToCartesian(cx, cy, radius, currentEndAngle);

  const angleDiff = Math.abs(currentEndAngle - startAngle);
  const largeArcFlag = angleDiff > 180 ? 1 : 0;
  const sweepFlag = currentEndAngle > startAngle ? 1 : 0;

  const arcPath = `M ${startPoint.x} ${startPoint.y} A ${radius} ${radius} 0 ${largeArcFlag} ${sweepFlag} ${endPoint.x} ${endPoint.y}`;

  const midAngle = (startAngle + currentEndAngle) / 2;
  const textRadius = radius + 40;
  const textPos = polarToCartesian(cx, cy, textRadius, midAngle);

  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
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
        <path
          d={arcPath}
          fill="none"
          stroke={strokeColor}
          strokeWidth={2}
        />

        <circle
          cx={startPoint.x}
          cy={startPoint.y}
          r={4}
          fill={highlightColor}
          opacity={progress > 0 ? 1 : 0}
        />

        <circle
          cx={endPoint.x}
          cy={endPoint.y}
          r={4}
          fill={highlightColor}
          opacity={progress > 0.9 ? 1 : 0}
        />
      </svg>

      <div
        style={{
          position: "absolute",
          left: textPos.x,
          top: textPos.y,
          transform: "translate(-50%, -50%)",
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
