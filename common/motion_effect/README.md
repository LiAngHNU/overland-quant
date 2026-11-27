# common/motion_effect/ —— 动效单元库

一个动效 = 一个自包含目录，**不含任何业务语义**（不知道「悍马」「Hi4-T」是什么），只认参数。

```
motion_effect/
  charts/       LineChart · PieChart        # 数据可视化
  metrics/      DimensionLine · AngleArc    # 尺寸线 / 角度弧（技术标注）
  selection/    ItemSelector                # 3D 循环选择器（改装件挑选/配置对比）
  text/         ChapterTitle                # 章节标题
  mechanical/   （空，待放逐帧机械部件）
  transitions/  （空，待放转场件）
```

## 每个动效的固定四件套

```
<分类>/<名字>/
  <名字>.tsx    # 纯参数化组件：props 进、像素出，动画全靠 useCurrentFrame()
  schema.ts     # zod schema + TS 类型 + DEFAULTS + calcTotalFrames()
  demo.ts       # 演示数据（Studio 预览和 Root 注册时长都来自它）
  index.ts      # 对外导出
```

新增一个动效：
1. 照上面四件套建目录、写组件；颜色字号从 `common/lib/theme.ts` 引（真源 `out/video/theme.json`）。
2. 在 [../../src/compositions/EffectPreviews.tsx](../../src/compositions/EffectPreviews.tsx) 加一个预览壳。
3. 在 [../../src/Root.tsx](../../src/Root.tsx) 第 1 区块挂号 `<Composition id="…" durationInFrames="{demo 帧数}"/>`。
4. `npm run studio` 点开这个 id，右侧 Props 面板直接调参。

## ⚠️ Remotion 硬约束（写动效前记住）

- 禁止 CSS `@keyframes` / `transition` / `animate-*` 类；一切随帧计算。
- `<Img>` 而不是 `<img>`；`staticFile()` 路径相对 `common/assets/`。
- `interpolate` 一律 `extrapolateRight: "clamp"`（用 `common/lib/animation.ts` 的封装就不会漏）。
- 逐帧几何（车轮、连杆）用参数化 SVG/React，不要用位图糊。
