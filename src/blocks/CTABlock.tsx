/**
 * CTABlock — Call To Action 结尾幕。
 *
 * 职责：引导观众互动（关注、点赞、评论）或展示总结信息。
 * 数据来源：episodes/<id>/data/scene-03.json（与 ExplainBlock 共用或独立）
 *
 * ⚠️ Remotion 约束：
 * - 所有动画由 useCurrentFrame() 驱动
 * - interpolate 一律加 extrapolateRight: 'clamp'
 */

import React from "react";
import { useCurrentFrame } from "remotion";
import { z } from "zod";
import { interpolate, spring } from "../lib/animation";
import { VIDEO_FPS } from "../lib/theme";

// ── CTA 数据 ──
export const CTABlockDataSchema = z.object({
  /** 主文案 */
  message: z.string(),
  /** 行动号召文案 */
  ctaText: z.string().optional(),
  /** 账号 / 品牌名 */
  brandName: z.string().optional(),
  /** 话题标签列表 */
  hashtags: z.array(z.string()).optional(),
  /** 是否显示关注按钮动画 */
  showFollowButton: z.boolean().optional().default(true),
  /** 是否显示点赞动画 */
  showLikeButton: z.boolean().optional().default(true),
});

export type CTABlockData = z.infer<typeof CTABlockDataSchema>;

export interface CTABlockProps {
  data: CTABlockData;
  durationInFrames?: number;
}

export const CTABlock: React.FC<CTABlockProps> = ({
  data,
  durationInFrames = 90,
}) => {
  const frame = useCurrentFrame();
  const scale = spring({ frame, fps: VIDEO_FPS, config: { damping: 12, stiffness: 200 } });
  const opacity = interpolate(frame, [0, 15], [0, 1]);

  // TODO: 实现 CTA 动画
  // - 文案淡入
  // - 按钮弹跳效果
  // - 话题标签滚动

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "#0F172A",
        opacity,
      }}
    >
      <h2
        style={{
          fontSize: 56,
          color: "#F8FAFC",
          marginBottom: 24,
          transform: `scale(${scale})`,
        }}
      >
        {data.message}
      </h2>
      {data.ctaText && (
        <div
          style={{
            padding: "16px 48px",
            backgroundColor: "#F59E0B",
            borderRadius: 12,
            fontSize: 32,
            color: "#0F172A",
            fontWeight: "bold",
          }}
        >
          {data.ctaText}
        </div>
      )}
      {data.hashtags && data.hashtags.length > 0 && (
        <div style={{ marginTop: 32, fontSize: 20, color: "#94A3B8" }}>
          {data.hashtags.map((tag, i) => (
            <span key={i} style={{ marginRight: 12 }}>
              #{tag}
            </span>
          ))}
        </div>
      )}
    </div>
  );
};
