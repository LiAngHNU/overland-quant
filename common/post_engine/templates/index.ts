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
import susp01 from "../../../out/post/002-susp-lift/scene-01/script/scene.json";
import susp02 from "../../../out/post/002-susp-lift/scene-02/script/scene.json";
import susp03 from "../../../out/post/002-susp-lift/scene-03/script/scene.json";
import susp04 from "../../../out/post/002-susp-lift/scene-04/script/scene.json";
import susp05 from "../../../out/post/002-susp-lift/scene-05/script/scene.json";

/** 一期的项目文件夹名 + project.json slug */
const S001 = { project: "001-2nd-gen-hi4t", slug: "hi4-t-2nd-gen" };
const S002 = { project: "002-susp-lift", slug: "susp-lift" };

/** 每期图文的 Studio 可预览 scene（顺序即页码） */
export interface TemplateScene {
  id: string;
  label: string;
  pageNo: number;
  total: number;
  doc: TemplateDoc;
  /** out/post 下的项目文件夹名：拼 Studio 组合 id */
  project: string;
  /** 项目目录（相对仓库根）：render-template 据此同步素材 */
  projectDir: string;
}

const build = (
  ep: { project: string; slug: string },
  defs: { id: string; label: string; doc: TemplateDoc }[],
): TemplateScene[] =>
  defs.map((d, i) => ({
    ...d,
    pageNo: i + 1,
    total: defs.length,
    project: ep.project,
    projectDir: `out/post/${ep.project}`,
  }));

export const hi4tScenes: TemplateScene[] = build(S001, [
  { id: "scene-01", label: "封面", doc: loadSceneTemplate(scene01, S001.slug, "scene-01") },
  { id: "scene-02", label: "单 P2 四缺点", doc: loadSceneTemplate(scene02, S001.slug, "scene-02") },
  { id: "scene-03", label: "P3 电机三优点", doc: loadSceneTemplate(scene03, S001.slug, "scene-03") },
  { id: "scene-04", label: "双电机·灵魂与代价", doc: loadSceneTemplate(scene04, S001.slug, "scene-04") },
]);

export const suspScenes: TemplateScene[] = build(S002, [
  { id: "scene-01", label: "封面", doc: loadSceneTemplate(susp01, S002.slug, "scene-01") },
  { id: "scene-02", label: "主销内倾角 KPI", doc: loadSceneTemplate(susp02, S002.slug, "scene-02") },
  { id: "scene-03", label: "主销后倾角 Caster", doc: loadSceneTemplate(susp03, S002.slug, "scene-03") },
  { id: "scene-04", label: "束角 Toe", doc: loadSceneTemplate(susp04, S002.slug, "scene-04") },
  { id: "scene-05", label: "总结", doc: loadSceneTemplate(susp05, S002.slug, "scene-05") },
]);

/** Studio / render-template 共用的全量 scene 列表 */
export const allScenes: TemplateScene[] = [...hi4tScenes, ...suspScenes];

/**
 * Studio 组合 id 约定：`post-<项目文件夹名>-<sceneId>`，
 * 例如 post-001-2nd-gen-hi4t-scene-01。
 * Remotion 的 id 只允许 字母/数字/汉字/连字符，所以不能写成 "post/001…/scene-01"。
 */
export const templateCompositionId = (project: string, sceneId: string): string =>
  `post-${project}-${sceneId}`;
