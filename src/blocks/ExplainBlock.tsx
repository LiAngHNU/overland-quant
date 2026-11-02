/**
 * ExplainBlock — 解释说明幕。
 *
 * 职责：解释数据背后的原因、技术原理或改装方案细节。
 * 数据来源：episodes/<id>/data/scene-03.json
 *
 * ⚠️ Remotion 约束：
 * - 所有动画由 useCurrentFrame() 驱动
 * - interpolate 一律加 extrapolateRight: 'clamp'
 * - 图片用 <Img>，静态素材用 staticFile()
 */

import React from "react";
import { useCurrentFrame } from "remotion";
import { z } from "zod";
import { interpolate } from "../lib/animation";

// ── 解释条目 ──
export const ExplainItemSchema = z.object({
  /** 小标题 */
  title: z.string(),
  /** 说明文字 */
  body: z.string(),
  /** 配图路径（可选） */
  image: z.string().optional(),
});

export type ExplainItem = z.infer<typeof ExplainItemSchema>;

// ── Explain Block 完整数据 ──
export const ExplainBlockDataSchema = z.object({
  /** 幕标题 */
  title: z.string(),
  /** 解释条目列表 */
  items: z.array(ExplainItemSchema).min(1),
  /** 备注 / 补充说明 */
  notes: z.string().optional(),
});

export type ExplainBlockData = z.infer<typeof ExplainBlockDataSchema>;

export interface ExplainBlockProps {
  data: ExplainBlockData;
  durationInFrames?: number;
}

export const ExplainBlock: React.FC<ExplainBlockProps> = ({
  data,
  durationInFrames = 150,
}) => {
  const frame = useCurrentFrame();

  // TODO: 实现逐条入场动画
  // - 标题淡入
  // - 每个 item 依次滑入
  // - 配图缩放进入

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        padding: 60,
        backgroundColor: "#0F172A",
      }}
    >
      <h2 style={{ fontSize: 48, color: "#F59E0B", marginBottom: 40 }}>
        {data.title}
      </h2>
      <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
        {data.items.map((item, i) => (
          <div key={i} style={{ display: "flex", gap: 20, alignItems: "flex-start" }}>
            <div
              style={{
                width: 40,
                height: 40,
                borderRadius: "50%",
                backgroundColor: "#F59E0B",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#0F172A",
                fontWeight: "bold",
                fontSize: 20,
                flexShrink: 0,
              }}
            >
              {i + 1}
            </div>
            <div>
              <h3 style={{ fontSize: 28, color: "#F8FAFC", margin: 0 }}>
                {item.title}
              </h3>
              <p style={{ fontSize: 20, color: "#94A3B8", margin: "4px 0 0" }}>
                {item.body}
              </p>
            </div>
          </div>
        ))}
      </div>
      {data.notes && (
        <p style={{ fontSize: 16, color: "#64748B", marginTop: "auto" }}>
          {data.notes}
        </p>
      )}
    </div>
  );
};
