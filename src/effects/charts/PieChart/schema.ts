/**
 * PieChart 数据 schema。
 *
 * 定义饼图/环形图模板接收的数据形状。
 */

import { z } from "zod";

// ── 单个扇区 ──
export const PieChartSliceSchema = z.object({
  /** 扇区标签 */
  label: z.string(),
  /** 数值 */
  value: z.number().positive(),
  /** 颜色（可选） */
  color: z.string().optional(),
});

export type PieChartSlice = z.infer<typeof PieChartSliceSchema>;

// ── 饼图完整 Props ──
export const PieChartPropsSchema = z.object({
  /** 图表标题 */
  title: z.string().optional(),
  /** 扇区数据 */
  slices: z.array(PieChartSliceSchema).min(1),
  /** 是否为环形图 */
  donut: z.boolean().optional().default(false),
  /** 内径比例（仅环形图有效，0-1） */
  innerRadiusRatio: z.number().min(0).max(1).optional().default(0.5),
  /** 是否显示百分比标签 */
  showPercentages: z.boolean().optional().default(true),
  /** 是否显示图例 */
  showLegend: z.boolean().optional().default(true),
  /** 动画入场帧数 */
  enterDuration: z.number().optional().default(30),
  /** 图表半径 */
  radius: z.number().optional().default(350),
  /** 图表中心 X */
  centerX: z.number().optional().default(960),
  /** 图表中心 Y */
  centerY: z.number().optional().default(540),
});

export type PieChartProps = z.infer<typeof PieChartPropsSchema>;

// ── 默认值 ──
export const PIE_CHART_DEFAULTS: PieChartProps = {
  slices: [],
  donut: false,
  innerRadiusRatio: 0.5,
  showPercentages: true,
  showLegend: true,
  enterDuration: 30,
  radius: 350,
  centerX: 960,
  centerY: 540,
};
