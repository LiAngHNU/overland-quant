/**
 * AngleArc 演示数据。
 *
 * 展示一个 33° 接近角标注。
 * 动画时长 60 帧（2秒 @ 30fps）。
 */

import type { AngleArcProps } from "./AngleArc";

export const angleArcDemo: AngleArcProps = {
  cx: 960,
  cy: 540,
  radius: 200,
  startAngle: 0,
  endAngle: 33,
  value: 33,
  unit: "°",
  delay: 0,
  duration: 60,
};
