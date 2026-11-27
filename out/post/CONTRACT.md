# 图文数据契约 CONTRACT

这里写的是「我能改哪些字段、改了会怎样」。两份文件：

| 文件 | 管什么 | 生效范围 |
|---|---|---|
| `out/post/theme.json` | 画布尺寸、安全区、网格行列、配色、各类元素的默认字号/位置 | 所有图文页 |
| `out/post/<期>/scene-XX/script/scene.json` | 这一页放哪些元素、占哪个网格、写什么字 | 仅这一页 |

scene.json 里写了同名字段就覆盖 theme.json（深合并，可以只覆盖 `canvas.bg` 或 `canvas.safe.bottom`）。
类型定义在 [common/post_engine/types.ts](../../common/post_engine/types.ts)，渲染实现（元素 → 像素）在
[common/post_engine/layouts.tsx](../../common/post_engine/layouts.tsx)。改完直接 `npm run studio` 看效果，
或 `npx ts-node common/scripts/render-template.ts --scene scene-02 --grid` 出一张带网格参考线的核对图。

---

## 1. 坐标系统（先懂这个，后面都好改）

```
┌──────────────── 画布 canvas.width × canvas.height（1620×3366）────────────────┐
│  ↑ top 内缩 = height × safe.top（0.1 → 336.6px）                                │
│  ┌──────────────── 安全区 safeRect ─────────────────┐                          │
│  │  6 行 × 3 列网格，列间距 gutter=24                │  ← 元素只能摆在这里      │
│  │  cellW=437.6  cellH=400.75  行距=424.75           │                          │
│  └──────────────────────────────────────────────────┘                          │
│  ↓ bottom 内缩 = height × safe.bottom（0.15 → 505px）                           │
└────────────────────────────────────────────────────────────────────────────────┘
```

- `span` 用 `{ "from": {"row": 2, "col": 1}, "to": {"row": 3, "col": 3} }`：**1 基、含起含止**。
  上例 = 第 2~3 行 × 第 1~3 列，正好占满宽度。
- **行/列可以写小数**（如 `"row": 4.75`）做微调。`to.row` 和 `from.row` 相同（同一行）时，
  矩形高度 = `cellH`，所以 `"row": 4.05 → 4.05` 是合法且常用的「往下挪一点点」。
- 页眉/页脚/页码不占网格，画在安全区外的空白带（位置见 §3 `chrome`）。

## 2. scene.json 顶层

```json
{
  "type": "template",
  "canvas": { "bg": "#15181D" },
  "colors": { "secondary": { "mid": "#E60012" } },
  "elements": [ … ]
}
```

| 字段 | 必填 | 说明 |
|---|---|---|
| `type` | ✅ | 新页一律写 `"template"`。老值 `cover-topgear/magazine/comparison/data/ending` 仍可用（1080×1920 老版式，见 §6） |
| `canvas` | ❌ | 省略 = 用 theme.json 的 `template.canvas`。只想改底色就只写 `{"bg": "…"}` |
| `colors` | ❌ | 省略 = 用 theme.json 的 `template.colors` |
| `elements` | ✅ | 元素数组。**数组顺序 = 图层顺序**（后写的压在前写的上面），但引擎会按类型分层重排：底图 → 图表 → 文本 → 标注 → 卡片 → 页眉页脚 |
| `showGrid` | ❌ | `true` 叠加安全区/网格参考线，只用于调试；`render-template.ts --grid` 会临时注入，不用写进文件 |

## 3. 元素字典

### `header` / `footer` / `pagenum` —— 页边信息
```json
{ "kind": "header", "content": "OVERLAND QUANT | TECH CHAT", "tracking": 0.4 }
{ "kind": "footer", "content": "越野量化 · 二代 Hi4-T" }
{ "kind": "pagenum" }
```
| 字段 | 说明 |
|---|---|
| `tracking` | 字间距（em），默认 `chrome.headerTracking`。英文页眉一般 0.3~0.5 |
| （pagenum 无字段） | 自动渲染 `页码 / 总页数`；`pageNo<=1` 时不画（封面不标页码） |

字号、颜色层级、纵向位置全在 `theme.json → chrome`：`bandFactor` 越大页眉越靠下，
`bandNudgeTop/NudgeBottom` 再往外挪像素；`headerLevel/footerLevel` 取 `deep|mid|light`。

### `title` / `subtitle` / `body` —— 文本块
```json
{
  "kind": "title",
  "span": { "from": { "row": 1, "col": 1 }, "to": { "row": 1, "col": 3 } },
  "height": 165,
  "color": "primary", "level": "deep",
  "emphasis": { "bold": true, "italic": true },
  "opacity": 1,
  "segments": [
    { "t": "多一个 ", "role": "primary", "level": "light", "metal": true },
    { "t": "P3", "role": "secondary", "level": "mid" }
  ]
}
```
| 字段 | 说明 |
|---|---|
| `height` | **字号**（px），不是块高。名字历史遗留，别被误导 |
| `span` | `title` 必填；`subtitle/body` 可省——省了就接在上一个有 span 的文本块下方，高度按 `theme.text.flowBodyRows`（正文）/ `flowHeadingRows`（标题类）× 字号估算 |
| `color` / `level` | 整块默认语义色 + 色阶（`deep` 最暗 / `mid` / `light` 最亮）。深底图上正文用 `primary.light` |
| `emphasis.bold` | 默认：title/subtitle 加粗，body 不加粗 |
| `emphasis.italic` | 默认：title/subtitle 倾斜（`skewX(-8deg)` 合成斜体，不是伪斜字体），body 不倾斜 |
| `opacity` | 整块不透明度，做层次：主标题 1、次级 0.85 |
| `segments` | 逐段着色。段内 `\n` 触发换行。不写 `segments` 就用 `content` 纯文本 |
| `segments[].metal` | 该段用金属光泽渐变（颜色取自 `theme.template.metalGradient.stops`） |
| `segments[].bg` | 该段加纯色底块，如 `"#FFFFFF"` 做高亮 |
| `underline` / `underlineColor` / `underlineOffset` | 整句下划线；`underlineOffset` 是相对基线的 em 偏移，调大能落到色块下方 |

