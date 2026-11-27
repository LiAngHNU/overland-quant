# overland-quant

越野车改装量化分析 —— Remotion 程序化出图 / 出片工程。

## 一句话架构

**内容在 `out/`，能力在 `common/`，挂号在 `src/`。**

| 目录 | 职责 | 什么时候改它 |
|---|---|---|
| `out/` | 每期节目的数据树：`project.json` + 每个 scene 的 `script/scene.json` + 素材 + 成片。另有两份全局配置 `out/post/theme.json`、`out/video/theme.json` | 写新的一页 / 调配色字号 / 换素材 —— **日常 90% 的改动都在这里** |
| `common/` | 公共可复用能力：素材库（`assets/`）、动效（`motion_effect/`）、图文模板引擎（`post_engine/`）、通用工具（`lib/`）、脚本（`scripts/`） | 加一种新元素、加一个新动效、改渲染脚本 |
| `src/` | 只有 Remotion 入口和组合注册表（`Root.tsx` + `compositions/`） | 加一种新的 composition（很少） |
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
npm run studio                 # 打开 Remotion Studio 预览所有组合
npm run render:post -- --scene 1 --promote    # 渲第 1 页图文并定稿
npm run preview:template -- --all             # 只出核对图（out/_preview/）
npm run render -- --list                      # 列出视频项目
```

`npm run <script> -- <flag>` 里的 `--` 不能省，否则 flag 会被 npm 吃掉。

仓库不跟踪任何媒体（png/mp4/ttf 全在 `.gitignore` 里），新克隆需自己放入
`common/assets/fonts/NotoSansSC.ttf`，否则中文全是豆腐块 —— 详见 `common/assets/README.md`。

## 新增一期图文

1. 建目录：`out/post/<期号>-<slug>/project.json` + 每页一个 `scene-XX/script/scene.json`（结构见 `out/README.md`）。
2. 素材丢进 `scene-XX/asset/asset-01.png`，在 JSON 里写 `"src": "asset/asset-01.png"`。
3. 在 `common/post_engine/templates/index.ts` 的 `hi4tScenes`（或新写一份同结构的注册数组）里登记这一页。
4. `npm run studio` → 出现 `post-<期号>-<slug>-scene-XX`；改 JSON 即时热更。
5. 满意后 `npm run render:post -- --scene N --promote`。

字段含义与可填值见 `out/post/CONTRACT.md`。

## Remotion 约束清单（必须遵守）

1. **所有动画由 `useCurrentFrame()` 驱动** —— 禁止 CSS `@keyframes`、禁止 `animate-*` 工具类、禁止 `useFrame()`。
2. **图片用 `<Img>`（来自 `remotion`）**，不用原生 `<img>`。
3. **`interpolate` 一律加 `extrapolateRight: "clamp"`** —— 用 `common/lib/animation.ts` 的封装函数。
4. **静态素材一律走 `staticFile()`**，路径相对 `common/assets/`（由 `remotion.config.ts` 的 `Config.setPublicDir` 指定）。
   scene 本地素材不手工维护：`asset/…` 引用会在渲染时自动落地到 `common/assets/scenes/<slug>/<sceneId>/`。
   ⚠️ 出图空白先查这两处：① scene.json 里写成仓库路径（`out/post/…/asset/x.png`）不会被改写，Studio 只允许读 publicDir 内部的文件；
   ② 改过 `remotion.config.ts` 的 publicDir 必须**重启 Studio** 才生效（启动时只读一次），否则连字体都会 404。
5. **禁止硬编码颜色**：视频侧引用 `common/lib/theme.ts`（真源 `out/video/theme.json`），图文侧引用 `common/post_engine/theme.ts`（真源 `out/post/theme.json`）。
6. **中文字体**由页面组件 `delayRender` 等待 `common/lib/fonts.ts` 的 `loadCjkFont()` 完成。

## 各目录的说明文档

- `out/README.md` —— 期/scene 的目录约定、版本与定稿规则、命令
- `out/post/CONTRACT.md` · `out/video/CONTRACT.md` —— 两份数据契约逐字段说明
- `common/README.md` —— 公共能力层导航
- `out/video/EDIT-SPEC.md` —— 剪映（CapCut 5.9）合成流程
