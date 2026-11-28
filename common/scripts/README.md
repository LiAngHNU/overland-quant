# common/scripts/ —— 命令行渲染脚本

四个入口脚本 + 两个公共库。**脚本只负责「读 out/ 的数据 → 调 Remotion → 落文件」**，
版式/动效逻辑一律在 `common/post_engine` 和 `common/motion_effect`。

| 脚本 | 干什么 | 产物 |
|---|---|---|
| `sync-assets.ts` | 把各 scene 的 `asset/` 镜像同步到 publicDir 缓存（新增/更新/清孤儿） | `common/assets/scenes/<slug>/<sceneId>/` |
| `render-post.ts` | 图文出图（scene 驱动，一页一张 PNG） | `out/post/<期>/scene-XX/scene-XX-v{N.M}.png` |
| `render-template.ts` | 只出核对图，不落版本号，可叠网格 | `out/_preview/<sceneId>.png` |
| `render.ts` | 视频出片（scene 驱动，一幕一段 mp4） | `out/video/<期>/scene-XX/scene-XX-v{N.M}.mp4` |
| `lib/paths.ts` | **所有路径的唯一真源**（ROOT / SRC_ENTRY / PUBLIC_DIR / OUT_DIR / SCENE_ASSET_CACHE） | — |
| `lib/scene.ts` | project.json 解析、参数解析、版本号递增、promote、素材镜像同步、素材物化 | — |

## 命令

```bash
# 素材同步（--project 指定期 / --scene 指定页 / --all 扫 out/post 与 out/video 全部期）
npx ts-node common/scripts/sync-assets.ts --all
npm run sync:assets -- --scene scene-02

# 图文：--scene 是 1 基下标（对应 project.json 的 scenes 顺序）
npx ts-node common/scripts/render-post.ts --all
npx ts-node common/scripts/render-post.ts --scene 2
npx ts-node common/scripts/render-post.ts --scene 2 --promote     # 渲完把最高版本复制成 scene-02.png
npx ts-node common/scripts/render-post.ts --project out/post/002-xxx --scene 1

# 核对图（快，不产生版本文件；--grid 叠安全区/网格参考线）
npx ts-node common/scripts/render-template.ts --all
npx ts-node common/scripts/render-template.ts --scene scene-02 --grid

# 视频
npx ts-node common/scripts/render.ts --list
npx ts-node common/scripts/render.ts --project out/video/<期> --all --promote
```

npm 脚本的等价写法（注意 flag 前要加 `--`）：`npm run render:post -- --scene 2 --promote`。
`npm run studio` 前会先跑 `sync-assets --all`（`prestudio`），Studio 起来就是最新素材。

## 三个必须知道的机制

1. **publicDir 对齐**：`bundle({ entryPoint: SRC_ENTRY, publicDir: PUBLIC_DIR })` 必须显式传，
   值来自 `lib/paths.ts`（= `common/assets`）。`remotion.config.ts` 的 `Config.setPublicDir` 只管 CLI/Studio，
   不影响 `@remotion/bundler` 的默认值 —— 两边不一致就表现为「Studio 能看图，命令行 404」。
2. **素材镜像同步**：`syncSceneAssets()` 把 `scene-XX/asset/` 对齐到 `common/assets/scenes/<slug>/<sceneId>/`——
   变了才复制（大小+mtime，复制后回写 mtime），源里删掉的缓存也删掉，所以不会串台读到别的 scene 的旧图。
   `materializeAssets()` 走同一套比对逻辑，负责把 JSON 里的 `"asset/…"` 改写成缓存路径。这个前缀和引擎侧
   `post_engine/templates/loadScene.ts` 的 `sceneAssetPrefix()` 必须一致（都取自 `SCENE_ASSET_CACHE`）。
3. **每 scene 单独 `selectComposition`**：Remotion 的 composition 会把本次 `inputProps` 固化，
   复用同一个对象会导致后一页拿到前一页的数据。

## 版本与定稿

`nextVersion()` 扫 scene 目录里已有的 `<sceneId>-v{major}.{minor}.<ext>`，返回下一个 `v{N.M}`；
`promote()` 把最高版本复制成无版本号的 `<sceneId>.<ext>`。所以目录里：
带 `-v` 的是历史尝试，**不带版本号的那张才是定稿**。
