/**
 * 动画工具封装。
 *
 * ⚠️ Remotion 约束：
 * - interpolate 一律加 extrapolateRight: 'clamp'
 * - 所有动画由 useCurrentFrame() 驱动
 * - 禁止 CSS @keyframes / Tailwind animate-* / R3F useFrame()
 *
 * 本文件提供统一的 interpolate / spring 封装，确保 clamp 不遗漏。
 */

import {
  interpolate as remotionInterpolate,
  spring as remotionSpring,
  type SpringConfig,
} from "remotion";
import { springPresets, type SpringPreset } from "./theme";

/**
 * 安全 interpolate，默认 extrapolateRight: 'clamp'。
 */
export function interpolate(
  input: number,
  from: [number, number],
  to: [number, number],
  options?: {
    extrapolateLeft?: "clamp" | "extend" | "identity";
    extrapolateRight?: "clamp" | "extend" | "identity";
    easing?: (t: number) => number;
  },
): number {
  return remotionInterpolate(input, from, to, {
    extrapolateRight: "clamp",
    ...options,
  });
}

/**
 * 安全 spring，支持预设。
 */
export function spring(
  frame: number,
  config?: {
    fps?: number;
    preset?: SpringPreset;
    from?: number;
    to?: number;
    delay?: number;
    durationInFrames?: number;
    durationRestThreshold?: number;
    delayFrames?: number;
    reverse?: boolean;
  },
): number {
  const preset = config?.preset
    ? springPresets[config.preset]
    : springPresets.default;

  return remotionSpring({
    frame,
    fps: config?.fps ?? 30,
    config: preset as SpringConfig,
    from: config?.from ?? 0,
    to: config?.to ?? 1,
    delay: config?.delay,
    durationInFrames: config?.durationInFrames,
    durationRestThreshold: config?.durationRestThreshold,
    delayFrames: config?.delayFrames,
    reverse: config?.reverse,
  });
}

/**
 * 渐入动画：从 0 到 1，在 enterDuration 帧内完成。
 */
export function fadeIn(frame: number, enterDuration: number = 15): number {
  return interpolate(frame, [0, enterDuration], [0, 1]);
}

/**
 * 渐出动画：从 1 到 0，在 exitDuration 帧内完成（从 exitStart 开始）。
 */
export function fadeOut(
  frame: number,
  exitStart: number,
  exitDuration: number = 15,
): number {
  return interpolate(frame, [exitStart, exitStart + exitDuration], [1, 0]);
}

/**
 * 滑入动画：从 offset 到 0。
 */
export function slideIn(
  frame: number,
  enterDuration: number = 15,
  offset: number = 100,
): number {
  return interpolate(frame, [0, enterDuration], [offset, 0]);
}
