# 图文数据契约 CONTRACT

这里写的是「我能改哪些字段、改了会怎样」。两份文件：

| 文件 | 管什么 | 生效范围 |
|---|---|---|
| `out/post/theme.json` | 画布/安全区/网格、配色、文本预设表、卡片配方、引线默认值 | 所有图文页 |
| `out/post/<期>/scene-XX/script/scene.json` | 这一页放哪些元素、占哪个网格、写什么字 | 仅这一页 |

类型真源 = [common/post_engine/types.ts](../../common/post_engine/types.ts)；
样式解析（字段 → CSS）= [common/post_engine/style.ts](../../common/post_engine/style.ts)；
编排（算矩形、分层）= [common/post_engine/layouts.tsx](../../common/post_engine/layouts.tsx)。

```bash
npm run studio                                             # 改 JSON 即时热更
npx ts-node common/scripts/render-template.ts --scene scene-02 --grid   # 出一张带网格的核对图
```

---

## 1. 一条规则：元素只有一种形状

每个元素都是 `{ "type": …, "span": …, "data": … }`。文本**不再分** title / subtitle / body / feature 这些种类，
全是 `type: "text"`，长得不一样只是因为样式不一样。

样式来自三层，后者覆盖前者：

```
theme.json → presets[style]（可 extends 另一个预设）   →   元素级同名字段   →   data[] 里每个 run 的同名字段
```

所以「元素上写一遍 `size`，run 里只改颜色」是推荐写法；run 里没写的字段不会抹掉上层默认值。

## 2. 坐标系统

```
┌──────────────── 画布 canvas.width × canvas.height（1620×3366）────────────────┐
│  ↑ top 内缩 = height × safe.top（0.135 → 454.4px）                             │
│  ┌──────────────── 安全区 safeRect ─────────────────┐                           │
│  │  6 行 × 3 列网格，gutter=24                       │  ← 元素摆在这里           │
│  │  cellW=444.8  cellH=381.1  行距=405.1              │                          │
│  └──────────────────────────────────────────────────┘                           │
│  ↓ bottom 内缩 = height × safe.bottom（0.15 → 504.9px）                         │
└─────────────────────────────────────────────────────────────────────────────────┘
```

- `span`：`{ "from": {"row": 2, "col": 1}, "to": {"row": 3, "col": 3} }` —— **1 基、含起含止**。
  上例 = 第 2~3 行 × 第 1~3 列，正好占满宽度。
- **行/列可写小数**（`"row": 4.75`）做微调。`from.row == to.row` 时高度就是一格（`cellH`），
  所以 `"row": 4.05 → 4.05` 是合法且常用的「往下挪一点点」。
- `rect`：`{ "x": 300, "y": 900, "w": 1200, "h": 400 }` 绝对像素，逃生舱；写了就忽略 `span`。
- `z`：同一图层内的叠放次序（大的在上）。跨图层由类型决定，见 §4。
- 页眉/页码/页脚不占网格，贴在「居中 9:15 可视框」的角上（见 §5 `chrome`）。

⚠️ `span` 的 `to.row` 和引线端点的 `row` 是同一套线性映射但含义不同：
`to` 指「那一格的**右下边**」，端点指「那一格的**左上角**」。想贴某个 span 的底边，端点要写下一行减一点点。

## 3. scene.json 顶层

```json
{
  "type": "template",
  "canvas": { "bg": "#15181D" },
  "colors": { "secondary": { "mid": "#E60012" } },
  "elements": [ … ],
  "showGrid": false,
  "showMargin": false
}
```

| 字段 | 必填 | 说明 |
|---|---|---|
| `type` | ✅ | 一律 `"template"`（1080×1920 老版式已删除，见 §7） |
| `canvas` | ❌ | 省略 = theme.json 的 `canvas`。按字段深合并，只想改底色就只写 `{"bg": "…"}` |
| `colors` | ❌ | 省略 = theme.json 的 `colors`；同样可只覆盖一个 role 的一级 |
| `elements` | ✅ | 元素数组。图层顺序见 §4 |
| `showGrid` | ❌ | `true` 叠安全区+网格参考线；`render-template.ts --grid` 会临时注入，不用写进文件 |
| `showMargin` | ❌ | `true` 叠 9:15 居中可视框（小红书全屏不裁切区） |

