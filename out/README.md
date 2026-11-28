# 项目结构约定

`out/` 是内容项目树（素材 + 脚本 + 成片）。
**git 只跟踪这里的 `project.json` / `script/scene.json` / `theme.json` / 文档**，
素材与成片（png/mp4）由根 `.gitignore` 按扩展名挡住，留在本地；`_archive/`、`_preview/` 同样不入库。
Remotion 引擎代码在 `common/` 和 `src/`，本目录只放每期产出的内容、脚本与全局配置。

## 顶层结构

```
out/
  post/       # 图文：每期一个目录 + theme.json（图文全局配置）+ CONTRACT.md（数据契约）
  video/      # 视频：每期一个目录 + theme.json（视频全局配置）+ EDIT-SPEC.md（剪映流程）
  _shared/    # 跨期复用的公共素材/脚本/模板（逐步沉淀）
  _archive/   # 重构遗留的旧产物归档
  _preview/   # render-template.ts 的核对图（临时，可随时删）
```

`post/theme.json` / `video/theme.json` 是**这一类输出的全局旋钮**：画布尺寸、安全区、网格行列、
配色、各类元素的默认字号都只写在这里，改一次所有页同时生效；某一页想例外，就在该页
`scene.json` 里写同名字段覆盖。

## 一期 = 一个项目文件夹

命名：`<期号>-<slug>`，如 `002-hi4-t-2nd-gen`。

```
out/<video|post>/<期号>-<slug>/
  project.json      # 项目元信息：slug / title / type / scenes 列表
  _inbox/           # 尚未分拣到具体 scene 的原始素材（视频 b-roll 等）
  scene-01/
  scene-02/
  ...
```

## 一个 scene = 素材 + 脚本 + 成片

不论图文还是视频，每个 scene 目录结构一致：

```
scene-XX/
  asset/            # 你搜集的素材，按顺序命名 asset-01.<ext>、asset-02.<ext>…
  script/
    scene.json      # 本 scene 的生成脚本（见下）
  scene-XX-v0.0.png # 版本化临时成片（每次重渲自动递增）
  scene-XX.png      # 定稿（无版本号，promote 后生成）
```

- 图文：一页 = 一个 scene（目录名 `scene-XX` 的 XX 就是页码；做一页加一页，`project.json` 的 `scenes`
  和 `common/post_engine/templates/index.ts` 的注册表要一起补）。
- 视频：一幕 = 一个 scene（scene-01.mp4 …）。

## script/scene.json

- **图文**：直接是该页的 `TemplateDoc`（`type: "template"` + `elements[]`）。
  本地素材用 `asset/…` 引用，如封面底图 `"data": "asset/asset-01.png"`。
  逐字段说明见 `out/post/CONTRACT.md`。
- **视频**：是渲染清单，声明用哪个 Remotion composition：
  ```json
  { "id": "scene-02", "engine": "remotion", "compositionId": "H1DriveInAnnotations",
    "codec": "h264", "durationInFrames": 230, "inputProps": {}, "assets": ["…"] }
  ```
  逐字段说明见 `out/video/CONTRACT.md`；`engine: "capcut"` 的剪映合成不走 Remotion，流程见 `out/video/EDIT-SPEC.md`。

## 图文模板（type: "template"）= 真源在这里

图文页的版式数据**只存在本目录的 `script/scene.json` 里**，代码侧不再手写任何内容：

- `common/post_engine/templates/index.ts` 用 `import` 把 out 下的 JSON 拉进模块图（webpack 顺 import 取文件，
  不受 tsconfig 影响），改 JSON 照样触发热更。
- 一页 = `elements[]`，元素只有七种：`text` / `image` / `shape` / `chart` / `card` / `leader` / `chrome`，
  一律写成 `{ "type": …, "span": …, "data": … }`。文本不分标题/正文/卡片种类，差别全在样式预设
  （`theme.json → presets`）+ 逐段覆盖；卡片是 `common/post_engine/cards` 里的预设配方，按调用处 span 自适应。
