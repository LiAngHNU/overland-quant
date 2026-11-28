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
 * 素材：出图前自动跑一次 sync（scene-XX/asset/ → common/assets/scenes/<slug>/<sceneId>/），
 *       所以 JSON 里直接写 "asset/xxx.png" 就能热更看到，不用手拷。
 */

import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import fs from "fs";
import path from "path";
import { episodeProjectDir, hi4tScenes, type TemplateScene } from "../post_engine/templates";
import { PUBLIC_DIR, ROOT, SRC_ENTRY } from "./lib/paths";
import { syncProjectAssets } from "./lib/scene";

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
  const projectDir = path.resolve(ROOT, episodeProjectDir);
  const { reports, orphans } = syncProjectAssets(projectDir, PUBLIC_DIR, targets.map((t) => t.id));
  const added = reports.reduce((n, r) => n + r.copied.length, 0);
  const pruned = reports.reduce((n, r) => n + r.removed.length, 0);
  if (added || pruned) console.log(`🪄 素材同步：落地 ${added} 个，清理旧文件 ${pruned} 个`);
  if (orphans.length) console.log(`   ⚠️ 缓存里有已不存在的 scene 目录：${orphans.join(", ")}`);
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
