/**
 * DataCompareBlock — 数据对比幕。
 *
 * 职责：展示改装前后的量化对比，通常配合图表效果。
 * 数据来源：episodes/<id>/data/scene-02.json
 *
 * ⚠️ Remotion 约束：
 * - 所有动画由 useCurrentFrame() 驱动
 * - interpolate 一律加 extrapolateRight: 'clamp'
 * - 需要逐帧驱动的机械部件用参数化 SVG 组件
 */

import React from "react";
import { useCurrentFrame } from "remotion";
import { z } from "zod";
import { interpolate } from "../lib/animation";

// ── 单个指标 ──
export const MetricSchema = z.object({
  /** 指标名称 */
  label: z.string(),
  /** 改装前数值 */
  before: z.number(),
  /** 改装后数值 */
  after: z.number(),
  /** 单位 */
  unit: z.string(),
  /** 变化百分比（可选，自动计算） */
  deltaPct: z.number().optional(),
});

export type Metric = z.infer<typeof MetricSchema>;

// ── 数据对比 Block 的完整数据 ──
export const DataCompareBlockDataSchema = z.object({
  /** 对比标题 */
  title: z.string(),
  /** 指标列表 */
  metrics: z.array(MetricSchema).min(1),
  /** 使用的图表类型（可选） */
  chartType: z.enum(["bar", "line", "pie", "none"]).optional().default("bar"),
});

export type DataCompareBlockData = z.infer<typeof DataCompareBlockDataSchema>;

export interface DataCompareBlockProps {
  data: DataCompareBlockData;
  durationInFrames?: number;
}

export const DataCompareBlock: React.FC<DataCompareBlockProps> = ({
  data,
  durationInFrames = 150,
}) => {
  const frame = useCurrentFrame();
  const progress = interpolate(frame, [0, 30], [0, 1]);

  // TODO: 实现完整的数据对比动画
  // - 标题入场
  // - 根据 chartType 渲染对应图表效果
  // - 数字滚动效果
  // - 差值高亮

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        padding: 40,
        backgroundColor: "#0F172A",
      }}
    >
      <h2 style={{ fontSize: 48, color: "#F8FAFC", marginBottom: 40 }}>
        {data.title}
      </h2>
      <div style={{ display: "flex", gap: 40, flexWrap: "wrap", justifyContent: "center" }}>
        {data.metrics.map((metric, i) => (
          <div
            key={i}
            style={{
              padding: 24,
              backgroundColor: "#1E293B",
              borderRadius: 12,
              minWidth: 200,
              textAlign: "center",
            }}
          >
            <div style={{ fontSize: 20, color: "#94A3B8" }}>{metric.label}</div>
            <div style={{ fontSize: 36, color: "#F8FAFC", margin: "8px 0" }}>
              {metric.before} → {metric.after} {metric.unit}
            </div>
            <div style={{ fontSize: 24, color: "#10B981" }}>
              {metric.deltaPct !== undefined
                ? `+${metric.deltaPct}%`
                : `${(((metric.after - metric.before) / metric.before) * 100).toFixed(1)}%`}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
