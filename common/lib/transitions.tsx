/**
 * 幕间转场组件。
 *
 * ⚠️ Remotion 约束：
 * - 所有动画由 useCurrentFrame() 驱动
 * - 禁止 CSS @keyframes / Tailwind animate-*
 * - interpolate 一律加 extrapolateRight: 'clamp'
 *
 * 如果 effects/transitions/ 存在具体实现，本文件应改为 re-export。
 */

import React from "react";
import { useCurrentFrame } from "remotion";
import { interpolate } from "./animation";

export type TransitionType = "fade" | "slide" | "wipe" | "none";

export interface TransitionProps {
  type?: TransitionType;
  durationInFrames?: number;
  children: React.ReactNode;
}

/**
 * 通用转场包装器。
 * TODO: 实现 fade / slide / wipe 等转场效果。
 */
export const Transition: React.FC<TransitionProps> = ({
  type = "fade",
  durationInFrames = 15,
  children,
}) => {
  const frame = useCurrentFrame();
  const opacity = interpolate(frame, [0, durationInFrames], [0, 1]);

  return <div style={{ opacity }}>{children}</div>;
};
