/**
 * 批量渲染脚本。
 *
 * 输出文件名格式：out/<episode-id>_<timestamp>.mp4
 * 避免覆盖已有渲染产物。
 *
 * ⚠️ Remotion 约束：
 * - inputProps 同时传给 selectComposition 和 renderMedia
 * - 使用 @remotion/renderer 的 API
 *
 * 用法：
 *   npx ts-node scripts/render.ts                    # 渲染所有 episodes
 *   npx ts-node scripts/render.ts --episode 000      # 渲染指定 episode
 *   npx ts-node scripts/render.ts --list             # 列出可用 episodes
 */

import { bundle } from "@remotion/bundler";
import {
  renderMedia,
  selectComposition,
  type RenderMediaOnProgress,
} from "@remotion/renderer";
import path from "path";
import fs from "fs";

// ── 配置 ──
const ENTRY_POINT = path.resolve(__dirname, "../src/index.ts");
const OUTPUT_DIR = path.resolve(__dirname, "../out");

interface RenderOptions {
  episodeId?: string;
  list?: boolean;
}

function parseArgs(): RenderOptions {
  const args = process.argv.slice(2);
  const options: RenderOptions = {};

  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--episode" && args[i + 1]) {
      options.episodeId = args[i + 1];
      i++;
    } else if (args[i] === "--list") {
      options.list = true;
    }
  }

  return options;
}

function listEpisodes(): string[] {
  const episodesDir = path.resolve(__dirname, "../src/episodes");
  if (!fs.existsSync(episodesDir)) return [];

  return fs
    .readdirSync(episodesDir, { withFileTypes: true })
    .filter((dirent) => dirent.isDirectory() && dirent.name !== "000-template")
    .map((dirent) => {
      const metaPath = path.join(episodesDir, dirent.name, "meta.json");
      if (fs.existsSync(metaPath)) {
        const meta = JSON.parse(fs.readFileSync(metaPath, "utf-8"));
        return `${dirent.name} — ${meta.title || "无标题"}`;
      }
      return dirent.name;
    });
}

function getTimestamp(): string {
  const now = new Date();
  return now.toISOString().replace(/[:.]/g, "-").slice(0, 19);
}

async function renderEpisode(episodeId: string): Promise<void> {
  console.log(`\n🎬 开始渲染 Episode ${episodeId}...`);

  // 1. Bundle
  console.log("📦 Bundling...");
  const bundleLocation = await bundle({
    entryPoint: ENTRY_POINT,
    webpackOverride: (config) => config,
  });

  // 2. 加载 episode 数据
  const episodeDir = path.resolve(__dirname, `../src/episodes/${episodeId}`);
  const metaPath = path.join(episodeDir, "meta.json");

  if (!fs.existsSync(metaPath)) {
    console.error(`❌ Episode ${episodeId} 不存在或缺少 meta.json`);
    process.exit(1);
  }

  const meta = JSON.parse(fs.readFileSync(metaPath, "utf-8"));

  // 3. 构建 inputProps
  // TODO: 从各 scene 的 dataFile 加载数据并组装
  const inputProps = {
    episodeId,
    scenes: meta.scenes || [],
  };

  // 4. selectComposition
  const compositionId = `Episode${episodeId.charAt(0).toUpperCase() + episodeId.slice(1)}`;
  const composition = await selectComposition({
    serveUrl: bundleLocation,
    id: compositionId,
    inputProps,
  });

  // 5. renderMedia
  const outputFile = path.join(
    OUTPUT_DIR,
    `${episodeId}_${getTimestamp()}.mp4`,
  );

  await renderMedia({
    composition,
    serveUrl: bundleLocation,
    codec: "h264",
    outputLocation: outputFile,
    inputProps,
    onProgress: ({ progress }: RenderMediaOnProgress) => {
      if (progress % 0.1 < 0.01) {
        process.stdout.write(`\r   进度: ${(progress * 100).toFixed(1)}%`);
      }
    },
  });

  console.log(`\n✅ 渲染完成: ${outputFile}`);
}

async function main(): Promise<void> {
  const options = parseArgs();

  if (options.list) {
    console.log("📋 可用 Episodes:");
    const episodes = listEpisodes();
    if (episodes.length === 0) {
      console.log("   （暂无，请先创建 episode 目录）");
    } else {
      episodes.forEach((ep) => console.log(`   - ${ep}`));
    }
    return;
  }

  // 确保输出目录存在
  if (!fs.existsSync(OUTPUT_DIR)) {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  }

  if (options.episodeId) {
    await renderEpisode(options.episodeId);
  } else {
    console.log("🎬 渲染所有 Episodes...");
    const episodesDir = path.resolve(__dirname, "../src/episodes");
    const episodeDirs = fs
      .readdirSync(episodesDir, { withFileTypes: true })
      .filter(
        (dirent) =>
          dirent.isDirectory() && dirent.name !== "000-template",
      )
      .map((dirent) => dirent.name);

    for (const epId of episodeDirs) {
      await renderEpisode(epId);
    }

    console.log(`\n🎉 全部渲染完成，共 ${episodeDirs.length} 个 Episode`);
  }
}

main().catch((err) => {
  console.error("❌ 渲染失败:", err);
  process.exit(1);
});
