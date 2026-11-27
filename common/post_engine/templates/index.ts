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

/** out/post/ 下的项目文件夹名，拼进 Studio 组合 id，一眼看得出是哪一期 */
const PROJECT = "001-2nd-gen-hi4t";
/** project.json 的 slug：决定素材缓存目录 common/assets/scenes/<slug>/<sceneId>/ */
const SLUG = "hi4-t-2nd-gen";
const TOTAL = 8;

/** 每期图文的 Studio 可预览 scene（顺序即页码） */
export interface TemplateScene {
  id: string;
  label: string;
  pageNo: number;
  total: number;
  doc: TemplateDoc;
}

export const hi4tCoverTemplate: TemplateDoc = loadSceneTemplate(scene01, SLUG, "scene-01");
export const hi4tP3MotorTemplate: TemplateDoc = loadSceneTemplate(scene02, SLUG, "scene-02");

export const hi4tScenes: TemplateScene[] = [
  { id: "scene-01", label: "封面", pageNo: 1, total: TOTAL, doc: hi4tCoverTemplate },
  { id: "scene-02", label: "P3 电机三优点", pageNo: 2, total: TOTAL, doc: hi4tP3MotorTemplate },
];

/**
 * Studio 组合 id 约定：`<post|video>-<项目文件夹名>-<sceneId>`，
 * 例如 post-001-2nd-gen-hi4t-scene-01。
 * Remotion 的 id 只允许 字母/数字/汉字/连字符，所以不能写成 "post/001…/scene-01"。
 */
export const templateCompositionId = (sceneId: string): string =>
  `post-${PROJECT}-${sceneId}`;
