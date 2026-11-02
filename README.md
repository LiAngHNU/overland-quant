# overland-quant

越野车改装量化分析 — Remotion 程序化视频生成工程。

## 项目用途

将每期视频拆成 **数据 + 编排 + 模板** 三层：

| 层 | 目录 | 职责 |
|---|---|---|
| 数据 | `episodes/<id>/data/*.json` | 纯 JSON，描述本幕要展示的数字、文案、CTA |
| 编排 | `episodes/<id>/script.tsx` | 用 `<Series>` 组装幕顺序，把 JSON 传给对应 Block |
| 模板 | `effects/` + `blocks/` | 可参数化的动效单元和业务积木，不含业务语义 |

**理想状态：新增一期视频只写 `episodes/` 下的文件，不改 `effects/` 和 `blocks/`。**

## 目录职责

```
src/
├── lib/            # 全局工具：主题、字体、动画封装、安全区、音效
├── effects/        # 可参数化动效单元（按数据形状分：charts / mechanical / selection / text / transitions）
├── blocks/         # 一整幕的业务拼装（HookBlock / DataCompareBlock / ExplainBlock / CTABlock）
├── episodes/       # 每期视频的数据 + 编排
├── compositions/   # Remotion Composition 注册（EffectPreviews / Episode）
public/             # 静态素材（SVG / 音频 / 图片 / 字体），用 staticFile() 引用
scripts/            # 批量渲染 & 数据校验脚本
out/                # 渲染产物（gitignore）
```

## 视频规格

- **横屏**：`width={1920}` `height={1080}` `fps={30}`
- 所有 Composition 默认此规格

## Remotion 约束清单（必须遵守）

1. **所有动画由 `useCurrentFrame()` 驱动**
   - ❌ 禁止 CSS `@keyframes`
   - ❌ 禁止 Tailwind `animate-*` 类
   - ❌ 禁止 R3F 的 `useFrame()`

2. **图片用 `<Img>` 组件**（来自 `remotion`），不用原生 `<img>`

3. **`interpolate` 一律加 `extrapolateRight: 'clamp'`**
   - 使用 `src/lib/animation.ts` 封装的统一函数

4. **逐帧局部驱动的机械部件用参数化 React/SVG 组件**，不用位图

5. **静态装饰素材放 `public/`，用 `staticFile()` 引用**

## 模板设计约定

- 每个 `effects/<category>/<Name>/` 必须自带：
  - `schema.ts` — zod schema + TS 类型
  - `demo.ts` — 演示数据，供 `EffectPreviews.tsx` 注册预览 Composition
  - `<Name>.tsx` — 纯参数化组件，不含业务语义
- Composition id 用 **PascalCase**，如 `BarChartRace`、`VehicleSelector`、`Episode001`

## 快速开始

```bash
npm install
npm run studio        # 启动 Remotion Studio 预览
npm run validate      # zod 校验 episodes 数据
npm run render        # 批量渲染
```

## 新增一期视频

1. 复制 `src/episodes/000-template/` → `src/episodes/<NNN>-<slug>/`
2. 填写 `meta.json`（标题、封面帧、抖音文案、话题、总帧数）
3. 在 `data/` 下放对应幕的 JSON 数据
4. 在 `script.tsx` 里用 `<Series>` 编排幕顺序
5. 在 `src/Root.tsx` 注册新 Composition
6. `npm run validate` 检查数据 → `npm run studio` 预览 → `npm run render` 输出