## 4. 元素字典

图层固定为：**image → shape → chart → card → text → leader → chrome**（写在数组哪个位置都不影响），
同层想压到上面就给 `z`。

### 4.1 `text` —— 富文本块

```json
{
  "type": "text",
  "style": "h1",
  "span": { "from": { "row": 1, "col": 1 }, "to": { "row": 1, "col": 3 } },
  "verticalAlign": "top",
  "data": [
    { "text": "单电机 " },
    { "text": "P2", "metal": false, "color": { "role": "secondary", "level": "mid" } },
    { "text": " 混动\n 4 大" },
    { "text": "缺点", "metal": false, "color": { "role": "tertiary", "level": "light" } }
  ]
}
```

`data` 里每个 run = 样式 + 内容；run 之间默认**行内拼接**，`text` 里的 `\n` 就是换行
（引擎先按 `\n` 切成行再排版，所以带斜体/旋转的段不会把行距撑开）。`"stack": true` 时每个 run 独占一行。

元素级和 run 级共用同一套样式字段（`TextStyleProps`）：

| 组 | 字段 | 说明 |
|---|---|---|
| 引用 | `style` | 预设名（theme.presets 的键）。省略 = 上层预设，最终兜底 `body` |
| 字体 | `font` `size` `weight` `bold` | `size` 是 px；`weight` 100-900，写了覆盖 `bold`（true=900 / false=400） |
| 倾斜 | `italic` `skew` `stretchY` | `italic` = `skewX(-8deg)` 合成斜体（不是伪斜字体）；`skew` 直接给角度；`stretchY` 纵向拉伸倍数 |
| 排布 | `tracking` `lineHeight` `align` `textCase` `verticalAlign` | tracking 单位 em；lineHeight 倍数；`align` = `left/center/right/justify`（`justify` 两侧对齐，末行不拉伸；写在 run 上只管它所在那一行）；`verticalAlign` = 块在自己矩形里的垂直对齐（top/middle/bottom） |
| 字色 | `color` `gradient` `metal` | `color` 见 §6；`gradient` 用渐变填充字形（`background-clip:text`），给了就忽略 `color`；`metal:true` = 直接用 `theme.metalGradient` |
| 字饰 | `stroke` `shadow` | `stroke:{color,width}` 描边（px）；`shadow` 原样透传 CSS text-shadow |
| 透明 | `opacity` `fade` | `fade` 是**透明度渐变**（CSS mask），`{angle, from, to}` 或 `{stops:[1,.4,0]}`，不影响颜色本身 |
| 底块 | `bg` `bgGradient` `bgRadius` `bgPad` | 高亮底色/渐变；高度跟 `lineHeight` 走（整行包满，不会只盖半截），宽度 = 字宽 + `bgPad`；`bgPad` 省略 = `0.02em 0.18em` |
| 装饰线 | `underline` `underlineColor` `underlineThickness` `underlineOffset` `lineThrough` `decorationStyle` | 粗细/偏移单位是 em；`underlineOffset` 调大可落到背景块下方 |
| 变换 | `rotate` | 整段旋转（deg） |

### 4.2 `image` —— 图片

```json
{
  "type": "image",
  "data": "asset/asset-01.png",
  "span": { "from": { "row": 2.2, "col": 0.75 }, "to": { "row": 3.2, "col": 3.25 } },
  "fit": "cover",
  "feather": { "bottom": 120, "left": 60 },
  "featherColor": { "role": "primary", "level": "deep" }
}
```

