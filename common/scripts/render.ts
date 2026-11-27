/**
 * 视频出片脚本（scene 驱动）—— 把 out/video/<期>/scene-XX/script/scene.json 渲成 MP4。
 *
 * 用法（在项目根执行）：
 *   npx ts-node common/scripts/render.ts --list
 *   npx ts-node common/scripts/render.ts --project out/video/002-xxx --scene 1
 *   npx ts-node common/scripts/render.ts --project out/video/002-xxx --all --promote
 *
 * 每个 scene 的 script/scene.json 是「渲染清单」，声明用哪个 Composition、什么编解码、传什么参数：
 *   { "id":"scene-01", "engine":"remotion", "compositionId":"Xxx", "codec":"h264",
 *     "durationInFrames":230, "inputProps":{} }
 * engine=="capcut" 的镜头由剪映合成，本脚本跳过，流程见 out/video/EDIT-SPEC.md。
 *
 * 产物：scene-XX-v{N.M}.mp4（自动递增）；--promote 后复制成定稿 scene-XX.mp4
 */

import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";
import fs from "fs";
import path from "path";
import { OUT_DIR, PUBLIC_DIR, ROOT, SRC_ENTRY } from "./lib/paths";
import { nextVersion, parseArgs, promote, readJson, type ProjectJson } from "./lib/scene";

interface VideoSceneManifest {
  id: string;
  label?: string;
  engine: "remotion" | "capcut";
  compositionId?: string;
  codec?: string;
  inputProps?: Record<string, unknown>;
}

function listProjects(): string[] {
  const base = path.join(OUT_DIR, "video");
  if (!fs.existsSync(base)) return [];
  return fs
    .readdirSync(base, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => `out/video/${d.name}`);
}

async function main(): Promise<void> {
  const args = parseArgs(ROOT);

  if (process.argv.includes("--list")) {
    console.log("📋 视频项目：");
    const ps = listProjects();
    if (!ps.length) console.log("   （暂无）");
    ps.forEach((p) => console.log(`   - ${p}`));
    return;
  }

  if (!args.project) {
    throw new Error("请用 --project out/video/<期号>-<slug> 指定项目");
  }
  const projectPath = path.join(args.project, "project.json");
  if (!fs.existsSync(projectPath)) throw new Error(`找不到 ${projectPath}`);
  const project = readJson<ProjectJson>(projectPath);

  const targets = args.scene ? [project.scenes[args.scene - 1]] : project.scenes;

  console.log(`🎬 视频渲染：${project.title}（目标 ${targets.length}/${project.scenes.length} scene）`);
  console.log("📦 Bundling...");
  const serveUrl = await bundle({ entryPoint: SRC_ENTRY, publicDir: PUBLIC_DIR });

  for (const sc of targets) {
    const sceneDir = path.join(args.project, sc.id);
    const manifestPath = path.join(sceneDir, "script", "scene.json");
    if (!fs.existsSync(manifestPath)) throw new Error(`缺少 ${manifestPath}`);
    const manifest = readJson<VideoSceneManifest>(manifestPath);

    if (manifest.engine !== "remotion" || !manifest.compositionId) {
      console.log(`  ⏭  ${sc.id}：engine=${manifest.engine}，非 Remotion 直渲，跳过（见 EDIT-SPEC.md）`);
      continue;
    }

    const inputProps = manifest.inputProps ?? {};
    const composition = await selectComposition({
      serveUrl,
      id: manifest.compositionId,
      inputProps,
    });

    const version = nextVersion(sceneDir, sc.id, "mp4");
    const outFile = path.join(sceneDir, `${sc.id}-${version}.mp4`);

    await renderMedia({
      composition,
      serveUrl,
      codec: (manifest.codec as "h264") ?? "h264",
      outputLocation: outFile,
      inputProps,
      onProgress: (data) => {
        if (data.progress % 0.1 < 0.01) process.stdout.write(`\r   ${sc.id} 进度: ${(data.progress * 100).toFixed(0)}%`);
      },
    });
    console.log(`\n  ✅ ${sc.id} (${manifest.compositionId}) → ${sc.id}-${version}.mp4`);

    if (args.promote) {
      const dest = promote(sceneDir, sc.id, "mp4");
      if (dest) console.log(`     ⭐ 定稿 → ${path.basename(dest)}`);
    }
  }

  console.log(`\n🏁 完成 → ${args.project}`);
}

main().catch((err) => {
  console.error("❌ 渲染失败:", err);
  process.exit(1);
});
