# src/ —— Remotion 入口与组合注册表

只有三样东西：入口、注册表、预览壳子。**内容数据不在这里**（在 `out/`），**能力实现也不在这里**（在 `common/`）。

```
src/
  index.ts                    # Remotion 入口：registerRoot(RemotionRoot)
  Root.tsx                    # 所有可预览/可渲染组合的挂号处（改排版不用来这儿）
  compositions/
    TemplatePage.tsx          # 图文模板页外壳（1620×3366，一帧出图）+ 中文字体 delayRender 门
```

## Root.tsx 里只有一个区块：图文模板

`TemplatePage`（空壳，Props 面板里可临时试排版）+ 每页一个 `post-<期号>-<slug>-scene-XX`。
这些组合由 `common/post_engine/templates/index.ts` 的 `hi4tScenes` 数组自动生成（id 前缀在同文件的
`templateCompositionId` 里拼）—— **新增一页不需要改 Root.tsx**，只在那份注册表里加一行。
上一代 1080×1920 固定版式（`PostPage`）已随契约重构删除。

## 什么时候才需要动这个目录

- 改预览壳的默认参数或字体等待逻辑（`TemplatePage.tsx`）。
- 图文换一种输出尺寸/帧率，需要多注册一类组合时。