| 字段 | 说明 |
|---|---|
| `data` | **只能两种写法**：① `asset/…`（相对本 scene 的 `asset/`，由 sync-assets 落地到 `common/assets/scenes/<slug>/<sceneId>/` 并自动改写）；② 已相对 `common/assets` 的公共路径，如 `diagrams/x.png`。⚠️ 写仓库路径（`out/post/…/asset/x.png`）不会被改写，Studio 与渲染都会 404 |
| `fit` | 怎么适应网格：`cover` 裁满（默认）/ `contain` 完整缩放留白 / `fill` 拉伸变形 / `none` 原始尺寸居中裁掉溢出 / `tile` 平铺（配 `tileScale`，默认一张占格宽 0.5） |
| `position` | 图在框内的锚点，`"center"` / `"top"` / `"20% 60%"`… 默认 center |
| `fullBleed` | `true` = 忽略 span 铺满整个画布，作底图 |
| `radius` `rotate` `scale` `opacity` `fade` | 圆角 px / 旋转 deg / 缩放倍数 / 不透明度 / 整图透明度渐变 |
| `feather` | **四边分别羽化**：一个数 = 四边相同，或 `{top,right,bottom,left}` 逐边给 px。实现为该边叠一层渐变色带 |
| `featherColor` | 羽化渐入的颜色，默认 `canvas.bg` |
| `scrim` | `true` = 叠 `theme.overlay.scrim` 压暗渐变（底图保证文字可读）；也可直接写一个 CSS 渐变字符串 |

### 4.3 `shape` —— 几何形状

```json
{ "type": "shape", "shape": "ring", "rect": { "x": 700, "y": 1500, "w": 220, "h": 220 },
  "data": { "fill": { "role": "secondary", "level": "mid" }, "thickness": 6, "opacity": 0.6 } }
```

`shape` ∈ `rect`（配 `radius`）/ `circle` / `ellipse` / `ring`（配 `thickness`）/ `triangle`（配 `direction: up|down|left|right`）/
`line`（配 `angle`、`thickness`）。`data` 的颜色玩法和文字一致：`fill`、`gradient`、`stroke:{color,width}`、`opacity`、`fade`。

### 4.4 `chart` —— 图表（暂只实现占位）

```json
{ "type": "chart", "kind": "placeholder", "span": { … }, "label": "扭矩曲线 · 待补数据" }
```

只画虚线框 + 一行说明。**各类图表要哪些设置项还没定**，定了再补这一节。
素材位（图还没到）直接用 `type:"image"` 更省事：图放进 `asset/` 就跑 sync-assets，span 不用动。

### 4.5 `card` —— 卡片组（预设配方）

```json
{
  "type": "card",
  "preset": "feature-column",
  "span": { "from": { "row": 4.5, "col": 1 }, "to": { "row": 5.5, "col": 3 } },
  "cols": 4,
  "pad": 30,
  "accent": { "role": "secondary", "level": "mid" },
  "slotStyle": { "title": { "size": 58 }, "value": { "size": 42 } },
  "data": [
    { "index": "01", "label": "TORQUE CAP",
      "title": [ { "text": "动力" }, { "text": "受限", "metal": false, "color": { "role": "tertiary", "level": "light" } } ],
      "body": "P2 发的力要先挤过变速箱这一关……",
      "value": "750Nm 封顶", "valueLabel": "9HAT LIMIT" }
  ]
}
```

- 一张卡 = 若干基础元素（shape + text）按配方组合，**跟着 span 自适应大小**：卡宽 = `(span宽 - (cols-1)×gap) / cols`，
  列数省略时 = 卡片条数。复用一份配方案时只改 `span` 和文案。
- 配方皮（内边距、顶线粗细、托板、细线颜色、槽位用哪个预设）在 `theme.json → cards.<preset>`；
  元素级同名字段可逐页覆盖，`data[i]` 里的 `panel` / `accent` / `slotStyle` 再逐卡覆盖。
