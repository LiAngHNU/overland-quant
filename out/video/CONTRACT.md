# 视频数据契约 CONTRACT

| 文件 | 管什么 | 生效范围 |
|---|---|---|
| `out/video/theme.json` | 画幅、fps、安全区、配色、字号阶梯、间距、spring 预设 | 所有视频与动效预览 |
| `out/video/<期>/project.json` | 这一期有哪些 scene、标题、slug | 仅这一期 |
| `out/video/<期>/scene-XX/script/scene.json` | 这一幕用哪个 composition、什么编解码、传什么参数 | 仅这一幕 |

代码侧读取入口是 [common/lib/theme.ts](../../common/lib/theme.ts)：它 import 这份 JSON 并摊平成
`VIDEO_WIDTH / VIDEO_HEIGHT / VIDEO_FPS / colors / fontSizes / spacing / springPresets / COLORS / TIKTOK_SAFE_AREA`。
**动效组件禁止硬编码颜色/字号，一律引用这些 token** —— 所以改 JSON 会传导到所有动效。

---

## 1. theme.json 字段

| 段 | 键 | 含义 |
|---|---|---|
| `canvas` | `width/height/fps` | 1920×1080 @ 30fps（横屏）。`src/Root.tsx` 的动效预览组合直接用它做尺寸 |
| `safeAreas` | `tiktokPortrait` | 竖屏 9:16 抖音安全区（顶栏/底部互动区留白），给竖屏页用 |
| `safeAreas` | `landscapeToPortraitGuide` | 横屏内容塞进竖屏时的取景参考 |
| `colors` | 语义色 | 卡片底、描边、正文等（代码里 `colors`） |
| `annotationColors` | 标注色 + `numberFont` | 尺寸线/角度弧这类技术标注用的颜色（代码里 `COLORS`） |
| `fontSizes` | `title/subtitle/body/label/micro` | 字号阶梯（px） |
| `spacing` | 栅格间距 | 组件内边距/间隙 |
| `springPresets` | `default/gentle/snappy/…` | `spring()` 的 `config` 预设，改阻尼/刚度即可全局调手感 |

每个段里以 `_` 开头的键（如 `_说明`）只是注释，代码不读。

## 2. project.json

```json
{
  "slug": "hummer-h1-best-civilian-offroad-vehicle",
  "title": "悍马 H1 · 最强民用越野车",
  "type": "video",
  "format": "16x9",
  "scenes": [ { "id": "scene-01", "label": "参数标注", "compositionId": "H1SpecsAnnotations" } ]
}
```
- `scenes` 数组顺序 = 幕顺序，`--scene N` 用的就是这个 1 基下标。
- `slug` 决定素材缓存路径 `common/assets/scenes/<slug>/<sceneId>/`。

## 3. scene-XX/script/scene.json（渲染清单）

```json
{
  "id": "scene-02",
  "label": "行驶入场标注",
  "engine": "remotion",
  "compositionId": "H1DriveInAnnotations",
  "codec": "h264",
  "durationInFrames": 230,
  "inputProps": { "items": [ … ] },
  "assets": ["sideview_flip.jpg", "sideview_cut.png"]
}
```

| 字段 | 必填 | 说明 |
|---|---|---|
| `id` | ✅ | 与目录名一致（`scene-02`） |
| `engine` | ✅ | `"remotion"` = 本脚本直渲；`"capcut"` = 剪映组装，脚本会跳过（流程见 [EDIT-SPEC.md](EDIT-SPEC.md)） |
| `compositionId` | remotion 时必填 | 必须是 [src/Root.tsx](../../src/Root.tsx) 里注册过的 id。当前可注册来用的：`LineChart` `PieChart` `ItemSelector` `ChapterTitle` `DimensionLine` `AngleArc`（都是动效预览，时长见 Root.tsx 的 `durationInFrames`）。整期节目组合需先在 Root.tsx 挂号 |
| `codec` | ❌ | 默认 `h264` |
| `durationInFrames` | ❌ | 仅记录用；实际时长由 composition 决定 |
| `inputProps` | ❌ | 原样传给该 composition。**每个 scene 单独 `selectComposition`**：composition 会把本次 inputProps 固化，复用会串数据 |
| `assets` | ❌ | 本幕用到的素材文件名（相对 `scene-XX/asset/`），供 `materializeAssets` 落地 |

## 4. 产物与命令

```bash
npx ts-node common/scripts/render.ts --list                       # 看有哪些视频期
npx ts-node common/scripts/render.ts --project out/video/<期> --scene 1
npx ts-node common/scripts/render.ts --project out/video/<期> --all --promote
```
- 每次渲染产出 `scene-XX/scene-XX-v{N.M}.mp4`（自动递增）。
- `--promote` 把最高版本复制成定稿 `scene-XX.mp4`。

## 5. 现状

`out/video/` 目前只有规范文档，没有进行中的期：001 悍马 H1 的成片已归档到
`out/_archive/001-hummer-h1-legacy/`（JSON 定义与图片仍在，mp4 已清理）。
开新一期时按 §2/§3 建目录即可。
