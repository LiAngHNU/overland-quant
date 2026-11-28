/**
 * 图文模板真源注册表。
 *
 * 真源在 out/post/<期号>/scene-XX/script/scene.json —— 编辑这些 JSON 即可热更 Studio 预览，
 * render-post.ts 读的是同一份文件（它自己会做 asset/ 落地，这里只做路径改写）。
 * src 侧不再保存任何手写版式数据。
 */

import type { TemplateDoc } from "../types";
import { loadSceneTemplate } from "./loadScene";
import scene01 from "../../../out/post/001-2nd-gen-hi4t/scene-01/script/scene.json";
import scene02 from "../../../out/post/001-2nd-gen-hi4t/scene-02/script/scene.json";
import scene03 from "../../../out/post/001-2nd-gen-hi4t/scene-03/script/scene.json";
import scene04 from "../../../out/post/001-2nd-gen-hi4t/scene-04/script/scene.json";

/** out/post/ 下的项目文件夹名，拼进 Studio 组合 id，一眼看得出是哪一期 */
const PROJECT = "001-2nd-gen-hi4t";
/** project.json 的 slug：决定素材缓存目录 common/assets/scenes/<slug>/<sceneId>/ */
const SLUG = "hi4-t-2nd-gen";
/** project.json 相对仓库根的路径：脚本据此定位 scene-XX/asset/ 去同步素材缓存 */
export const episodeProjectDir = `out/post/${PROJECT}`;
export const episodeSlug = SLUG;
/** 本期总页数 = project.json 的 scenes 条数；做一页加一页，两个地方要一起改 */
const TOTAL = 4;

/** 每期图文的 Studio 可预览 scene（顺序即页码） */
export interface TemplateScene {
  id: string;
  label: string;
  pageNo: number;
  total: number;
  doc: TemplateDoc;
}

export const hi4tCoverTemplate: TemplateDoc = loadSceneTemplate(scene01, SLUG, "scene-01");
export const hi4tP2DrawbacksTemplate: TemplateDoc = loadSceneTemplate(scene02, SLUG, "scene-02");
export const hi4tP3MotorTemplate: TemplateDoc = loadSceneTemplate(scene03, SLUG, "scene-03");
export const hi4tDualMotorTemplate: TemplateDoc = loadSceneTemplate(scene04, SLUG, "scene-04");

export const hi4tScenes: TemplateScene[] = [
  { id: "scene-01", label: "封面", pageNo: 1, total: TOTAL, doc: hi4tCoverTemplate },
  { id: "scene-02", label: "单 P2 四缺点", pageNo: 2, total: TOTAL, doc: hi4tP2DrawbacksTemplate },
  { id: "scene-03", label: "P3 电机三优点", pageNo: 3, total: TOTAL, doc: hi4tP3MotorTemplate },
  { id: "scene-04", label: "双电机·灵魂与代价", pageNo: 4, total: TOTAL, doc: hi4tDualMotorTemplate },
];

/**
 * Studio 组合 id 约定：`<post|video>-<项目文件夹名>-<sceneId>`，
 * 例如 post-001-2nd-gen-hi4t-scene-01。
 * Remotion 的 id 只允许 字母/数字/汉字/连字符，所以不能写成 "post/001…/scene-01"。
 */
export const templateCompositionId = (sceneId: string): string =>
  `post-${PROJECT}-${sceneId}`;