- 槽位字号走 `presets`（`card-index` / `card-label` / `card-title` / `card-body` / `card-value` / `card-value-label`），
  改名或换预设动 `theme.json → cards.feature-column.slots`。
- 槽位内容可以是字符串（单段）或 run 数组（逐字着色），和 `text` 元素一样。
  正文默认两侧对齐（`presets["card-body"].align = "justify"`），想改回错落右缘在这一页写 `"slotStyle": { "body": { "align": "left" } }`。
- 现有配方：`feature-column`（顶条 → 序号+英文标签 → 标题 → 细线 → 正文 → 撑满 → 细线 + 结论词 + 英文注）。
  新配方 = 在 `common/post_engine/cards/` 加一个文件并注册进 `index.tsx`。

### 4.6 `leader` —— 引线（直角折线）

```json
{
  "type": "leader",
  "data": [
    { "from": { "row": 3.99, "col": 2 }, "to": { "row": 4.2, "col": 2 }, "via": "v", "dot": "start" },
    { "from": { "row": 4.2, "col": 2 }, "to": { "row": 4.5, "col": 1.35 } }
  ]
}
```

| 字段 | 说明 |
|---|---|
| `from` / `to` | 起止点，**网格坐标**（和 `span` 同一套 1 基小数，但指「该单元格的左上角」） |
| `via` | 走法：`"h"` 先横后竖（默认，多条线共用一条水平母线，适合从一张图分叉到下方几张卡）；`"v"` 先竖后横。同轴时就是直线 |
| `dot` | 端点圆画在哪头：`none` / `start` / `end`（默认）/ `both` |
| `width` `color` `dashed` `opacity` | 逐条覆盖，省略走元素级，再省略走 `theme.json → leader`（默认竞速红 5px） |

引线整层铺满画布（SVG），画在卡片之上、页眉页脚之下，不占网格。

### 4.7 `chrome` —— 页眉 / 页码 / 页脚

```json
{ "type": "chrome", "slot": "header", "data": "OVERLAND QUANT | TECH CHAT", "tracking": 0.4 }
{ "type": "chrome", "slot": "pagenum" }
{ "type": "chrome", "slot": "footer" }
```

- `slot` 在 `theme.json → chrome.slots` 里声明贴哪个角、用哪个文本预设：
  `header`→左上、`pagenum`→右上、`footer`→右下、`tagline`→左下。
- 位置模型：框 = 画布内等比居中能放下的最大 `ratioW:ratioH` 矩形（1620×3366 配 9:15 → 1620×2700，上下各空 333），
  `insetX/insetY` 是文字到框边的 px 距离。
- `data` 省略时 `pagenum` 自动填两位页码，其余留空。字号/字色走 `presets.header / pagenum / footer`，
  想只改这一页就在元素上写 `size` / `color` / `tracking`。
- ⚠️ 9:15 框的顶边正好压在旧版网格第 1 行上，所以 `canvas.safe.top` 已从 0.1 抬到 0.135，让整张网格从页眉下方开始。

## 5. theme.json 结构总览

| 段 | 管什么 |
|---|---|
| `canvas` | 画布尺寸、底色、默认字体、`safe` 四边内缩比例、`grid` 行列与 gutter |
| `colors` | 三个语义色 × 三级（见 §6） |
| `metalGradient` | `metal:true` 的文字用的金属光泽渐变（`angle` + `stops`） |
| `overlay` | `scrim`：底图压暗渐变 |
| `chrome` | 可视框比例与四角内缩、每个 slot 贴哪个角用哪个预设 |
| `presets` | 文本预设表；每个键可写全部文字样式字段，也能 `extends` 别的预设只改差异 |
| `cards` | 各卡片配方的皮（pad / accentBar / panel / hairline / rule / slots） |
| `leader` | 引线默认线宽、颜色、走法、端点圆、圆半径、虚线 |
| `debug` | `showGrid` / `showMargin` 参考线颜色 |

