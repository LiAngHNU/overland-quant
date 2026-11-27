/**
 * 统一字体加载。
 *
 * 使用 @remotion/google-fonts 或 loadFont() 注册自定义字体。
 * 所有字体在此文件集中管理，组件通过 FONT_FAMILY 引用。
 *
 * ⚠️ Remotion 约束：
 * - 字体必须在渲染前加载完毕，使用 waitForFont() 或 delayRender()
 * - 静态字体文件放 common/assets/fonts/，用 staticFile("fonts/xxx.ttf") 引用
 *   （staticFile 的路径相对 publicDir，即 common/assets，见 remotion.config.ts）
 */

import { staticFile } from "remotion";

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
let injected = false;

/** 注入思源黑体 @font-face（可变字体，覆盖 100–900 字重）。浏览器上下文一次性。 */
export function injectCjkFont(): void {
  if (injected || typeof document === "undefined") return;
  const url = staticFile("fonts/NotoSansSC.ttf");
  const css = `@font-face{font-family:'Noto Sans SC';font-style:normal;font-weight:100 900;src:url('${url}') format('truetype');}`;
  const style = document.createElement("style");
  style.id = "cjk-font-face";
  style.textContent = css;
  document.head.appendChild(style);
  injected = true;
}

/** 加载各字重；still 渲染需在 delayRender 里 await，避免中文豆腐块。 */
export function loadCjkFont(): Promise<void> {
  injectCjkFont();
  if (typeof document === "undefined" || !("fonts" in document)) return Promise.resolve();
  const specs = [
    '100 100px "Noto Sans SC"',
    '400 100px "Noto Sans SC"',
    '700 100px "Noto Sans SC"',
    '900 100px "Noto Sans SC"',
  ];
  return Promise.all(specs.map((s) => document.fonts.load(s).catch(() => undefined))).then(
    () => undefined,
  );
}

/** 兼容旧签名：同步注入字体声明（真正等待请用 loadCjkFont）。 */
export function loadFonts(): void {
  injectCjkFont();
}
