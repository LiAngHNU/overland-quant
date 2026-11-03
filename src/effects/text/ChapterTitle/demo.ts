/**
 * ChapterTitle 演示数据。
 *
 * 4 个章节，目标停在第 3 章（index=2）。
 * 动画流程：滚动到第3章 → 停留 → 选择框淡出 + 非目标章节消失
 *
 * 总帧数 = calcTotalFrames(demo) = 30 + 60 + 30 = 120
 */

import type { ChapterTitleProps } from "./schema";

export const chapterTitleDemo: ChapterTitleProps = {
  chapters: [
    {
      part: "PART.1",
      title: "前世今生",
      subtitle: "从战场工具到民用图腾",
    },
    {
      part: "PART.2",
      title: "硬核改装",
      subtitle: "悬挂、轮胎与动力系统升级",
    },
    {
      part: "PART.3",
      title: "量化分析",
      subtitle: "数据驱动的改装方案优化",
    },
    {
      part: "PART.4",
      title: "未来展望",
      subtitle: "智能化与可持续越野生态",
    },
  ],
  targetChapter: 2, // 停在第 3 章（0-indexed）
  holdDuration: 60,
  transitionDuration: 30,
  fadeOutDuration: 30,
  frameWidth: 1200,
  frameHeight: 300,
  chapterHeight: 240,
};
