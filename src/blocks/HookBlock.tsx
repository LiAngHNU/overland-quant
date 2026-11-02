/**
 * HookBlock — 开场吸引注意力的幕。
 *
 * 职责：展示一个抓眼球的对比数字或悬念问题，吸引观众继续看。
 * 数据来源：episodes/<id>/data/scene-01.json
 *
 * ⚠️ Remotion 约束：
 * - 所有动画由 useCurrentFrame() 驱动
 * - interpolate 一律加 extrapolateRight: 'clamp'
 * - 图片用 <Img>，不用原生 <img>
 */

import React from "react";
import { useCurrentFrame } from "remotion";
import { z } from "zod";
import { interpolate } from "../lib/animation";

// ── Schema ──
export const HookBlockDataSchema = z.object({
  /** 主标题 / 悬念问题 */
  headline: z.string(),
  /** 关键数字（可选） */
  highlightNumber: z.number().optional(),
  /** 数字单位 */
  highlightUnit: z.string().optional(),
  /** 副标题 / 引导语 */
  subtitle: z.string().optional(),
  /** 背景图路径（可选，放 public/ 下用 staticFile） */
  bgImage: z.string().optional(),
});

export type HookBlockData = z.infer<typeof HookBlockDataSchema>;

export interface HookBlockProps {
  data: HookBlockData;
  durationInFrames?: number;
}

export const HookBlock: React.FC<HookBlockProps> = ({
  data,
  durationInFrames = 90,
}) => {
  const frame = useCurrentFrame();
  const opacity = interpolate(frame, [0, 15], [0, 1]);

  // TODO: 实现完整的 Hook 动画
  // - 背景图淡入
  // - 标题文字动画
  // - 数字跳动效果

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        opacity,
      }}
    >
      <h1 style={{ fontSize: 72, color: "#F8FAFC" }}>{data.headline}</h1>
      {data.highlightNumber !== undefined && (
        <div style={{ fontSize: 128, color: "#F59E0B", fontWeight: "bold" }}>
          {data.highlightNumber}
          <span style={{ fontSize: 48 }}>{data.highlightUnit}</span>
        </div>
      )}
      {data.subtitle && (
        <p style={{ fontSize: 36, color: "#94A3B8" }}>{data.subtitle}</p>
      )}
    </div>
  );
};
