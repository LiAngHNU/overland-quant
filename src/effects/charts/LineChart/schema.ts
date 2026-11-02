/**
 * LineChart 数据 schema。
 *
 * 定义折线图模板接收的数据形状。
 * 模板只认 schema 里的数据，不含业务语义。
 */

import { z } from "zod";

// ── 单个数据点 ──
export const LineChartPointSchema = z.object({
  /** X 轴值（通常是时间、类别或序号） */
  x: z.union([z.string(), z.number()]),
  /** Y 轴数值 */
  y: z.number(),
});

export type LineChartPoint = z.infer<typeof LineChartPointSchema>;

// ── 单条折线 ──
export const LineChartSeriesSchema = z.object({
  /** 折线名称 / 标签 */
  label: z.string(),
  /** 数据点数组 */
  data: z.array(LineChartPointSchema),
  /** 线条颜色（可选，默认使用主题色） */
  color: z.string().optional(),
  /** 线宽（可选） */
  strokeWidth: z.number().optional(),
});

export type LineChartSeries = z.infer<typeof LineChartSeriesSchema>;

// ── 折线图完整 Props ──
export const LineChartPropsSchema = z.object({
  /** 图表标题 */
  title: z.string().optional(),
  /** 一条或多条折线数据 */
  series: z.array(LineChartSeriesSchema).min(1),
  /** X 轴标签 */
  xLabel: z.string().optional(),
  /** Y 轴标签 */
  yLabel: z.string().optional(),
  /** 是否显示数据点标记 */
  showPoints: z.boolean().optional().default(true),
  /** 是否显示网格线 */
  showGrid: z.boolean().optional().default(true),
  /** 动画入场帧数 */
  enterDuration: z.number().optional().default(30),
  /** 图表区域宽度 */
  chartWidth: z.number().optional().default(1600),
  /** 图表区域高度 */
  chartHeight: z.number().optional().default(800),
});

export type LineChartProps = z.infer<typeof LineChartPropsSchema>;

// ── 默认值 ──
export const LINE_CHART_DEFAULTS: LineChartProps = {
  series: [],
  showPoints: true,
  showGrid: true,
  enterDuration: 30,
  chartWidth: 1600,
  chartHeight: 800,
};
