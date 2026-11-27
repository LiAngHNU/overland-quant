/**
 * 载入 out/ 下的 scene.json 模板文档（单一真源）。
 *
 * Studio / render-template 直接 import out/ 里的 JSON：webpack 顺着 import 图去取文件，
 * 不受 tsconfig `exclude: ["out"]` 影响，且改 JSON 会触发热更。
 *
 * 唯一差别：scene.json 里素材写成 "asset/xxx.png"（相对 scene 目录），
 * 而 <Img src={staticFile(...)}> 只认 Remotion 静态目录（现在是 common/assets）。
 * 这里做和 common/scripts/lib/scene.ts `materializeAssets` 相同的路径改写，
 * 落到 common/assets/scenes/<slug>/<sceneId>/。
 */

import type { TemplateDoc } from "../types";

/** 相对静态目录（common/assets）的 scene 素材前缀；必须等于 paths.ts 的 SCENE_ASSET_CACHE */
export const SCENE_CACHE_PREFIX = "scenes";

export const sceneAssetPrefix = (slug: string, sceneId: string): string =>
  `${SCENE_CACHE_PREFIX}/${slug}/${sceneId}`;

/** "asset/foo.png" → "scenes/<slug>/<sceneId>/foo.png" */
export function withSceneAssets<T>(node: T, slug: string, sceneId: string): T {
  const prefix = sceneAssetPrefix(slug, sceneId);
  const walk = (n: unknown): unknown => {
    if (typeof n === "string")
      return n.startsWith("asset/") ? `${prefix}/${n.slice("asset/".length)}` : n;
    if (Array.isArray(n)) return n.map(walk);
    if (n && typeof n === "object") {
      const out: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(n)) out[k] = walk(v);
      return out;
    }
    return n;
  };
  return walk(node) as T;
}

/** 读一个 scene.json 模板（JSON 字面量推断不出判别联合，需断言）。 */
export function loadSceneTemplate(raw: unknown, slug: string, sceneId: string): TemplateDoc {
  return withSceneAssets(raw as TemplateDoc, slug, sceneId);
}
