/**
 * ChapterTitle 数据 schema。
 *
 * 定义章节标题模板接收的数据形状。
 * 用于视频章节过渡、目录展示等场景。
 */

import { z } from "zod";

// ── 单个章节 ──
export const ChapterItemSchema = z.object({
  /** 章节编号，如 "PART.1" */
  part: z.string(),
  /** 主标题 */
  title: z.string(),
  /** 副标题 */
  subtitle: z.string(),
});

export type ChapterItem = z.infer<typeof ChapterItemSchema>;

// ── ChapterTitle 完整 Props ──
export const ChapterTitlePropsSchema = z.object({
  /** 章节列表 */
  chapters: z.array(ChapterItemSchema).min(1),
  /** 目标章节索引（0-indexed） */
  targetChapter: z.number().int().min(0),
  /** 每个章节在正中间停留的帧数 */
  holdDuration: z.number().default(60),
  /** 章节滚动的帧数 */
  transitionDuration: z.number().default(30),
  /** 选择框和非目标章节淡出的帧数 */
  fadeOutDuration: z.number().default(30),
  /** 选择框宽度 */
  frameWidth: z.number().default(1200),
  /** 选择框高度 */
  frameHeight: z.number().default(300),
  /** 单个章节高度（用于滚动计算） */
  chapterHeight: z.number().default(240),
});

export type ChapterTitleProps = z.infer<typeof ChapterTitlePropsSchema>;

// ── 默认值 ──
export const CHAPTER_TITLE_DEFAULTS: ChapterTitleProps = {
  chapters: [],
  targetChapter: 0,
  holdDuration: 60,
  transitionDuration: 30,
  fadeOutDuration: 30,
  frameWidth: 1200,
  frameHeight: 300,
  chapterHeight: 240,
};

/**
 * 计算总帧数。
 * 动画流程：滚动过渡 → 停留 → 淡出
 * totalFrames = transitionDuration + holdDuration + fadeOutDuration
 */
export function calcTotalFrames(props: ChapterTitleProps): number {
  return (
    props.transitionDuration +
    props.holdDuration +
    props.fadeOutDuration
  );
}