- JSON 里素材仍写 `asset/…`；Studio / `render-template.ts` 走 `withSceneAssets()` 改写成 public 路径，
  `render-post.ts` 走 `materializeAssets()` 真正落地——两条路最终指向同一个文件。
- 新增一页：写好 `scene-XX/script/scene.json`（`type: "template"`），在 `common/post_engine/templates/index.ts`
  的 `hi4tScenes` 里注册一行，Studio 就会出现 `post-<期号>-<slug>-scene-XX` 组合。
- 版式能力（网格、富文本、卡片配方、引线）在 `common/post_engine/`，属于引擎，不随期号变。
- 版式的默认值（画布/安全区/配色/预设/卡片皮）在 `out/post/theme.json`，读取入口是 `common/post_engine/theme.ts`。

## 版本与定稿规则

- 每次让我重渲某个 scene，产出一个新的 `scene-XX-v{major}.{minor}.<ext>`，
  版本号在该 scene 目录内自动递增（v0.0 → v0.1 → …）。
- 满意后用 `--promote` 把最高版本复制成无版本号定稿 `scene-XX.<ext>`。

## 命令

```bash
# 素材同步（scene 的 asset/ → common/assets/scenes/<slug>/<sceneId>/，镜像语义）
npm run sync:assets                                   # 默认期 out/post/001-2nd-gen-hi4t
npm run sync:assets -- --scene scene-02               # 只同步某一页
npm run sync:assets -- --all                          # 扫 out/post 与 out/video 全部期
npm run sync:assets -- --project out/post/002-xxx     # 指定期

# 图文（默认项目 = out/post/001-2nd-gen-hi4t，用 --project 换一期；渲之前自动同步目标 scene）
npm run studio                                        # 启动前先跑一次 sync-assets --all
npx ts-node common/scripts/render-post.ts --all                       # 渲全部 scene
npx ts-node common/scripts/render-post.ts --scene 1                   # 只渲 scene-01
npx ts-node common/scripts/render-post.ts --scene 1 --promote         # 渲完并定稿
npx ts-node common/scripts/render-post.ts --project out/post/002-xxx --all

# 图文 · 只出核对图（不落版本号，产物在 out/_preview/）
npx ts-node common/scripts/render-template.ts --all
npx ts-node common/scripts/render-template.ts --scene scene-02 --grid  # 叠加安全区/网格参考线

# 视频
npx ts-node common/scripts/render.ts --project out/video/<期号>-<slug> --scene 1
npx ts-node common/scripts/render.ts --project <path> --all --promote
npx ts-node common/scripts/render.ts --list
```

## 素材如何被 Remotion 读取

scene 本地 `asset/` 是**唯一真源**，`common/assets/scenes/<slug>/<sceneId>/` 是**派生缓存**（不用手工维护，
也别手改），由 `common/scripts/lib/scene.ts` 的 `syncSceneAssets()` 按镜像语义对齐：

- 源里有、缓存没有或大小/mtime 不一致 → 复制（复制后把 mtime 回写，下次比对才准）；
- 缓存里有、源里已删掉 → 一起删掉，同名文件不会串台；
- `--all` 还会报告「缓存里挂着的孤儿 scene」（scene 目录已删但缓存还在）。

Studio 走 `withSceneAssets()`（只改写路径，不复制），`render-post.ts` 走 `materializeAssets()`（同一套比对逻辑），
两条路最终指向同一个文件，所以预览和出图取到的是同一张图。
`common/assets/` 是 Remotion 的 publicDir（构建缓存 + 公共素材）。

## 后续方向（占位）

- `_shared/assets`、`_shared/scripts`：把高频素材/脚本抽成公共件。
- `_shared/templates`：图文排版模板 / 视频剪辑模板（按一份 JSON 直接生成整期）。
