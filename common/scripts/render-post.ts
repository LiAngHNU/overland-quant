/**
 * 图文出图脚本（scene 驱动）—— 把 out/post/<期>/scene-XX/script/scene.json 渲成 PNG。
 *
 * 用法（在项目根执行）：
 *   npx ts-node common/scripts/render-post.ts --all
 *   npx ts-node common/scripts/render-post.ts --scene 2
 *   npx ts-node common/scripts/render-post.ts --project out/post/001-2nd-gen-hi4t --scene 1 --promote
 *
 * 产物：
 *   - 每次自动递增的版本片： scene-XX/scene-XX-v{N.M}.png
 *   - 定稿（--promote）：    scene-XX/scene-XX.png
 *
 * 路由规则：图文只有一种版式引擎 —— scene.json 一律走 1620×3366 的 TemplatePage。
 *
 * ⚠️ Remotion 约束：
 * - 每个 scene 都要重新 selectComposition：composition 会把本次 inputProps 固化
 * - 中文字体由页面组件 delayRender 等待（common/post_engine/fonts.loadCjkFont）
 * - scene.json 里 "asset/…" 引用的素材由 syncProjectAssets 落到 PUBLIC_DIR/scenes/<slug>/<sceneId>/
 */

import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import fs from "fs";
import path from "path";
import type { TemplateDoc } from "../post_engine/types";
import { PUBLIC_DIR, ROOT, SRC_ENTRY } from "./lib/paths";
import {
  materializeAssets,
  nextVersion,
  parseArgs,
  promote,
  readJson,
  syncProjectAssets,
  type ProjectJson,
} from "./lib/scene";

const ENTRY_POINT = SRC_ENTRY;
const DEFAULT_PROJECT = path.join(ROOT, "out/post/001-2nd-gen-hi4t");

// 图文只有一种版式引擎：1620×3366 的 TemplatePage（尺寸跟着 theme.json → canvas 走）
const COMPOSITION_ID = "TemplatePage";

async function main(): Promise<void> {
  const args = parseArgs(ROOT);
  const projectDir = args.project ?? DEFAULT_PROJECT;
  const projectPath = path.join(projectDir, "project.json");
  if (!fs.existsSync(projectPath)) {
    throw new Error(`找不到 project.json: ${projectPath}`);
  }
  const project = readJson<ProjectJson>(projectPath);
  const total = project.scenes.length;

  const targets = args.scene
    ? [project.scenes[args.scene - 1]]
    : project.scenes;
  if (!targets || targets.length === 0) throw new Error("没有匹配的 scene");

  console.log(`🖼  图文渲染：${project.title}（目标 ${targets.length}/${total} scene）`);
  // 先对齐素材缓存（含清掉源目录已删的同名旧文件），再 materializeAssets 改写路径
  const { reports, orphans } = syncProjectAssets(
    projectDir,
    PUBLIC_DIR,
    targets.map((s) => s.id),
  );
  const added = reports.reduce((n, r) => n + r.copied.length, 0);
  const pruned = reports.reduce((n, r) => n + r.removed.length, 0);
  if (added || pruned) console.log(`🪄 素材同步：落地 ${added} 个，清理旧文件 ${pruned} 个`);
  if (orphans.length) console.log(`   ⚠️ 缓存里有 project.json 之外的 scene：${orphans.join(", ")}`);
  console.log(`📦 Bundling...`);
  // publicDir 必须和 remotion.config.ts 里的 Config.setPublicDir 一致，否则 staticFile 取不到素材
  const serveUrl = await bundle({ entryPoint: ENTRY_POINT, publicDir: PUBLIC_DIR });

  for (const sc of targets) {
    const sceneDir = path.join(projectDir, sc.id);
    const scenePath = path.join(sceneDir, "script", "scene.json");
    if (!fs.existsSync(scenePath)) throw new Error(`缺少 ${scenePath}`);

    const rawPage = readJson<TemplateDoc>(scenePath);
    const pageNo = project.scenes.findIndex((s) => s.id === sc.id) + 1;
    const page = materializeAssets(rawPage, sceneDir, project.slug, sc.id, PUBLIC_DIR);

    const version = nextVersion(sceneDir, sc.id, "png");
    const outFile = path.join(sceneDir, `${sc.id}-${version}.png`);
    const inputProps = { page, pageNo, total };

    const composition = await selectComposition({ serveUrl, id: COMPOSITION_ID, inputProps });
    await renderStill({
      serveUrl,
      composition,
      inputProps,
      output: outFile,
      imageFormat: "png",
      frame: 0,
    });
    console.log(`  ✅ ${sc.id}（${page.elements.length} 个元素）→ ${sc.id}-${version}.png`);

    if (args.promote) {
      const dest = promote(sceneDir, sc.id, "png");
      if (dest) console.log(`     ⭐ 定稿 → ${path.basename(dest)}`);
    }
  }

  console.log(`\n🏁 完成 → ${projectDir}`);
}

main().catch((err) => {
  console.error("❌ 渲染失败：", err);
  process.exit(1);
});
