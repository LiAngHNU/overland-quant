/**
 * ItemSelector 数据 schema。
 *
 * 3D 循环选择器动效，用于越野车改装部件选择、配置对比等场景。
 *
 * ⚠️ Remotion 约束：
 * - 所有动画由 useCurrentFrame() 驱动，禁止 CSS @keyframes / transition
 * - interpolate 一律加 extrapolateRight: 'clamp'
 * - 图片用 <Img>，不用原生 <img>
 */

import { z } from "zod";

// ── 单个选项 ──
export const ItemSelectorItemSchema = z.object({
  /** 唯一标识 */
  id: z.string(),
  /** 图片路径（使用 staticFile() 或完整 URL） */
  image: z.string(),
  /** 主标题（白色粗体大字） */
  mainText: z.string(),
  /** 副标题（渐变色小字） */
  subText: z.string(),
});

export type ItemSelectorItem = z.infer<typeof ItemSelectorItemSchema>;

// ── ItemSelector 完整 Props ──
export const ItemSelectorPropsSchema = z.object({
  /** 选项列表（>= 3 项，循环展示） */
  items: z.array(ItemSelectorItemSchema).min(3),
  /** 最终选中的索引（0-based） */
  targetIndex: z.number().int(),
  /** 滚动方向 */
  direction: z.enum(["horizontal", "vertical"]).default("horizontal"),
  /** 每格跳动的总帧数（包含加速和减速） */
  stepInterval: z.number().default(15),
  /** 选中后闪烁次数 */
  blinkCount: z.number().default(3),
  /** 每次闪烁的帧数 */
  blinkInterval: z.number().default(15),

  // ── 尺寸 ──
  /** 单个 item 宽度（px） */
  itemWidth: z.number().default(900),
  /** 单个 item 高度（px） */
  itemHeight: z.number().default(675),
  /** 目标图片比例（宽/高，如 16/9=1.777）。给了就按 itemWidth ÷ 比例 反推高度，忽略 itemHeight */
  targetAspectRatio: z.number().optional(),
  /** item 间距（px） */
  itemGap: z.number().default(80),
  /** 选择框边框宽度（px） */
  frameBorderWidth: z.number().default(8),
  /** 选择框圆角（px） */
  frameBorderRadius: z.number().default(20),

  // ── 循环 ──
  /** 完整循环圈数（0 = 直接滑到目标；1 = 转一整轮再停到目标） */
  cycles: z.number().default(1),

  // ── 样式 ──
  /** 选择框边框渐变色（CSS gradient 或纯色） */
  frameBorderGradient: z
    .string()
    .default("linear-gradient(135deg, #667eea 0%, #764ba2 50%, #f093fb 100%)"),
  /** 箭头颜色 */
  arrowColor: z.string().default("#667eea"),
});

export type ItemSelectorProps = z.infer<typeof ItemSelectorPropsSchema>;

// ── 默认值 ──
export const ITEM_SELECTOR_DEFAULTS: ItemSelectorProps = {
  items: [],
  targetIndex: 0,
  direction: "horizontal",
  stepInterval: 15,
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

/**
 * 计算总帧数。
 * totalSteps = cycles * items.length + targetIndex
 * totalFrames = totalSteps * stepInterval + blinkCount * blinkInterval * 2
 */
export function calcTotalFrames(props: ItemSelectorProps): number {
  const totalSteps = props.cycles * props.items.length + props.targetIndex;
  const scrollFrames = totalSteps * props.stepInterval;
  const blinkFrames = props.blinkCount * props.blinkInterval * 2;
  return scrollFrames + blinkFrames;
}
