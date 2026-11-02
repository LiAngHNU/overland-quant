/**
 * 抖音竖屏安全区常量。
 *
 * 虽然本项目输出横屏 1920×1080，但部分视频可能需要叠加竖屏安全区参考线
 * 或裁切为 9:16 预览。此文件提供相关常量。
 */

import { VIDEO_WIDTH, VIDEO_HEIGHT } from "./theme";

// ── 抖音竖屏（9:16）安全区 ──
export const TIKTOK_SAFE_AREA = {
  // 竖屏尺寸
  width: 1080,
  height: 1920,

  // 顶部安全区（状态栏 + 头像区）
  top: 180,
  // 底部安全区（互动按钮 + 文案区）
  bottom: 300,
  // 左右安全区
  side: 40,

  // 内容安全区
  contentTop: 180,
  contentBottom: 1620,
  contentLeft: 40,
  contentRight: 1040,
  contentWidth: 1000,
  contentHeight: 1440,
} as const;

// ── 横屏转竖屏参考线 ──
export const LANDSCAPE_TO_PORTRAIT_GUIDE = {
  // 横屏中对应竖屏安全区的位置
  centerGuide: {
    x: VIDEO_WIDTH / 2,
    y: VIDEO_HEIGHT / 2,
    width: (VIDEO_HEIGHT * 9) / 16,
    height: VIDEO_HEIGHT,
  },
} as const;
