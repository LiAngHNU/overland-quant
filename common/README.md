# common/ —— 公共能力层

不放任何「某一期」的内容（那些在 `out/`）。这里的东西被所有期复用，是你持续迭代的工具箱。

```
common/
  assets/          # Remotion 的 publicDir：字体、公共图片/矢量件、scene 素材缓存
  cookies/         # yt-dlp 的站点凭据（故意放在 publicDir 之外，不会被 staticFile 暴露）
  post_engine/     # 图文模板引擎：数据契约 types + 样式解析 style + 节点渲染 nodes + 版式编排 layouts + 字体门 fonts
  scripts/         # 命令行出图脚本（出图/核对图/素材同步）+ 路径与 scene 工具
```

## 我该进哪个文件夹

| 我想做的事 | 去处 |
|---|---|
| 改某一页写什么 | 不在这里 → `out/post/<期>/scene-XX/script/scene.json` |
| 改配色/字号/安全区 | 不在这里 → `out/post/theme.json` |
| 加一种新的图文元素（如「时间轴」） | `post_engine/types.ts`（契约）+ `style.ts`（字段→CSS）+ `nodes.tsx`（画法） |
| 加一个渲染脚本参数 | `scripts/` |
| 放一个跨期复用的底图/字体 | `assets/`（scene 专属素材不要放这里，放 `out/…/scene-XX/asset/`） |

## ⚠️ 一条容易踩的约定

`assets/` 是 Remotion 的 **publicDir**（`remotion.config.ts` 里 `Config.setPublicDir` 指过来）。
`staticFile("fonts/x.ttf")` 的参数是**相对 publicDir** 的路径，所以：
- 代码里写 `staticFile("fonts/…")`，不要写 `assets/fonts/…`；
- 命令行脚本 `bundle()` 必须显式传同一个目录（`scripts/lib/paths.ts` 的 `PUBLIC_DIR`），
  因为 `Config.setPublicDir` 只作用于 CLI/Studio，不影响 `@remotion/bundler` 的默认值。