当前预设表（字号 px）：`h1` 165 · `h1-xl` 220 · `h2` 90 · `h3` 64 · `lead` 50 · `note` 44 · `body` 46 ·
`label` 30 · `micro` 26 · `header` 42 · `pagenum` 46 · `footer` 38 · 卡片槽位 `card-*`。

## 6. 配色语义（不要直接写 hex）

| role | 语义 | deep | mid | light |
|---|---|---|---|---|
| `primary` | 正文金属灰 | 最深（浅底用） | 中灰（英文小标签） | 最亮（**深底/底图上的正文**） |
| `secondary` | 强调竞速红 | 暗红 | 正红（序号、顶线、关键词） | 亮红 |
| `tertiary` | 氛围紫 | 暗紫 | 中紫（次级短语） | 亮紫 |

凡颜色都写 `{ "role": "secondary", "level": "mid" }`，`level` 省略 = `mid`；也接受直接 hex（局部临时色）。
全局换肤只改 `theme.json → colors` 一处。

## 7. 常见调试动作

| 想做的事 | 改哪里 |
|---|---|
| 所有页正文再亮一点 | `theme.json → colors.primary.light` |
| 卡片标题字号统一变小 | `theme.json → presets.card-title.size` |
| 只有这一页的卡片标题小 | 本页 `card.slotStyle.title.size`（或某一张卡 → `data[i].slotStyle`） |
| 大字想带金属光泽 | run 上写 `"metal": true`；想更暗改 `theme.json → metalGradient.stops` |
| 标题两行行距太松 | `presets.h1.lineHeight`（1.06 起调） |
| 文字块在自己网格里偏上/偏下 | 元素上写 `verticalAlign: top|middle|bottom` |
| 页眉/页码想往框里挪 | `theme.json → chrome.frame.insetY`（往下）/ `insetX`（往内）；框本身改 `ratioW:ratioH` |
| 页眉压住首行内容 | `theme.json → canvas.safe.top` 调大（网格整体下移，行高会变矮） |
| 底部内容被小红书文案挡住 | `theme.json → canvas.safe.bottom` 调大 |
| 这一页图片想再高一点 | 本页 `image.span.to.row` 写成小数（如 `3.3`） |
| 图片想融进底色 | `image.feather` 逐边给 px，必要时配 `featherColor` |
| 引线想换走法或挪端点 | 本页 `leader.data[].via` 和 `from`/`to` 的 row/col；线宽颜色改 `theme.json → leader` |
| 素材还没到先把版式定稿 | 放一个 `type:"image"`（`data:"asset/asset-01.png"`），图到了丢进 `asset/` 再跑 sync-assets |
| 网格想换成 8 行 | `theme.json → canvas.grid.rows`（所有 span 行号要重排） |

## 8. 老版式（1080×1920）

已删除。`PostPage` 组合、`cover-topgear / magazine / comparison / data / ending` 五种老版式和它们的
`type` 值、`theme.json → magazine` 段一起清掉了；001 期原来那 6 张老版式页归档在
`out/_archive/001-2nd-gen-hi4t-1080x1920/`，不再新增页面。新页一律 `type: "template"`。

## 9. 素材怎么进引擎

`scene-XX/asset/` 是**唯一真源**，`common/assets/scenes/<slug>/<sceneId>/` 是**派生缓存**，永远由脚本对齐：

```bash
npm run sync:assets                                   # 默认期（out/post/001-2nd-gen-hi4t）
npm run sync:assets -- --scene scene-02               # 只同步某一页
npm run sync:assets -- --all                          # 扫 out/post 与 out/video 全部期
npm run prestudio                                     # studio 启动前自动跑一次 --all
```

镜像语义：源目录里有的复制（按大小+mtime 跳过没变的），源目录里删掉的缓存也删掉，所以不会出现
「scene-02 读到 scene-03 的旧素材」。`render-template.ts` / `render-post.ts` 渲之前也会自动同步目标 scene，
手工跑只是想在 Studio 之外看一眼缓存状态。
