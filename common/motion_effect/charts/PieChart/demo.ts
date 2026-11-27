/**
 * PieChart 演示数据。
 */

import type { PieChartProps } from "./schema";

export const pieChartDemo: PieChartProps = {
  title: "改装费用分布",
  slices: [
    { label: "悬挂系统", value: 35, color: "#F59E0B" },
    { label: "轮胎轮毂", value: 25, color: "#10B981" },
    { label: "动力系统", value: 20, color: "#3B82F6" },
    { label: "外观套件", value: 12, color: "#8B5CF6" },
    { label: "其他", value: 8, color: "#64748B" },
  ],
  donut: true,
  innerRadiusRatio: 0.5,
  showPercentages: true,
  showLegend: true,
  enterDuration: 30,
  radius: 350,
  centerX: 960,
  centerY: 540,
};
