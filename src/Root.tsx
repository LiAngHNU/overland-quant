/**
 * Remotion 组合注册表 —— 整个项目「能被 Studio 打开、能被脚本渲染」的东西全在这里挂号。
 *
 * ┌─ 我要改图文排版 → 不在这里，改 out/post/theme.json（画布/安全区/配色）
 * │                  和 out/post/<期>/scene-XX/script/scene.json（这一页写什么）
 * └─ 我要加一期新图文 → out/post/<新期>/…，然后在下方 allScenes 注册（见 common/post_engine/templates/index.ts）
 *
 * width/height/fps 必须和该组合真实输出尺寸一致，否则 Studio 预览比例和渲染分辨率都会错。
 * 图文一页 = 一帧，所以 durationInFrames 一律是 1。
 */

import React from "react";
import { Composition } from "remotion";
import { TemplatePage } from "./compositions/TemplatePage";
import { allScenes, templateCompositionId } from "../common/post_engine/templates";
import { templateCanvas } from "../common/post_engine/theme";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      {/* ═══ 图文 · 通用模板（1620×3366，6×3 瑞士网格）═══
          TemplatePage = 不带数据的空壳，Props 面板里可临时试排版；
          post-<期>-scene-XX = 每期每一页的真源预览，数据来自 out/post/<期>/scene-XX/script/scene.json。
          新增一页会在 Studio 自动多出一个组合，无需改这个文件（注册在 templates/index.ts 的 allScenes）。
          上一代 1080×1920 固定版式（PostPage）已随契约重构删除。 */}
      <Composition
        id="TemplatePage"
        component={TemplatePage}
        width={templateCanvas.width}
        height={templateCanvas.height}
        fps={30}
        durationInFrames={1}
        defaultProps={{ page: allScenes[0].doc, pageNo: 1, total: allScenes[0].total }}
      />
      {allScenes.map((s) => (
        <Composition
          key={`${s.project}-${s.id}`}
          id={templateCompositionId(s.project, s.id)}
          component={TemplatePage}
          width={templateCanvas.width}
          height={templateCanvas.height}
          fps={30}
          durationInFrames={1}
          defaultProps={{ page: s.doc, pageNo: s.pageNo, total: s.total }}
        />
      ))}
    </>
  );
};
