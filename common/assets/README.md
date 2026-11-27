# common/assets/ —— Remotion 的 publicDir

`staticFile()` 能取到的东西全在这里（路径由 `remotion.config.ts` 的 `Config.setPublicDir` 指定）。
**这里是「公共素材 + 构建缓存」，不是每期素材的真源**：每期素材真源在 `out/<类型>/<期>/scene-XX/asset/`。

```
assets/
  fonts/     # 中文字体（NotoSansSC.ttf 等），common/lib/fonts.ts 注册后全站共用
  images/    # 跨期复用的公共图（动效 demo 的示例照片等）
  audio/     # 音效（common/lib/audio.tsx 的 <Sfx name="click.wav"> → audio/click.wav）
  svg/       # 可复用矢量件
  scenes/    # ← 自动生成！materializeAssets 把各 scene 的 asset/ 复制到这里
```

## scenes/ 缓存怎么来的

渲染脚本读 `scene.json` 时，把所有 `"asset/…"` 引用的文件复制成
`scenes/<slug>/<sceneId>/<原文件名>`，同时把 JSON 里的路径改写成同名 public 路径，再交给 `staticFile()`。
所以：

- **不要手工往 `scenes/` 里放文件**，也不要在这里改它 —— 下次渲染会覆盖/新增。
- 想让某页用上你放进 `scene-XX/asset/` 的新图：直接重渲那一页即可。
- 想删掉某期的缓存：删 `scenes/<slug>/<sceneId>/` 整目录，重渲会自动重建。

## 字体为什么特殊

中文渲染靠 `common/lib/fonts.ts` 的 `loadCjkFont()`，页面组件在字体就绪前 `delayRender()`。
换字体 = 换 `fonts/` 里的 ttf + 改 `loadCjkFont` 的族名，所有图文/动效同时生效。

## 版本控制

本仓库不跟踪任何二进制（根 `.gitignore` 把 png/jpg/mp4/ttf… 全挡了），克隆下来这里只有目录骨架和 README。
所以新环境要自己补：`fonts/NotoSansSC.ttf`（缺了中文直接变成豆腐块）、`images/` 里动效 demo 用的示例照片；
`scenes/` 不用管，渲染脚本会按 `scene.json` 的 `asset/…` 引用自动重建。
