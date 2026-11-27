# common/lib/ —— 通用工具（视频侧 + 跨层）

很小的一层：把「每个动效都要写一遍」的东西抽出来。全部与具体某期无关。

| 文件 | 作用 | 关键约定 |
|---|---|---|
| `theme.ts` | **视频侧配置读取入口**：import `out/video/theme.json`，摊平成 `VIDEO_WIDTH/HEIGHT/FPS`、`colors`、`fontSizes`、`spacing`、`springPresets`、`COLORS`（标注色）、`TIKTOK_SAFE_AREA` | 组件里禁止硬编码颜色/字号，从这里引 |
| `animation.ts` | `spring()` / `interpolate()` 的封装：内置 spring 预设、默认 `extrapolateRight: "clamp"` | 所有缓动走这里，保证手感一致 |
| `fonts.ts` | `loadCjkFont()` 注册思源黑体，`FONT_FAMILY` 常量 | 页面用 `delayRender` 等它完成，否则中文先渲染成豆腐块 |
| `audio.tsx` | `<Sfx name="click.wav">` 音效组件（`@remotion/media` 的 `<Audio>` + `staticFile`） | 文件放 `assets/audio/` |
| `transitions.tsx` | 淡入淡出/推入等转场包装 | 由 `useCurrentFrame()` 驱动，不用 CSS transition |

## 图文侧的配置在哪

不在这个文件里。图文（post）的画布/安全区/配色/字号是另一套：真源 `out/post/theme.json`，
读取入口 [../post_engine/theme.ts](../post_engine/theme.ts)。两套分开是因为出图（1620×3366 静态 PNG）
和出片（1920×1080 30fps）的尺寸体系、字号阶梯、配色语义都不同。
