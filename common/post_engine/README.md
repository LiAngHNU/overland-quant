# common/post_engine/ —— 图文模板引擎

「scene.json 进，PNG 出」的那套代码。属于**能力**，不随期号变；某一页写什么属于**内容**，在 `out/post/`。

```
post_engine/
  types.ts            # 数据契约（TS 类型）：TemplateDoc + 七种元素 + TextStyleProps 全量字段
  theme.ts            # 摊平 out/post/theme.json，暴露 canvas/colors/presets/cards/leader/chrome/debug
  style.ts            # 样式解析（纯函数，无 JSX）：颜色/渐变/mask 渐隐/底块/装饰线/图片 fit/形状
  templateTheme.ts    # 纯计算：画布 → 安全区 → 网格 → span 矩形 / 网格点；9:15 居中可视框
  fonts.ts            # 中文字体启动门：注入思源黑体 @font-face + await 各字重（页面 delayRender 等它）
  nodes.tsx           # 每种元素的渲染件（RichText/Text/Image/Shape/Chart/Leader/Chrome）+ 调试参考线
  layouts.tsx         # TemplateLayout：算矩形 → 分层排序 → 交给 nodes 渲染（唯一版式引擎）
  cards/              # 卡片配方：一张卡 = shape+text 基础元素的组合，跟着 span 自适应
    types.ts          #   CardArgs / CardPreset
    featureColumn.tsx #   feature-column 配方（顶条→序号+标签→标题→细线→正文→结论词）
    index.tsx         #   注册表 + CardGroup（按 cols 等分 span 矩形，逐卡拉配方）
  templates/
    index.ts          # 注册表：import out 下的 scene.json → hi4tScenes（Studio 组合由此生成）
    loadScene.ts      # 把 JSON 里的 "asset/…" 改写成 public 路径（与脚本的 materializeAssets 对齐）
```

## 数据流

```
out/post/<期>/scene-XX/asset/*.{png,jpg}
   │ common/scripts/sync-assets.ts（镜像到缓存，删掉源里已不存在的旧文件）
   ▼
common/assets/scenes/<slug>/<sceneId>/          ← Remotion publicDir
   │
out/post/<期>/scene-XX/script/scene.json
   │ templates/index.ts（webpack 顺 import 取 JSON，改文件即热更）
   │ templates/loadScene.ts（"asset/x.png" → "scenes/<slug>/<sceneId>/x.png"）
   ▼
TemplateDoc ──► layouts.tsx TemplateLayout
                   │  theme.ts：canvas/colors/presets/cards/leader/chrome 默认值（scene.json 可逐字段覆盖）
                   │  templateTheme.ts：span → 绝对像素矩形
                   │  style.ts：presets[style] → 元素级字段 → run 级字段 三层合并 → CSS
                   ▼
                 React 树（AbsoluteFill + 绝对定位 div/svg）──► Remotion renderStill ──► PNG
```

## 样式三层合并

```
theme.json → presets[style]（可 extends）   →   元素级同名字段   →   data[] 里每个 run 的同名字段
```

入口是 `style.ts` 的 `resolvePreset` + `mergeStyle` + `pickStyle`；`nodes.tsx` 的 `mergeRun` 把这条链走完。
所以 run 里只写差异（`{"text":"P2","color":{"role":"secondary"}}`）不会抹掉预设的字号字重。

## 分层（layers）

`TemplateLayout` 按类型重画顺序，与数组顺序无关：

| 层 | 内容 | 实现位置 |
|---|---|---|
| L0 | `image`（fullBleed 底图、scrim 压暗、四边羽化） | `nodes.tsx ImageNode` + `style.ts resolveImage` |
| L1 | `shape`（rect/circle/ellipse/triangle/line/ring） | `nodes.tsx ShapeNode` |
| L2 | `chart` 占位 | `nodes.tsx ChartNode` |
| L3 | `card` 卡片组 | `cards/index.tsx CardGroup` → 各配方 |
| L4 | `text` 富文本（预设 + 逐 run 覆盖、金属渐变、下划线、底块） | `nodes.tsx TextNode/RichText` |
| L5 | `leader` 引线（整幅 SVG） | `nodes.tsx LeaderNode` |
| L6 | `chrome` 页眉/页码/页脚（贴 9:15 框四角） | `nodes.tsx ChromeNode` |
| 调试 | `showGrid` 安全区+网格 / `showMargin` 可视框 | `nodes.tsx DebugGrid/DebugMargin` |

同层想压到上面给元素写 `z`。

## 想加一种新元素（例：时间轴）

1. `types.ts`：定义 `TimelineElement { type: "timeline"; span?; data: … }`，加进 `TemplateElement` 联合。
2. `nodes.tsx`：写 `TimelineNode`（矩形由外面传进来，样式调 `style.ts` 的解析函数）。
3. `layouts.tsx`：在 `LAYER` 里给它一个层号，在 `render()` 的 switch 里加一个 case。
4. `out/post/theme.json`：加一段 `timeline` 默认值，并在 `theme.ts` 的 `PostTheme` 接口里补类型。
5. 某一页 scene.json 里试用，`npx ts-node common/scripts/render-template.ts --scene scene-XX --grid` 核对。

只想加一种**卡片样式**（不改引擎）：在 `cards/` 加一个配方文件、注册进 `cards/index.tsx` 的表，
再到 `theme.json → cards.<名字>` 写它的皮。

字段能填什么、改了会怎样：见 [../../out/post/CONTRACT.md](../../out/post/CONTRACT.md)。
