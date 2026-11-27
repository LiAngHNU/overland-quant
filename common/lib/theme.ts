/**
 * 视频全局配置的读取入口 —— 值本身不在这里，在 out/video/theme.json。
 *
 * ┌─ 想改画幅/配色/字号/手感 → 直接编辑 out/video/theme.json，存盘即热更，不用碰代码
 * └─ 这个文件只做三件事：读 JSON、给它上 TS 类型、导出老名字的常量（动效组件都从这里取）
 *
 * ⚠️ Remotion 约束（写动效时必须遵守，违反会导致逐帧渲染和实时预览不一致）：
 * - 所有动画由 useCurrentFrame() 驱动，禁止 CSS @keyframes / Tailwind animate-* / R3F useFrame()
 * - interpolate 一律加 extrapolateRight:"clamp"（用 common/lib/animation.ts 的封装）
 * - 图片用 <Img>，不用原生 <img>
 * - 静态素材放 common/assets/，用 staticFile() 引用（路径相对 common/assets，不要写 "assets/" 前缀）
 */

import themeJson from "../../out/video/theme.json";

export const videoTheme = themeJson;

// ── 视频规格（Root.tsx 注册组合时读这三个） ──
export const VIDEO_WIDTH = themeJson.canvas.width;
export const VIDEO_HEIGHT = themeJson.canvas.height;
export const VIDEO_FPS = themeJson.canvas.fps;

// ── 通用调色板 ──
export const colors = themeJson.colors;
export type ThemeColor = keyof typeof colors;

// ── 字号 / 间距 ──
export const fontSizes = themeJson.fontSizes;
export const spacing = themeJson.spacing;

// ── Spring 预设（动效手感） ──
export const springPresets = themeJson.springPresets;
export type SpringPreset = keyof typeof springPresets;

// ── 标注类动效（尺寸线 / 角度弧）专用 ──
export const COLORS = themeJson.annotationColors;
export const FONTS = { number: themeJson.annotationColors.numberFont } as const;

// ── 安全区参考（竖屏发布时把内容收进这块矩形） ──
export const TIKTOK_SAFE_AREA = themeJson.safeAreas.tiktokPortrait;
