/**
 * 模板快速核对图：吃 out/…/scene-XX/script/scene.json 这份真源，出一张 PNG 用来看效果。
 * 和 Studio 同源，改完 JSON 不用开浏览器就能对一眼。
 *
 * 用法（在项目根执行）：
 *   npx ts-node common/scripts/render-template.ts                     # 默认第一个 scene
 *   npx ts-node common/scripts/render-template.ts --scene scene-02
 *   npx ts-node common/scripts/render-template.ts --all
 *   npx ts-node common/scripts/render-template.ts --all --grid        # 叠加安全区/网格参考线
 *
 * 产物：out/_preview/<sceneId>.png（临时核对用，可随时删；正式出图请用 render-post.ts）
 *
 * ⚠️ 这里不做 materializeAssets：scene.json 的 "asset/…" 由注册表改写成静态目录路径，
 *    所以素材必须已经落地在 common/assets/scenes/<slug>/<sceneId>/ 下（render-post.ts 负责拷贝）。
 */

import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import fs from "fs";
import path from "path";
import { hi4tScenes, type TemplateScene } from "../post_engine/templates";
import { PUBLIC_DIR, SRC_ENTRY } from "./lib/paths";

const OUT = path.resolve(__dirname, "../../out/_preview");

const getFlag = (flag: string): string | undefined => {
  const argv = process.argv.slice(2);
  const i = argv.indexOf(flag);
  return i >= 0 ? argv[i + 1] : undefined;
};

async function main(): Promise<void> {
  const argv = process.argv.slice(2);
  const showGrid = argv.includes("--grid");
  const sceneArg = getFlag("--scene");
  const picked = argv.includes("--all")
    ? hi4tScenes
    : sceneArg
      ? hi4tScenes.filter((s) => s.id === sceneArg || sceneArg.includes(s.id))
      : [hi4tScenes[0]];
  if (picked.length === 0) throw new Error(`未注册的 scene: ${sceneArg}（见 common/post_engine/templates/index.ts）`);
  const targets: TemplateScene[] = picked;

  fs.mkdirSync(OUT, { recursive: true });
  console.log(`🧩 模板核对图：${targets.map((t) => t.id).join(", ")}${showGrid ? " + 网格" : ""}`);
  // publicDir 必须与 remotion.config.ts 的 Config.setPublicDir 一致
  const serveUrl = await bundle({ entryPoint: SRC_ENTRY, publicDir: PUBLIC_DIR });

  for (const scene of targets) {
    const inputProps = { page: { ...scene.doc, showGrid }, pageNo: scene.pageNo, total: scene.total };
    const composition = await selectComposition({ serveUrl, id: "TemplatePage", inputProps });
    const file = path.join(OUT, `${scene.id}.png`);
    await renderStill({ serveUrl, composition, inputProps, output: file, imageFormat: "png", frame: 0 });
    console.log(`  ✅ ${scene.id} ${scene.label} → ${file}`);
  }
}

main().catch((err) => {
  console.error("❌ 渲染失败：", err);
  process.exit(1);
});
