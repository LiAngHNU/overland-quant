/**
 * Remotion CLI / Studio 全局配置。
 *
 * 关键一条：publicDir 已从默认的 ./public 改到 common/assets。
 *   → 代码里 staticFile("fonts/x.ttf") 实际读的是 common/assets/fonts/x.ttf。
 *   → 脚本（common/scripts/*.ts）里 bundle() 也必须显式传同一个目录，
 *     因为 Config.setPublicDir 只影响 CLI/Studio，不影响 @remotion/bundler 的默认值。
 *     两边的值都取自 common/scripts/lib/paths.ts 的 PUBLIC_DIR，改一处即可对齐。
 *
 * ⚠️ 这里不要用 __dirname：Remotion 把本文件用 esbuild 打包后在 CLI 自己的目录里 eval，
 *    __dirname 会指向 node_modules/@remotion/cli/dist。Remotion 保证执行前已切到项目根，
 *    所以基准路径用 process.cwd()。
 */

import path from "path";
import { Config } from "@remotion/cli/config";

Config.setVideoImageFormat("jpeg");
Config.setOverwriteOutput(true);
Config.setPublicDir(path.join(process.cwd(), "common/assets"));
