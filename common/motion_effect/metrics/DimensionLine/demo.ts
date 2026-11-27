/**
 * DimensionLine 演示数据。
 *
 * 展示一条水平长度标注线，模拟车辆轴距标注。
 * 动画时长 60 帧（2秒 @ 30fps）。
 */

import type { DimensionLineProps } from "./DimensionLine";

export const dimensionLineDemo: DimensionLineProps = {
  x1: 460,
  y1: 540,
  x2: 1460,
  y2: 540,
  value: 3300,
  unit: "mm",
  labelPosition: "top",
  delay: 0,
  duration: 60,
};