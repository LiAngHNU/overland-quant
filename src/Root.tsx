/**
 * Remotion 组合注册表 —— 整个项目「能被 Studio 打开、能被脚本渲染」的东西全在这里挂号。
 *
 * ┌─ 我要改图文排版 → 不在这里，改 out/post/theme.json（画布/安全区/配色）
 * │                  和 out/post/<期>/scene-XX/script/scene.json（这一页写什么）
 * ├─ 我要改某个动效 → common/motion_effect/<分类>/<名字>/<名字>.tsx
 * └─ 我要加一期新节目 → out/post/<新期>/…，然后在下方 hi4tScenes 注册（见 common/post_engine/templates/index.ts）
 *
 * width/height/fps 必须和该组合真实输出尺寸一致，否则 Studio 预览比例和渲染分辨率都会错。
 * durationInFrames=1 的是「静态出图」组合（图文一页 = 一帧）。
 */

import React from "react";
import { Composition } from "remotion";
import {
  LineChartPreview,
  PieChartPreview,
  ItemSelectorPreview,
  ChapterTitlePreview,
  DimensionLinePreview,
  AngleArcPreview,
} from "./compositions/EffectPreviews";
import { PostPage } from "./compositions/PostPage";
import { TemplatePage } from "./compositions/TemplatePage";
import { hi4tScenes, templateCompositionId } from "../common/post_engine/templates";
import { templateCanvas } from "../common/post_engine/theme";
import { POST_H, POST_W } from "../common/post_engine/postTheme";
import { VIDEO_FPS, VIDEO_HEIGHT, VIDEO_WIDTH } from "../common/lib/theme";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      {/* ═══ 1. 动效逐个预览（common/motion_effect）═══
          每个 id 在 Studio 左侧可直接点开调参；参数默认值来自该动效自己的 demo.ts。
          时长 = demo.ts 里编排的帧数，改 demo 记得同步这里的 durationInFrames。 */}
      <Composition id="LineChart" component={LineChartPreview} width={VIDEO_WIDTH} height={VIDEO_HEIGHT} fps={VIDEO_FPS} durationInFrames={90} />
      <Composition id="PieChart" component={PieChartPreview} width={VIDEO_WIDTH} height={VIDEO_HEIGHT} fps={VIDEO_FPS} durationInFrames={90} />
      <Composition id="ItemSelector" component={ItemSelectorPreview} width={VIDEO_WIDTH} height={VIDEO_HEIGHT} fps={VIDEO_FPS} durationInFrames={790} />
      <Composition id="ChapterTitle" component={ChapterTitlePreview} width={VIDEO_WIDTH} height={VIDEO_HEIGHT} fps={VIDEO_FPS} durationInFrames={150} />
      <Composition id="DimensionLine" component={DimensionLinePreview} width={VIDEO_WIDTH} height={VIDEO_HEIGHT} fps={VIDEO_FPS} durationInFrames={90} />
      <Composition id="AngleArc" component={AngleArcPreview} width={VIDEO_WIDTH} height={VIDEO_HEIGHT} fps={VIDEO_FPS} durationInFrames={90} />

      {/* ═══ 2. 图文 · 老版式（1080×1920）═══
          服务 scene.json 里 type 为 cover/cover-topgear/magazine/comparison/data/ending 的页。
          版式实现在 common/post_engine/layouts.tsx，配色在 out/post/theme.json 的 magazine 段。 */}
      <Composition
        id="PostPage"
        component={PostPage}
        width={POST_W}
        height={POST_H}
        fps={30}
        durationInFrames={1}
        defaultProps={{
          pageNo: 1,
          total: 8,
          page: {
            type: "cover-topgear" as const,
            header: "TECH FORECAST / VOL.02",
            big: "背刺",
            qmark: "？",
            mid: "二代 Hi4-T",
            subtitle: "硬连接四驱的混动答案",
            bg: "scenes/hi4-t-2nd-gen/scene-01/asset-01.jpg",
          },
        }}
      />

      {/* ═══ 3. 图文 · 通用模板（1620×3366，6×3 瑞士网格）═══
          TemplatePage = 不带数据的空壳，Props 面板里可临时试排版；
          post-<期>-scene-XX = 每期每一页的真源预览，数据来自 out/post/<期>/scene-XX/script/scene.json。
          新增一页会在 Studio 自动多出一个组合，无需改这个文件（注册在 templates/index.ts 的 hi4tScenes）。 */}
      <Composition
        id="TemplatePage"
        component={TemplatePage}
        width={templateCanvas.width}
        height={templateCanvas.height}
        fps={30}
        durationInFrames={1}
        defaultProps={{ page: hi4tScenes[0].doc, pageNo: 1, total: hi4tScenes[0].total }}
      />
      {hi4tScenes.map((s) => (
        <Composition
          key={s.id}
          id={templateCompositionId(s.id)}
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
