# 剪辑工程规范 EDIT-SPEC

> 本文件是 **agent + Remotion + 剪映(capcut-cli) 半自动化剪辑流水线** 的可执行规范。
> 读者是执行流水线 agent，不是人——所以所有规格必须是**参数**而非形容词：给定值、给定工具、给定校验命令。
> 每个新剪辑工程（`out/video/<NNN>-video-name/`）从本模板克隆后实例化。

- 适用工具链：Remotion `4.0.538`（程序化动效/透明叠加层）+ 剪映 **5.9**（组装/口播/字幕/卡片）+ `capcut-cli 0.33.1`（直接读写 `draft_content.json`）。
- 画布：**16:9 横屏 1920×1080 @ 30fps**（与 [common/lib/theme.ts](../../common/lib/theme.ts) / `out/video/theme.json` 的 `canvas` 一致）。
- 单位约定：capcut 一律 **微秒(µs)**；时长写 µs 时**先按帧网格量化**（30fps → frame=33333.33µs，`Math.round(us/frame)*frame`）。capcut 位置 `--x/--y` 归一化 `-1..1`，`(0,0)`=中心、`+1`=右/下、`-1`=左/上。

---

## 0. 环境与红线（先满足，否则整条管线失效）

| 项 | 约束 | 原因 / 后果 |
|---|---|---|
| 剪映版本 | **锁死 5.9（最后的明文 draft 版本）**，禁用自动更新 | 6.0+ 会把 `draft_content.json` **加密**，capcut 明文读写**不可逆失效** |
| 关闭更新 | 防火墙拦 `update.exe` 出站 + `Apps` 目录拒写（见 §附录C） | 否则装完两天被升到 8.9 |
| 写入前置 | **执行任何 `capcut` 写操作前必须完全退出 `JianyingPro.exe`** | capcut 有 editor-open guard，运行时拒绝写入；**禁止用 `--force-write` 绕过** |
| 草稿备份 | 每次跑管线前备份 `User Data\Projects\com.lveditor.draft\` | 5.9↔新版误升级 / 写坏时用于回滚 |
| 回滚 | 写坏用 `capcut restore <draft>`（capcut 自动留 `.bak`） | — |

---

## 1. 分工边界表（谁产出哪个元素——同一类元素只能有一个来源）

> 核心规则：**一类视觉/音频元素，要么由 Remotion 渲成带 alpha 的透明叠加层再进剪映，要么在剪映里用 capcut 原生文本/素材做。不得两边都做。**

| 元素 | 来源 | 工具/做法 | 理由 |
|---|---|---|---|
| 主画面（实拍/素材拼接） | **剪映** | capcut 主视频轨 + 转场 | 剪映是组装主体 |
| 口播音频（真人/内置音色如「雅痞大叔」） | **剪映** | 剪映「文本朗读」，见 §6 音频 | capcut `tts` 只能外部引擎，**做不出剪映内置音色** |
| 字幕（逐句） | **剪映**（默认）| capcut `add-text` 文字轨，无动画 | 便于剪映内语音识别/校对 |
| 章节标题转场 | **二选一**，见下 | 纯文字→剪映；要渐变质感→Remotion 渲透明 MP4 | 见 §4 |
| 数据卡片 | **二选一** | 简单卡→剪映文本卡；带设计质感/动效→Remotion 透明叠加层 | 见 §4 |
| 参数标注（尺寸线/角度/3D剖视等） | **Remotion** | 已有 `effects/metrics/*`，渲带 alpha MP4 | 需要精确几何绘制，剪映做不到 |
| 片头/引导关注/BGM/响度/导出 | **剪映** | 合并剪辑阶段 | 成片统一在剪映出 |

**决策树**：需要逐帧几何精度、自定义字体质感、复杂缓动 → **Remotion 透明层**；只是普通文字+基础动画+跟语音走 → **剪映文本**。

> ⚠️ Remotion 侧文字字体族是 `Noto Sans SC / Inter`（[common/lib/fonts.ts](../../common/lib/fonts.ts)）；剪映侧要「思源黑粗/追光体」。**两套字体不通用**：一旦某元素选 Remotion 来源，就得用 Remotion 字体渲染，不能声称是剪映的追光体。

---

## 2. 主题 token 引用（Remotion 层直接 import；剪映层用对应 hex）

来源 [common/lib/theme.ts](../../common/lib/theme.ts)（真源 = [out/video/theme.json](theme.json) 的 `colors` / `annotationColors`）。**Remotion 动效禁止硬编码颜色，必须引用这些 token**（与既有 `DimensionLine` 等组件一致）。

| 语义 | theme token | 值 | 用于 |
|---|---|---|---|
| 正文白字 | `COLORS.textPrimary` / `colors.text` | `#FFFFFF` / `#F8FAFC` | 字幕主体、卡片文字 |
| 重点红 | `colors.danger` | `#EF4444` | 字幕重点文字 |
| 次级灰字 | `COLORS.textSecondary` / `colors.textMuted` | `#A0A0B0` / `#94A3B8` | 标签、单位 |
| 描边黑 | `colors.black` | `#000000` | 字幕描边 |
| 标注线 | `COLORS.lineStroke` | `rgba(200,200,220,0.6)` | 尺寸线 |
| 高亮 | `COLORS.lineHighlight` | `#667eea` | 端点/强调 |
| 渐变强调 | `COLORS.gradientHighlight` | `linear-gradient(135deg,#667eea,#764ba2,#f093fb)` | 数字（Remotion CSS）|
| 卡片背景(浅灰·50%) | **建议新增 `COLORS.cardBg`** | `#94A3B8` @ alpha `0.5` | 数据/说明类卡片背景 |

- 数字字号（Remotion）：`fontSizes.xl 64` / `xxl 96` / `hero 128`；标签：`sm 28` / `md 36`。
- 数字字体（Remotion）：`FONTS.number`。

**待新增到 `out/video/theme.json` 的 token（本规范建议，尚未落地，改动需单独确认）**：`colors.cardBg`（浅灰 50%）、`colors.cardBgStrong`（说明类卡）、`safeAreas.landscape` 横屏锚点（见 §3）。

---

## 3. 位置锚点（把"靠近下边/靠右居中"变成可执行值）

> 现状：竖屏(9:16)安全区在 [out/video/theme.json](theme.json) 的 `safeAreas.tiktokPortrait`（代码里 `TIKTOK_SAFE_AREA`），**缺横屏字幕/卡片锚点**。下表给出横屏 16:9 的确定值；建议同步加进 `safeAreas.landscape`（改动需单独确认）。

| 元素 | 剪映 capcut `--x/--y`（归一化） | Remotion 像素锚点(1920×1080) | 说明 |
|---|---|---|---|
| 字幕 | `x=0, y=0.82` | 基线约 `y=972`（底部内缩 ~8%）| 水平居中、贴近下边界但留安全边距 |
| 章节标题 | `x=0, y=0` | `(960,540)` 中心 | 水平垂直居中 |
| 数据/说明卡 | `x=+0.5, y=0` | 卡片中心 `x≈1440, y≈540` | 水平靠右、垂直居中 |
| 安全下边距 | — | 距底部 ≥ 80px | 防止抖音/手机裁切丢字 |

卡片背景尺寸（剪映 `text-style`）：`--bg-color #94A3B8 --bg-alpha 0.5 --bg-style 1 --bg-round-radius 0.25 --bg-width 0.28 --bg-height 0.42`。

---

## 4. 文本四类规格（可执行参数版）

> 通用约束：capcut **能设字号/粗细/斜体/颜色/描边/背景，但设不了字体族**。所以「追光体/思源黑粗」只能：①用剪映样式预设 `make-preset`+`--style-ref` 复用；②手动在剪映选；③或改走 Remotion 渲染。字号「N 号」≠ capcut 值，**必须先标定**（见 §附录B）。

### 4.1 字幕（逐句）
- 工具：`capcut add-text --track-name 字幕`；字体追光体 5 号；主体白 `#FFFFFF`+黑描边；重点红 `#EF4444`+黑描边。
- **动画：无入场、无出场**（不调 `text-anim`）。
- 位置：`--x 0 --y 0.82 --align 1`。
- 重点字用 `text-ranges` 分段上色（UTF-16 码元下标；中英混排按码元计数，先校验切分点）。

### 4.2 章节标题
- 入场 `渐显` / 出场 `渐隐`，各 **0.5s**（15 帧）。
- 主标题：思源黑粗 20 号，黑字 `#000000` 白描边，加粗斜体；子标题：思源黑粗 15 号，白 `#FFFFFF`，无描边，加粗斜体。
- 位置 `x=0,y=0`。

### 4.3 数据说明类文本（数据卡片）
- 背景：浅灰 50% 透明卡片（§3 bg 参数）。
- 入场 `向左滑动` / 出场 `向右滑动`，各 0.5s。
- 位置 `x=+0.5,y=0`。
- 标题：思源黑粗 10 号 白；数据：思源黑粗 20 号 白；均加粗斜体。
- 数字/标签大小分层用 `text-ranges` 的 `font_size` 分段实现（同 §4.1）。

### 4.4 解释说明类文本 —— **【待定，规格未写】**
> 原文档此节为空。需补：用途/位置/背景/字号/动画/颜色。在补齐前，agent **不得自行臆造**该类文本样式，遇到需说明类内容先回退到 §4.3 卡片样式并标注 `TODO(spec-4.4)`。

---

## 5. 剪映枚举映射表（设计意图 → 已验证 5.9 枚举名）

> 全部经 `capcut enums --* --jianying` 在剪映 **5.9** 实测核对；枚举名是中文且**无 slug**，命令**必须带 `--jianying`**。换版本名可能变——首次在新版本跑前重查一次。

| 设计意图 | 用在 | 枚举名 | capcut 写法 | 状态 |
|---|---|---|---|---|
| 叠化（镜头间默认转场） | `transition` | `叠化` | `capcut transition <d> <seg> 叠化` | ✅ 已验证 |
| 章节标题入场 | `text-anim --intro` | `渐显` | `--intro 渐显 --intro-duration 0.5` | ✅ 已验证 |
| 章节标题出场 | `text-anim --outro` | `渐隐` | `--outro 渐隐 --outro-duration 0.5` | ✅ 已验证 |
| 数据卡入场 | `text-anim --intro` | `向左滑动` | `--intro 向左滑动 --intro-duration 0.5` | ✅ 已验证 |
| 数据卡出场 | `text-anim --outro` | `向右滑动` | `--outro 向右滑动 --outro-duration 0.5` | ✅ 已验证 |
| 字幕 | — | （不设置）| 不调 `text-anim` | ✅ 规范 |
| 备用转场 | `transition` | `滑动` / `推近` / `拉远` / `泛白` | 同上 | ✅ 存在 |

> 历史坑：`dissolve`/`pop-up` 这类英文/旧名在剪映**不存在**，会报 `Unknown transition` / `Unknown text intro`。只用上表中文名。

---

## 6. 音频规范（原文档「音频制作规范」为空，此处补齐）

| 参数 | 目标值 | 说明 |
|---|---|---|
| 采样率 | 48 kHz | 全流程统一 |
| 口播响度 | **−16 LUFS**（integrated，真峰值 ≤ −1 dBTP） | TTS/录音归一 |
| BGM 响度 | 相对口播 **−12 dB**（约 −28 LUFS） | 铺底不抢口播 |
| 章节转场 ducking | 提前 **0.3s** 起压、压低 **8~10 dB**、转场后 **0.5s** 恢复 | 「转场处降低音量」量化 |
| 首尾 | BGM 淡入 1.0s、淡出 1.5s | — |
| TTS 引擎 | 默认外部 `edge-tts`（`--tts-cmd`）；**内置「雅痞大叔」只能剪映内做** | 见下 |
| 未配画面口播 | 插**纯黑素材**，时长=该口播段，`1920×1080@30fps`，ffmpeg 生成 | 兜底，保证音画时长对齐 |

**口播→音频流程（二选一）**：
1. 外部 TTS：`capcut tts` + `edge-tts`（中文神经网络音色，免费）生成 WAV → 导入剪映。
2. 手机剪映「文本朗读→雅痞大叔」导出纯口播视频 → 音频分离进剪映。
> 选「雅痞大叔」音色 = **capcut 无法生成**，必须在剪映里选中口播文字轨逐段点「文本朗读」。

---

## 7. scene 目录结构与命名

```
out/video/<NNN>-video-name/
  EDIT-SPEC.md            # 本文件（从模板克隆）
  project.json            # 全片索引：scene 列表、BGM、片头、导出设置
  assets/                 # 全片通用：BGM、片头引导关注视频、通用图
  scene-<n>/              # scene-0 一般为序章
    script.txt            # 本 scene 口播稿（一行一句）
    narration.wav         # TTS/朗读产物（48k）
    subtitles.srt         # 语音识别字幕（校对后）
    cues.json             # 口播↔素材↔卡片↔文本 对照契约（§8）
    assets/
      video/              # 抽取的子片段（自包含拷贝，防断链）
      audio/  image/      # 本 scene 专属素材
      black.mp4           # 兜底纯黑
    remotion/             # 本 scene 动效 .tsx + 其透明产物
      *.tsx
      out/                # remotion render 出的带 alpha MP4
    render/
      scene-<n>.mp4       # 本 scene 剪映导出成片
    .state.json           # 幂等状态（§10）
```

命名规范：
- scene 目录：`scene-0/scene-1/...`（数字编号，scene-0=序章）。
- Remotion `Composition id`：`S<NNN>-<n>-<slug>`，例：`S001-2-torque-card`。
- 导出成片：`render/scene-<n>.mp4`；合并片：`final/<NNN>-video-name-final.mp4`。

---

## 8. scene manifest schema（`cues.json` — agent 与剪映的契约）

> agent **只读 `cues.json` 驱动 capcut**，读不到字段就报错，不猜。时间用 **µs**；`start/dur` 需帧量化。

```jsonc
{
  "scene": 2,
  "canvas": { "w": 1920, "h": 1080, "fps": 30 },
  "narration": { "file": "narration.wav", "voice": "雅痞大叔|edge-tts:zh-CN-XiaoxiaoNeural" },
  "cues": [
    {
      "id": "c01",
      "text": "动力经由NV242全时分动箱，将扭矩按48:52分配到前后桥。",
      "start_us": 0,
      "dur_us": 7000000,
      "material": {                         // 对应素材；无素材则用 black 兜底
        "file": "assets/video/clip1.mp4",
        "source_in_us": 3500000,
        "source_out_us": 10500000
      },
      "transition_after": "叠化",           // 可选，见 §5 枚举名
      "subtitle": { "emphasize": [[6,12]] }, // 重点字 UTF-16 码元区间（可选）
      "card": {                             // 数据卡（可选，§4.3）
        "num": "48:52", "label": "前后扭矩分配",
        "start_us": 1500000, "dur_us": 4500000,
        "x": 0.5, "y": -0.1,
        "intro": "向左滑动", "outro": "向右滑动"
      },
      "remotion_overlay": {                 // 由 Remotion 出的透明层（可选）
        "composition_id": "S001-2-torque-card",
        "file": "remotion/out/S001-2-torque-card.mov"
      }
    }
    // ...
  ]
}
```

顶层 `project.json`：
```jsonc
{
  "episode": "001",
  "title": "H1 传动系统",
  "canvas": { "w": 1920, "h": 1080, "fps": 30 },
  "scenes": [0, 1, 2, 3],
  "bgm": { "file": "assets/bgm.mp3", "volume": 0.25, "duck_at_scene_boundary": true },
  "intro_cta": { "file": "assets/follow-cta.mp4", "place": "end", "dur_us": 3000000 },
  "chapter_title_transition": { "between_scenes": true, "audio_duck_db": -9 },
  "export": { "codec": "h264", "crf": 18, "audio": "aac", "audio_bitrate_k": 320 }
}
```

**校验 `cues.json`（agent 写入前必过）**：
- `Σ cue.dur_us` 与 `narration.wav` 时长一致（容差 ≤ 2 帧）。
- 每个 `material.source_out_us ≤ 素材真实时长`。
- 所有 `transition/intro/outro` 值 ∈ §5 枚举表。
- `start_us` 非递减、无重叠（同轨）。

---

## 9. 剪辑流程（SOP）

### 9.1 单个 scene
1. 出/收口播稿 `script.txt`。
2. TTS/朗读 → `narration.wav`（48k，响度 §6）。
3. 导入剪映 → 语音识别 → 校对 `subtitles.srt`（或写 `cues.json` 后由 capcut 生成字幕轨）。
4. **关闭剪映** → 按 `cues.json` 用 capcut 排主轨素材 + `叠化` 转场（未配画面的 cue 插 `black.mp4`）。
5. 铺字幕（§4.1，无动画）。
6. 数据卡/章节标题/说明文本（§4.2-4.3，枚举名按 §5）。
7. Remotion 来源的标注/动效：`remotion render` 出透明 MP4 → 作为 overlay 段导入对应时间。
8. `capcut lint` → 代理预览校验时长 → **开剪映核对并导出** `render/scene-<n>.mp4` → 写 `.state.json`。

### 9.2 合并剪辑（全 scene 完成后）
1. 按 scene 顺序拼接成片。
2. scene 边界插章节标题转场，触发 BGM ducking（§6）。
3. 铺 BGM（首尾淡入淡出）。
4. 末尾接 `intro_cta`（引导关注视频）。
5. 按 `project.json.export` 编码导出最终成片。

---

## 10. QA 与幂等

**幂等（重跑不重复插段）**
- 每个 scene 完成写 `.state.json`：`{ scene, done:["main","subtitle","card","overlay"], cue_hashes:{c01:"..."}, draft_mtime:"..." }`。
- 重跑前：读 `.state.json`，只对未 `done` 的 step 执行；`cues.json` 变更（hash 变）则该 cue 相关 step 标记重做。
- 写入前一律 `capcut` 备份（`.bak` 自动）；异常 `capcut restore`。

**QA gate（每 scene 导出前）**
1. `capcut lint <draft> -H` → **0 error** 才放行（warning 逐条判断）。
2. `capcut render <draft> -o out/proxy.mp4`（低清代理）→ 校验：总时长与 `Σ cues.dur_us` 一致、无空档。
3. 抽关键帧（`ffmpeg -ss` 每个 card/cue 中点）→ 肉眼看占位。
4. **开剪映导出核对**（最终判定以剪映为准）。

> ⚠️ 代理预览局限（勿误判为缺陷）：capcut `render` 是 ffmpeg 低清 PROXY，**不含转场、不含文本出入场动画**，且中文会渲染成豆腐块（默认字体无 CJK）、卡片会被压成一行（忽略分段样式）。**真实效果以剪映导出为准**，代理仅用于验时长/占位。

---

## 11. 待定项（TODO，补齐前 agent 不得臆造）

- [ ] §4.4 解释说明类文本规格。
- [ ] §附录B 「剪映号 ↔ capcut `--font-size`」标定表（实测填充）。
- [ ] `theme.ts` 新增 `COLORS.cardBg` 等 token（单独确认后改）。
- [ ] `out/video/theme.json` 的 `safeAreas` 新增横屏锚点（§3 值）。
- [ ] 字体族落地方案确认：剪映预设 vs Remotion 内嵌字体文件（追光体授权）。

---

## 附录A. capcut 常用命令小抄

```bash
# 主轨素材 + 转场（写前先关剪映）
capcut add-video  <draft> assets/video/clip1.mp4 0s 7s
capcut transition <draft> <seg-id> 叠化
# 字幕（无动画）
capcut add-text   <draft> 0s 7s "逐句文案" --track-name 字幕 --x 0 --y 0.82 --align 1 --color "#FFFFFF" --jianying
# 数据卡：文本→背景→分段字号→出入场
capcut add-text   <draft> 1.5s 4.5s $'48:52\n前后扭矩分配' --track-name 卡片 --x 0.5 --y -0.1 --align 1 --color "#FFFFFF" --jianying
capcut text-style <draft> <seg> --bg-color "#94A3B8" --bg-alpha 0.5 --bg-style 1 --bg-round-radius 0.25 --bg-width 0.28 --bg-height 0.42 --jianying
capcut text-ranges <draft> <seg> --styles '[{"start":0,"end":5,"font_size":<20号值>,"bold":true,"italic":true,"font_color":"#FFFFFF"},{"start":6,"end":13,"font_size":<10号值>,"font_color":"#FFFFFF"}]' --jianying
capcut text-anim  <draft> <seg> --intro 向左滑动 --outro 向右滑动 --intro-duration 0.5 --outro-duration 0.5 --jianying
# 校验 / 预览 / 回滚
capcut lint    <draft> -H
capcut render  <draft> -o out/proxy.mp4
capcut restore <draft>
```

## 附录B. 字号标定表（**待实测填充，禁止拍脑袋**）

> 剪映「号」与 capcut `--font-size` 无公开换算。标定法：在剪映手调一段到目标「号」→ `capcut make-preset <draft> <seg> -o preset.json` → 读出其 `font_size` 值填入。

| 设计「号」 | 用途 | capcut `--font-size`（实测） |
|---|---|---|
| 5 号 | 字幕 | _TODO_ |
| 10 号 | 卡片标题 | _TODO_ |
| 15 号 | 章节子标题 | _TODO_ |
| 20 号 | 章节主标题 / 卡片数据 | _TODO_ |

## 附录C. 锁死剪映 5.9 不被升级（一次配置）

```bash
# 1) 断更新器联网（update.exe 路径按实际版本号）
netsh advfirewall firewall add rule name="BlockJianYingUpdate" dir=out \
  program="D:\Program Files\剪映5.9\JianyingPro\5.9.0.11632\update.exe" action=block enable=yes
# 2) 拒写落地目录 Apps（拒 Everyone 或当前用户写；可逆）
icacls "C:\Users\Li Ang\AppData\Local\JianyingPro\Apps" /deny "%USERNAME%:(OI)(CI)W"
# 3) 备份安装目录 + 草稿库（防手滑升级到 8.9 加密 draft）
#    zip  D:\Program Files\剪映5.9\  和  User Data\Projects\com.lveditor.draft\
```
解除：`netsh advfirewall firewall del rule name="BlockJianYingUpdate"` / `icacls "...\Apps" /remove:d "%USERNAME%"`。
