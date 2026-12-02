/**
 * 中文字体启动门 —— 图文引擎的一部分：所有页面在首帧渲染前必须等它完成，
 * 否则中文会先渲成豆腐块。页面侧的用法见 src/compositions/TemplatePage.tsx 的 delayRender。
 *
 * 字体文件走 staticFile("fonts/…")：路径相对 Remotion 的 publicDir（common/assets，
 * 见 remotion.config.ts 的 Config.setPublicDir），实际读的是 common/assets/fonts/NotoSansSC.ttf。
 *
 * ⚠️ CJK_FONT_FAMILY 必须与 out/post/theme.json → canvas.font 的首选族名一致；
 *    换字体 = 换 ttf + 同时改这两处。
 */

import { staticFile } from "remotion";

/** @font-face 声明的族名，也是 theme.json → canvas.font 的首选族 */
export const CJK_FONT_FAMILY = "Noto Sans SC";

const FONT_FILE = "fonts/NotoSansSC.ttf";

let injected = false;

/** 注入思源黑体 @font-face（可变字体，覆盖 100–900 字重）。浏览器上下文一次性。 */
function injectCjkFont(): void {
  if (injected || typeof document === "undefined") return;
  const url = staticFile(FONT_FILE);
  const css = `@font-face{font-family:'${CJK_FONT_FAMILY}';font-style:normal;font-weight:100 900;src:url('${url}') format('truetype');}`;
  const style = document.createElement("style");
  style.id = "cjk-font-face";
  style.textContent = css;
  document.head.appendChild(style);
  injected = true;
}

/** 加载 100/400/700/900 四个字重；静态出图需在 delayRender 里 await。 */
export function loadCjkFont(): Promise<void> {
  injectCjkFont();
  if (typeof document === "undefined" || !("fonts" in document)) return Promise.resolve();
  const specs = [100, 400, 700, 900].map((w) => `${w} 100px "${CJK_FONT_FAMILY}"`);
  return Promise.all(specs.map((s) => document.fonts.load(s).catch(() => undefined))).then(
    () => undefined,
  );
}
