/**
 * 全局主题常量：颜色、字号、间距、spring 预设。
 *
 * ⚠️ Remotion 约束：
 * - 所有动画由 useCurrentFrame() 驱动，禁止 CSS @keyframes / Tailwind animate-* / R3F useFrame()
 * - interpolate 一律加 extrapolateRight: 'clamp'（使用 lib/animation.ts 封装）
 * - 图片用 <Img>，不用原生 <img>
 * - 静态素材放 public/，用 staticFile() 引用
 */

// ── 视频规格 ──
export const VIDEO_WIDTH = 1920;
export const VIDEO_HEIGHT = 1080;
export const VIDEO_FPS = 30;

// ── 调色板 ──
export const colors = {
  bg: "#0F172A",
  bgAlt: "#1E293B",
  primary: "#F59E0B",
  primaryLight: "#FCD34D",
  accent: "#10B981",
  danger: "#EF4444",
  text: "#F8FAFC",
  textMuted: "#94A3B8",
  border: "#334155",
  white: "#FFFFFF",
  black: "#000000",
} as const;

export type ThemeColor = keyof typeof colors;

// ── 字号 ──
export const fontSizes = {
  xs: 20,
  sm: 28,
  md: 36,
  lg: 48,
  xl: 64,
  xxl: 96,
  hero: 128,
} as const;

// ── 间距 ──
export const spacing = {
  xs: 8,
  sm: 16,
  md: 24,
  lg: 40,
  xl: 64,
  xxl: 96,
} as const;

// ── Spring 预设 ──
export const springPresets = {
  gentle: { damping: 200, stiffness: 80, mass: 1 },
  default: { damping: 80, stiffness: 120, mass: 0.5 },
  snappy: { damping: 20, stiffness: 200, mass: 0.3 },
  slow: { damping: 300, stiffness: 50, mass: 2 },
  bounce: { damping: 10, stiffness: 150, mass: 0.8 },
} as const;

export type SpringPreset = keyof typeof springPresets;

// ── 标注组件专用颜色和字体 ──
export const COLORS = {
  gradientHighlight: "linear-gradient(135deg, #667eea 0%, #764ba2 50%, #f093fb 100%)",
  textPrimary: "#FFFFFF",
  textSecondary: "#A0A0B0",
  lineStroke: "rgba(200, 200, 220, 0.6)",
  lineHighlight: "#667eea",
} as const;

export const FONTS = {
  number: "Inter, -apple-system, sans-serif",
} as const;
