/**
 * 素材同步：把 out/…/scene-XX/asset/ 镜像到 Remotion 静态缓存目录。
 *
 * 为什么需要它：真源 scene.json 里素材写成 "asset/xxx.png"（相对 scene 目录），
 * 而 <Img src={staticFile(...)}> 只认 common/assets。render-post.ts 出图前会自动同步，
 * 但 Studio 预览是 webpack 直接读 JSON（只做路径改写、不拷文件）—— 图没落地就一直 404，
 * 或者读到上一期/上一页留下的同名旧文件。所以：丢完素材先跑一次这个。
 *
 * 用法（在项目根执行）：
 *   npx ts-node common/scripts/sync-assets.ts                          # 默认那期的全部 scene
 *   npx ts-node common/scripts/sync-assets.ts --scene scene-02
 *   npx ts-node common/scripts/sync-assets.ts --project out/post/001-2nd-gen-hi4t
 *   npx ts-node common/scripts/sync-assets.ts --all                    # out/post + out/video 全扫
 *
 * 同步是「镜像」语义：源目录里删掉的素材，缓存里的同名文件也会删掉（缓存可重建，删了不丢东西）。
 */

import fs from "fs";
import path from "path";
import { OUT_POST_DIR, OUT_VIDEO_DIR, PUBLIC_DIR, ROOT } from "./lib/paths";
import { readJson, syncProjectAssets, type ProjectJson } from "./lib/scene";

const argv = process.argv.slice(2);
const getFlag = (flag: string): string | undefined => {
  const i = argv.indexOf(flag);
  return i >= 0 ? argv[i + 1] : undefined;
};

const DEFAULT_PROJECT = path.join(OUT_POST_DIR, "001-2nd-gen-hi4t");

function findProjects(): string[] {
  const dirs = [OUT_POST_DIR, OUT_VIDEO_DIR];
  const found: string[] = [];
  for (const d of dirs) {
    if (!fs.existsSync(d)) continue;
    for (const name of fs.readdirSync(d)) {
      const full = path.join(d, name);
      if (fs.existsSync(path.join(full, "project.json"))) found.push(full);
    }
  }
  return found;
}

function main(): void {
  const sceneArg = getFlag("--scene");
  const sceneIds = sceneArg ? sceneArg.split(",").map((s) => s.trim()) : undefined;
  const projectRel = getFlag("--project");
  const projects = argv.includes("--all")
    ? findProjects()
    : [projectRel ? path.resolve(ROOT, projectRel) : DEFAULT_PROJECT];

  let copied = 0;
  let removed = 0;
  for (const projectDir of projects) {
    const projectPath = path.join(projectDir, "project.json");
    if (!fs.existsSync(projectPath)) {
      throw new Error(`找不到 project.json: ${projectPath}`);
    }
    const project = readJson<ProjectJson>(projectPath);
    const { reports, orphans } = syncProjectAssets(projectDir, PUBLIC_DIR, sceneIds);
    console.log(`📁 ${path.relative(ROOT, projectDir)} (slug: ${project.slug})`);
    for (const r of reports) {
      const parts = [
        r.copied.length ? `新增/更新 ${r.copied.join(", ")}` : "",
        r.removed.length ? `清掉旧素材 ${r.removed.join(", ")}` : "",
        r.skipped ? `已是最新 ${r.skipped} 个` : "",
      ].filter(Boolean);
      console.log(`   ${r.sceneId}: ${parts.join(" | ") || "无 asset/ 目录"}`);
      copied += r.copied.length;
      removed += r.removed.length;
    }
    if (orphans.length) {
      console.log(
        `   ⚠️ project.json 里没有这些 scene 的缓存：${orphans.join(", ")}（多半是编号顺延/删页留下的，确认后可删 common/assets/scenes/${project.slug}/<它>）`,
      );
    }
  }
  console.log(`\n🏁 共落地 ${copied} 个、清理 ${removed} 个 → ${path.relative(ROOT, PUBLIC_DIR)}/`);
  console.log("   Studio 已在跑的话，改完素材重开一次预览即可（publicDir 没变，不用重启 Studio）。");
}

main();
