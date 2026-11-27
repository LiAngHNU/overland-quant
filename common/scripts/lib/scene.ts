/**
 * scene 渲染管线公共工具。
 *
 * 约定（见 out/README.md）：
 * - 项目树在 out/{video,post}/<期号>-<slug>/
 * - 每个 scene 目录含 asset/、script/scene.json、成片
 * - 成片版本化临时片： <sceneId>-v<major>.<minor>.<ext>
 * - 定稿（无版本号）：  <sceneId>.<ext>
 */

import fs from "fs";
import path from "path";
import { SCENE_ASSET_CACHE } from "./paths";

export interface ProjectJson {
  slug: string;
  title: string;
  type: "video" | "post";
  format?: string;
  scenes: { id: string; label?: string }[];
}

export function readJson<T>(file: string): T {
  return JSON.parse(fs.readFileSync(file, "utf-8")) as T;
}

/** 解析通用参数：--project <path> --scene <N> --all --promote */
export function parseArgs(root: string) {
  const argv = process.argv.slice(2);
  const get = (flag: string): string | undefined => {
    const i = argv.indexOf(flag);
    return i >= 0 ? argv[i + 1] : undefined;
  };
  const projectRel = get("--project");
  const sceneArg = get("--scene");
  return {
    project: projectRel
      ? path.resolve(root, projectRel)
      : undefined,
    scene: sceneArg ? Number(sceneArg) : undefined,
    promote: argv.includes("--promote"),
    all: argv.includes("--all") || !sceneArg,
  };
}

/** 在 scene 目录里找已存在的最高版本号，返回下一个 v{major}.{minor}。 */
export function nextVersion(sceneDir: string, sceneId: string, ext: string): string {
  if (!fs.existsSync(sceneDir)) return "v0.0";
  const re = new RegExp(`^${sceneId}-v(\\d+)\\.(\\d+)\\.${ext}$`);
  let maxMaj = 0;
  let maxMin = -1;
  for (const f of fs.readdirSync(sceneDir)) {
    const m = f.match(re);
    if (m) {
      const maj = Number(m[1]);
      const min = Number(m[2]);
      if (maj > maxMaj || (maj === maxMaj && min > maxMin)) {
        maxMaj = maj;
        maxMin = min;
      }
    }
  }
  if (maxMin < 0) return "v0.0";
  return `v${maxMaj}.${maxMin + 1}`;
}

/** 找 scene 目录里最高版本的成片文件（用于 --promote）。 */
export function latestVersionFile(
  sceneDir: string,
  sceneId: string,
  ext: string,
): string | undefined {
  if (!fs.existsSync(sceneDir)) return undefined;
  const re = new RegExp(`^${sceneId}-v(\\d+)\\.(\\d+)\\.${ext}$`);
  let best: { file: string; maj: number; min: number } | undefined;
  for (const f of fs.readdirSync(sceneDir)) {
    const m = f.match(re);
    if (m) {
      const maj = Number(m[1]);
      const min = Number(m[2]);
      if (!best || maj > best.maj || (maj === best.maj && min > best.min)) {
        best = { file: f, maj, min };
      }
    }
  }
  return best ? path.join(sceneDir, best.file) : undefined;
}

/** 把 scene-XX-vN.M.ext 复制为无版本号定稿 scene-XX.ext。 */
export function promote(sceneDir: string, sceneId: string, ext: string): string | undefined {
  const src = latestVersionFile(sceneDir, sceneId, ext);
  if (!src) return undefined;
  const dest = path.join(sceneDir, `${sceneId}.${ext}`);
  fs.copyFileSync(src, dest);
  return dest;
}

/**
 * 物化 scene 本地素材到静态目录，供 Remotion staticFile() 读取。
 * 深走对象，凡是值以 "asset/" 开头的字符串，都从 scene/asset/ 复制到
 * <PUBLIC_DIR>/scenes/<slug>/<sceneId>/ 并把值改写为相对 PUBLIC_DIR 的路径。
 *
 * ⚠️ 这里的 "scenes/<slug>/<sceneId>" 前缀必须和 common/post_engine/templates/loadScene.ts
 *    里的 sceneAssetPrefix() 保持一致，否则 Studio 预览能看图、命令行出图就 404。
 */
export function materializeAssets<T>(
  obj: T,
  sceneDir: string,
  slug: string,
  sceneId: string,
  publicDir: string,
): T {
  const cacheRel = path.posix.join(SCENE_ASSET_CACHE, slug, sceneId);
  const cacheAbs = path.join(publicDir, ...cacheRel.split("/"));

  const walk = (node: unknown): unknown => {
    if (typeof node === "string") {
      if (node.startsWith("asset/")) {
        const file = node.slice("asset/".length);
        const from = path.join(sceneDir, "asset", file);
        if (!fs.existsSync(from)) {
          throw new Error(`素材缺失：${from}（scene.json 引用了 ${node}）`);
        }
        fs.mkdirSync(cacheAbs, { recursive: true });
        fs.copyFileSync(from, path.join(cacheAbs, file));
        return path.posix.join(cacheRel, file);
      }
      return node;
    }
    if (Array.isArray(node)) return node.map(walk);
    if (node && typeof node === "object") {
      const out: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(node)) out[k] = walk(v);
      return out;
    }
    return node;
  };

  return walk(obj) as T;
}
