/**
 * 全项目路径常量 —— 目录改名（public→common/assets 之类）只改这一个文件。
 *
 * 为什么要单独拿出来：
 * - Remotion 的 staticFile() 只认 publicDir，而 publicDir 由 remotion.config.ts（Studio/CLI）
 *   和 bundle({ publicDir })（脚本自己）两处指定，两边必须一致，否则 Studio 能看到、脚本报 404。
 * - 脚本从 common/scripts/lib 出发，到仓库根是 ../../../，写死在各脚本里很容易改漏。
 */

import path from "path";

/** common/scripts/lib → 上三级 = 仓库根 */
export const ROOT = path.resolve(__dirname, "../../..");

/** Remotion 入口（注册所有 Composition 的文件） */
export const SRC_ENTRY = path.join(ROOT, "src/index.ts");

/**
 * Remotion 静态目录：里面的一切都会被打包，并由 Studio 起 HTTP 挂载。
 * ⚠️ 不要往里放凭据/隐私文件 —— cookies 在 common/cookies/，正因为它在 publicDir 之外。
 */
export const PUBLIC_DIR = path.join(ROOT, "common/assets");

/** 每期节目树：数据、素材、成片都在这里 */
export const OUT_DIR = path.join(ROOT, "out");
export const OUT_POST_DIR = path.join(OUT_DIR, "post");
export const OUT_VIDEO_DIR = path.join(OUT_DIR, "video");

/** scene 素材在 PUBLIC_DIR 里的落地前缀：materializeAssets 与 withSceneAssets 必须用同一个 */
export const SCENE_ASSET_CACHE = "scenes";
