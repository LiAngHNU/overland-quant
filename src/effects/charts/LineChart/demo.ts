/**
 * LineChart 演示数据。
 *
 * 用于 EffectPreviews Composition 中注册预览。
 */

import type { LineChartProps } from "./schema";

export const lineChartDemo: LineChartProps = {
  title: "改装项目对比趋势",
  series: [
    {
      label: "素车",
      data: [
        { x: 1, y: 60 },
        { x: 2, y: 65 },
        { x: 3, y: 62 },
        { x: 4, y: 70 },
        { x: 5, y: 68 },
        { x: 6, y: 72 },
      ],
      color: "#94A3B8",
      strokeWidth: 3,
    },
    {
      label: "改装后",
      data: [
        { x: 1, y: 60 },
        { x: 2, y: 75 },
        { x: 3, y: 82 },
        { x: 4, y: 88 },
        { x: 5, y: 91 },
        { x: 6, y: 95 },
      ],
      color: "#F59E0B",
      strokeWidth: 3,
    },
  ],
  xLabel: "测试项目",
  yLabel: "得分",
  showPoints: true,
  showGrid: true,
  enterDuration: 30,
  chartWidth: 1600,
  chartHeight: 800,
};