### `image` —— 图片
```json
{ "kind": "image", "src": "asset/asset-01.png", "span": { "from": { "row": 2, "col": 1 }, "to": { "row": 3, "col": 3 } }, "fit": "cover" }
```
| 字段 | 说明 |
|---|---|
| `src` | **只能两种写法**：① `asset/…`（相对本 scene 的 `asset/`，脚本会落地到 `common/assets/scenes/<slug>/<sceneId>/` 并自动改写）；② 已经相对 `common/assets` 的公共路径，如 `diagrams/x.png`。⚠️ 写仓库路径（`out/post/…/asset/x.png`）不会被改写，Studio 与渲染都会 404 |
| `fit` | `cover`（裁满）/ `contain`（留白） |
| `fullBleed` | `true` = 忽略 span 铺满整个画布，当底图用 |
| `scrim` | `true` = 图上叠压暗渐变（`theme.template.overlay.scrim`），保证文字可读 |

### `feature` —— 多列说明卡（一页 2~4 个要点）
```json
{
  "kind": "feature",
  "span": { "from": { "row": 4.75, "col": 1 }, "to": { "row": 6, "col": 3 } },
  "items": [
    { "index": "01", "label": "MORE TORQUE", "title": "动力更强",
      "body": "P3 装在变速器输出轴上……", "value": "三源并联", "valueLabel": "ENGINE + P2 + P3" }
  ],
  "titleSize": 72, "bodySize": 38, "valueSize": 54, "indexSize": 30, "pad": 32, "accent": "secondary"
}
```
- `items` 在 span 内**等宽分列**，跨满 3 列时正好对齐网格列。
- 卡片结构：顶部 5px 强调色粗线 → 序号 + 英文小标签 → 标题（粗体+倾斜+金属渐变）→ 1px 细线 → 正文 → 撑满剩余高度 → 底部细线 + 结论词 + 英文注。
- 可省略的字号全部走 `theme.json → feature`；`gap` 默认取 `canvas.grid.gutter`，`panel` 默认 `true`（托板色 = `overlay.featurePanel`）。
- `titleSegments` / `bodySegments` 想逐字着色时用它们覆盖 `title` / `body`。

### `annotation` —— 底部英文标注条（瑞士网格的 micro-typography）
```json
{ "kind": "annotation", "span": { "from": { "row": 6, "col": 1 }, "to": { "row": 6, "col": 3 } },
  "items": [ { "index": "01", "value": "P2 + P3", "label": "DUAL MOTOR" } ] }
```
按列等分，顶部 1px 细线，上方再压一段渐暗带（高度 = `theme.annotation.captionExtend`）。
字号关系：`value = size × valueRatio`、`index = size × indexRatio`，都在 `theme.json → annotation`。

### `chart` —— 图表占位
```json
{ "kind": "chart", "span": { … }, "label": "扭矩曲线占位" }
```
目前只画虚线框，用于排版阶段占位。

## 4. 配色语义（不要直接写 hex）

`theme.json → template.colors` 三个语义色 × 三个色阶：

| role | 语义 | deep | mid | light |
|---|---|---|---|---|
| `primary` | 正文金属灰 | 最深（浅底用） | 中灰（英文小标签） | 最亮（**深底/底图上的正文**） |
| `secondary` | 强调竞速红 | 暗红 | 正红（序号、顶线、关键词） | 亮红 |
| `tertiary` | 氛围紫 | 暗紫 | 中紫（次级短语） | 亮紫 |

元素里只写 `"role"` + `"level"`，具体 hex 改 `theme.json` 一处即可全站生效。

## 5. 常见调试动作

| 想做的事 | 改哪里 |
|---|---|
| 所有页正文再亮一点 | `theme.json → template.colors.primary.light` |
| 卡片标题字号统一变小 | `theme.json → feature.titleSize` |
| 页眉压到状态栏里了 | `theme.json → chrome.bandFactor` 调小 / `bandNudgeTop` 调大 |
| 底部内容被抖音文案挡住 | `theme.json → template.canvas.safe.bottom` 调大 |
| 这一页图片想再高一点 | 本页 scene.json 里把 `image.span.to.row` 写成小数（如 `3.3`） |
| 金属质感想更暗 | `theme.json → template.metalGradient.stops` 调整顺序/色值 |
| 网格想换成 8 行 | `theme.json → template.canvas.grid.rows`（注意所有 span 行号要重排） |

## 6. 老版式（1080×1920）

`out/post/001-2nd-gen-hi4t` 的 scene-03~08 仍是 `type: data/comparison/magazine/ending`，
走 `PostPage` 组合，token 在 `theme.json → magazine`（画幅、12 列网格、配色、字号阶梯）。
这些版式已不再新增页面，新页请用 `type: "template"`。
