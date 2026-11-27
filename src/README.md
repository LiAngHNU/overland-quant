# src/ —— Remotion 入口与组合注册表

只有三样东西：入口、注册表、预览壳子。**内容数据不在这里**（在 `out/`），**能力实现也不在这里**（在 `common/`）。

```
src/
  index.ts                    # Remotion 入口：registerRoot(RemotionRoot)
  Root.tsx                    # 所有可预览/可渲染组合的挂号处（改排版不用来这儿）
  compositions/
    TemplatePage.tsx          # 图文模板页外壳（1620×3366，一帧出图）+ 中文字体 delayRender 门
    PostPage.tsx              # 老版式图文页外壳（1080×1920）
    EffectPreviews.tsx        # 6 个动效的预览壳，把 common/motion_effect 的 demo 参数接进来
```

## Root.tsx 里三区块

1. **动效预览**：`LineChart` `PieChart` `ItemSelector` `ChapterTitle` `DimensionLine` `AngleArc`
   —— 尺寸取自 `out/video/theme.json`，`durationInFrames` 要和对应 `demo.ts` 编排的帧数一致。
2. **图文老版式**：`PostPage`（`type` 为 `cover-topgear/magazine/comparison/data/ending` 的页）。
3. **图文模板**：`TemplatePage`（空壳，Props 面板里可临时试排版）+ 每页一个 `post-<期号>-<slug>-scene-XX`。
   这些组合由 `common/post_engine/templates/index.ts` 的 `hi4tScenes` 数组自动生成（id 前缀在同文件的
   `templateCompositionId` 里拼）—— **新增一页不需要改 Root.tsx**，只在那份注册表里加一行。

## 什么时候才需要动这个目录

- 新写一个整期视频 composition（先在 `common/motion_effect` 攒好动效，再在这里拼 `<Series>`）。
- 改某个预览壳的默认参数或字体等待逻辑。
