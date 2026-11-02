/**
 * 统一字体加载。
 *
 * 使用 @remotion/google-fonts 或 loadFont() 注册自定义字体。
 * 所有字体在此文件集中管理，组件通过 FONT_FAMILY 引用。
 *
 * ⚠️ Remotion 约束：
 * - 字体必须在渲染前加载完毕，使用 waitForFont() 或 delayRender()
 * - 静态字体文件放 public/assets/fonts/，用 staticFile() 引用
 */

// ── 字体族常量 ──
export const FONT_FAMILY = {
  sans: "Inter",
  mono: "JetBrains Mono",
  display: "Oswald",
  cjk: "Noto Sans SC",
} as const;

export type FontFamilyKey = keyof typeof FONT_FAMILY;

/**
 * 加载所有需要的字体。
 * 在 Root.tsx 或首帧调用，配合 delayRender() / continueRender() 使用。
 */
export function loadFonts(): void {
  // TODO: 使用 @remotion/google-fonts 加载 Google Fonts
  // 示例：
  // import { loadFont } from '@remotion/google-fonts/Inter';
  // loadFont();
  //
  // 自定义字体：
  // import { loadFont } from '@remotion/fonts';
  // loadFont({
  //   src: staticFile('assets/fonts/inter-var.woff2'),
  //   family: FONT_FAMILY.sans,
  // });
}
