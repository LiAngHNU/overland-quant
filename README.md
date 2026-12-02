# overland-quant

越野车改装量化分析 —— Remotion 程序化**图文**出图工程：一页 `scene.json` = 一张 1620×3366 PNG。

> 本项目现在只做图文。视频侧（动效库 `motion_effect/`、出片脚本 `render.ts`、`out/video/` 那套契约与配置）已整体移除，
> 哪天要回到出片再按当期需求重建，不要从旧归档里捞。

## 一句话架构

**内容在 `out/`，能力在 `common/`，挂号在 `src/`。**

| 目录 | 职责 | 什么时候改它 |
|---|---|---|
| `out/` | 每期图文的数据树：`project.json` + 每个 scene 的 `script/scene.json` + 素材 + 出图；另有全局配置 `out/post/theme.json` | 写新的一页 / 调配色字号 / 换素材 —— **日常 90% 的改动都在这里** |
| `common/` | 公共可复用能力：素材库（`assets/`）、图文模板引擎（`post_engine/`，含中文字体门）、脚本（`scripts/`） | 加一种新元素、改样式解析、改渲染脚本 |
| `src/` | 只有 Remotion 入口和组合注册表（`Root.tsx` + `compositions/TemplatePage.tsx`） | 基本不用动 |
| `node_modules/` | npm 依赖。**不能删**：Remotion 的无头浏览器/合成器二进制在这里 | 不碰 |

数据流：

```
out/post/<期>/scene-XX/script/scene.json   ← 你编辑的「这一页写什么」
        │  import（webpack 顺 import 图取文件，改 JSON 即热更）
        ▼
common/post_engine/templates/index.ts      ← 注册表：把 JSON 变成 Studio 组合
        ▼
src/Root.tsx                               ← 挂号：post-<期>-scene-01 / post-<期>-scene-02 …
        ▼
common/post_engine/layouts.tsx             ← 版式引擎（读 out/post/theme.json 的默认值）
        ▼
out/post/<期>/scene-XX/scene-XX-v{N.M}.png ← common/scripts/render-post.ts 的产物
```

## 快速开始

```bash
npm install
npm run studio                 # 打开 Remotion Studio 预览所有图文页
npm run render:post -- --scene 1 --promote    # 渲第 1 页图文并定稿
npm run preview:template -- --all             # 只出核对图（out/_preview/）
```

`npm run <script> -- <flag>` 里的 `--` 不能省，否则 flag 会被 npm 吃掉。

仓库不跟踪任何媒体（png/jpg/ttf 全在 `.gitignore` 里），新克隆需自己放入
`common/assets/fonts/NotoSansSC.ttf`，否则中文全是豆腐块 —— 详见 `common/assets/README.md`。

## 新增一期图文

1. 建目录：`out/post/<期号>-<slug>/project.json` + 每页一个 `scene-XX/script/scene.json`（结构见 `out/README.md`）。
2. 素材丢进 `scene-XX/asset/asset-01.png`，在 JSON 里写 `"data": "asset/asset-01.png"`。
3. 在 `common/post_engine/templates/index.ts` 的 `hi4tScenes`（或新写一份同结构的注册数组）里登记这一页。
4. `npm run studio` → 出现 `post-<期号>-<slug>-scene-XX`；改 JSON 即时热更。
5. 满意后 `npm run render:post -- --scene N --promote`。

字段含义与可填值见 `out/post/CONTRACT.md`。

## Remotion 约束清单（必须遵守）

1. **图片用 `<Img>` / CSS `background`（来自 `remotion` 上下文）**，不用裸 `<img>` 直连仓库路径。
2. **静态素材一律走 `staticFile()`**，路径相对 `common/assets/`（由 `remotion.config.ts` 的 `Config.setPublicDir` 指定）。
   scene 本地素材不手工维护：`asset/…` 引用会在渲染时自动落地到 `common/assets/scenes/<slug>/<sceneId>/`。
   ⚠️ 出图空白先查这两处：① scene.json 里写成仓库路径（`out/post/…/asset/x.png`）不会被改写，Studio 只允许读 publicDir 内部的文件；
   ② 改过 `remotion.config.ts` 的 publicDir 必须**重启 Studio** 才生效（启动时只读一次），否则连字体都会 404。
3. **禁止硬编码颜色**：图文侧一律引 `common/post_engine/theme.ts`（真源 `out/post/theme.json`），
   元素里写语义色 `{ "role": "secondary", "level": "mid" }`，全局换肤只改一处。
4. **中文字体**由页面组件 `delayRender` 等待 `common/post_engine/fonts.ts` 的 `loadCjkFont()` 完成。
5. **一页 = 一帧**（`durationInFrames: 1`）：图文没有 `useCurrentFrame()`，别写依赖帧号的逻辑；
   真要加动效再补 `useCurrentFrame` / `interpolate({ extrapolateRight: "clamp" })` 那套约定。

## 各目录的说明文档

- `out/README.md` —— 期/scene 的目录约定、版本与定稿规则、命令
- `out/post/CONTRACT.md` —— 图文数据契约逐字段说明
- `common/README.md` —— 公共能力层导航
