# common/post_engine/ —— 图文模板引擎

「scene.json 进，PNG 出」的那套代码。属于**能力**，不随期号变；某一页写什么属于**内容**，在 `out/post/`。

```
post_engine/
  types.ts            # 数据契约（TS 类型）：TemplateDoc / 各种 Element / Segment
  theme.ts            # 读 out/post/theme.json，做默认值深合并（mergeCanvas/mergeColors）
  templateTheme.ts    # 纯计算：画布 → 安全区 → 网格 → 矩形；语义色 → hex；文字样式；金属渐变
  postTheme.ts        # 上一代 1080×1920 固定版式的 token（摊平 theme.json 的 magazine 段）
  layouts.tsx         # 版式实现：PostRenderer 按 type 路由；TemplateLayout 是模板引擎主体
  templates/
    index.ts          # 注册表：import out 下的 scene.json → hi4tScenes（Studio 组合由此生成）
    loadScene.ts      # 把 JSON 里的 "asset/…" 改写成 public 路径（与脚本的 materializeAssets 对齐）
```

## 数据流

```
out/post/<期>/scene-XX/script/scene.json
   │ templates/index.ts（webpack 顺 import 取 JSON，改文件即热更）
   │ templates/loadScene.ts（"asset/x.png" → "scenes/<slug>/<sceneId>/x.png"）
   ▼
TemplateDoc ──► layouts.tsx TemplateLayout
                   │  theme.ts：canvas/colors/chrome/feature/annotation 默认值（scene.json 可覆盖）
                   │  templateTheme.ts：span → 绝对像素矩形
                   ▼
                 React 树（AbsoluteFill + 绝对定位 div）──► Remotion renderStill ──► PNG
```

## 分层（layers）

`TemplateLayout` 会按类型重画顺序，与数组顺序无关：

| 层 | 内容 | 实现位置（layouts.tsx） |
|---|---|---|
| L0 | `image`（含 fullBleed 底图 + scrim 压暗） | `renderImage` |
| L1 | `chart` 占位 | `renderChart` |
| L2 | `title` / `subtitle` / `body`（分段着色、金属渐变、下划线） | `renderText` + `buildSegments` |
| L2.5 | `annotation` 底部英文标注条 | `renderAnnotation` |
| L2.8 | `feature` 多列说明卡 | `renderFeature` |
| L3 | `header` / `footer` / `pagenum`（画在安全区外的空白带） | `renderChrome` |
| 调试 | `showGrid` 安全区/网格参考线 | `GridOverlay` |

## 想加一种新元素（例：时间轴）

1. `types.ts`：定义 `TimelineElement { kind: "timeline"; span; … }`，加进 `TemplateElement` 联合。
2. `layouts.tsx`：在 `rects` 预排里给 `el.kind === "timeline"` 加 `gridRect(el.span, m)` 分支；
   写 `renderTimeline()`；在 return 的图层序列里插一行 `page.elements.map(...)`。
3. `out/post/theme.json`：加一段 `timeline` 默认字号/间距，并在 `theme.ts` 的 `PostTheme` 接口里补类型。
4. 在某一页 scene.json 里试用，`npx ts-node common/scripts/render-template.ts --scene scene-XX --grid` 核对。

字段能填什么、改了会怎样：见 [../../out/post/CONTRACT.md](../../out/post/CONTRACT.md)。
