/**
 * ItemSelector 演示数据。
 *
 * 4 个越野车型，4:3 图片比例。
 * targetIndex 控制最终选中哪辆车（0-based）：
 *   0 = Ford Bronco
 *   1 = Jeep Wrangler
 *   2 = Mercedes G-Class
 *   3 = Hummer H1 ← 当前选中
 *
 * 总帧数 = calcTotalFrames(demo) = (1*4+2)*15 + 3*15*2 = 90 + 90 = 180
 *
 * 使用自己的图片：
 *   1. 将图片放到 public/assets/images/ 目录
 *   2. 修改下方 items 数组中的 image 字段为 staticFile("assets/images/你的文件名.png")
 *   3. 调整 targetIndex 选择最终要 highlighted 的车型
 *   4. 在 Root.tsx 中更新 ItemSelector 的 durationInFrames（用 calcTotalFrames 计算）
 */

import type { ItemSelectorProps } from "./schema";
import { staticFile } from "remotion";

export const itemSelectorDemo: ItemSelectorProps = {
  items: [
    {
      id: "vehicle-a",
      image: staticFile("assets/images/photo-1.png"),
      mainText: "Ford",
      subText: "Bronco",
    },
    {
      id: "vehicle-b",
      image: staticFile("assets/images/photo-2.png"),
      mainText: "Jeep",
      subText: "Wrangler",
    },
    {
      id: "vehicle-c",
      image: staticFile("assets/images/photo-3.png"),
      mainText: "Mercedes",
      subText: "G-Class",
    },
    {
      id: "vehicle-d",
      image: staticFile("assets/images/photo-4.png"),
      mainText: "Hummer",
      subText: "H1",
    },
  ],
  targetIndex: 3, // ← 修改这里选择最终选中的车型（0-3）
  direction: "vertical",
  stepInterval: 100,
  blinkCount: 3,
  blinkInterval: 15,
  itemWidth: 900,
  itemHeight: 675,
  itemGap: 80,
  frameBorderWidth: 8,
  frameBorderRadius: 20,
  cycles: 1,
  frameBorderGradient: "linear-gradient(135deg, #667eea 0%, #764ba2 50%, #f093fb 100%)",
  arrowColor: "#667eea",
};
