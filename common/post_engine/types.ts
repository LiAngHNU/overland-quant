/**
 * 图文元素（静态 PNG）数据结构 —— 真源 = out/post/<期>/scene-XX/script/scene.json。
 *
 * 模型只有一层：一页 = 若干「元素」，每个元素写成
 *
 *   { "type": "text" | "image" | "shape" | "chart" | "card" | "leader" | "chrome",
 *     "span": { "from": { "row": 1, "col": 1 }, "to": { "row": 1, "col": 3 } },
 *     "data": ... }
 *
 * 文本不再分 title / subtitle / body / feature 这些「种类」—— 全是 type:"text"，
 * 差别只在样式。位置写 position 四元组（网格倍数）、叠放写 level（越小越靠上）、内容写一整段字符串；
 * 样式可以整段引用预设名（"style": "title"），也可以省略 style 逐字段写满
 * （字体、字高、宽高比、粗体、斜体、对齐、线条、高亮、描边、角标、字色渐变、透明度渐变…）。
 * 预设表在 out/post/theme.json → presets；卡片配方在同文件 → cards，实现在 common/post_engine/cards。
 *
 * 约定：凡省略的字段都走 theme.json 默认；想只改这一页 → 在元素上写同名字段即可。
 * 例外是 text：除 style / highlight / outline / subscript 外，不写 style 时字段均必填。
 * 字段语义与示例见 out/post/CONTRACT.md。
 */

// ══════════════════════════ 0. 通用值 ══════════════════════════

/** 绝对像素矩形（px，相对画布左上角）。JSON 里一般写 span，只有手抠位置时才直接写 rect */
export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** 网格坐标：1 基；小数 = 沿轴线性外插，用于贴着别的元素对位 */
export interface GridPos {
  row: number;
  col: number;
}
/** 网格跨度：含起含止，可以只占一格（from==to）也可以跨多格 */
export interface GridSpan {
  from: GridPos;
  to: GridPos;
}

/** 定位：span（网格，推荐）与 rect（像素，逃生舱）二选一；z 决定同一层内的叠放次序（大的在上，text 用 level，越小越在上） */
export interface Placement {
  span?: GridSpan;
  rect?: Rect;
  z?: number;
}

/** 每个语义色由深到浅三级 */
export interface ColorScale {
  deep: string;
  mid: string;
  light: string;
}
export type ColorRole = "primary" | "secondary" | "tertiary";
export type ColorLevel = keyof ColorScale;
export interface ColorTokens {
  primary: ColorScale; // 正文：金属灰（light 最亮，深底最易读）
  secondary: ColorScale; // 强调：竞速红
  tertiary: ColorScale; // 氛围：紫
}

/** 颜色写法：直接色值，或语义引用（推荐后者，全局换肤只改 theme.json） */
export type ColorValue = string | { role: ColorRole; level?: ColorLevel };

/** 渐变的一档：可只写颜色（等距分布），也可写 { color, at } 定位 */
export type GradientStop = ColorValue | { color: ColorValue; at?: number };

/**
 * 渐变：文字填充色、背景填充色、形状填充都用它。
 * angle 用 CSS 角度（0deg 指向正上方，180deg 自上而下），只有 linear 生效。
 */
export interface GradientSpec {
  kind?: "linear" | "radial"; // 默认 linear
  angle?: number; // 默认 180（上→下）
  stops: GradientStop[]; // 至少两档
}

/**
 * 不透明度渐变：从 from 过渡到 to（或用 stops 自定义多段）。
 * 实现为 CSS mask，所以文字、图片、形状都能用，不影响颜色本身。
 */
export interface FadeSpec {
  kind?: "linear" | "radial"; // 默认 linear
  angle?: number; // 默认 180（顶部为 from）
  from?: number; // 默认 1
  to?: number; // 默认 0
  stops?: number[]; // 给了就覆盖 from/to，等距分布
}

/** 四边数值（px）：写一个数 = 四边相同 */
export type Edges = number | [number, number] | [number, number, number, number];

// ══════════════════════════ 1. 文本样式 ══════════════════════════

/**
 * 一段文字的完整样式。元素级写一遍 = 整块默认，run 级同名字段 = 局部覆盖。
 * 全部可省略，省略即取 theme.presets[style] 的值，再兜底 theme 的正文预设。
 * 现供 theme.presets / card 槽位 / chrome / run 使用；type:"text" 元素本身走 TextElementFields。
 */
export interface TextStyleProps {
  /** 预设名（theme.presets 的键）；写在 run 上会整组继承该预设再被同段其它字段覆盖 */
  style?: string;

  // ── 字体 ──
  font?: string; // 字体族；省略 = theme.canvas.font（思源黑体）
  size?: number; // 字号 px
  weight?: number; // 100-900；写了就覆盖 bold
  bold?: boolean; // true=900 false=400
  italic?: boolean; // 合成斜体（skewX），中文不假斜体时靠它
  skew?: number; // skewX 角度，负值向右倾；省略时 italic 默认 -8
  stretchX?: number; // 横向拉伸倍数（scaleX），1=不变形；新 text 契约的 ratio 映射到这里
  stretchY?: number; // 纵向拉伸倍数（scaleY），1=不变形
  tracking?: number; // 字间距（em）
  lineHeight?: number; // 行距倍数
  align?: "left" | "center" | "right" | "justify"; // 块内水平对齐；justify = 两侧对齐（末行默认不拉伸）
  textCase?: "normal" | "upper" | "lower"; // 大小写转换
  verticalAlign?: "top" | "middle" | "bottom"; // 块在自己矩形里的垂直对齐

  // ── 字体颜色 ──
  color?: ColorValue;
  /** 字色渐变：替代 color，走 background-clip:text；给了它就忽略 color */
  gradient?: GradientSpec;
  /** 快捷开关：用 theme.metalGradient 的金属光泽银（等价于 gradient 填那组 stops） */
  metal?: boolean;
  /** 描边（-webkit-text-stroke），做「空心字/亮边字」 */
  stroke?: { color: ColorValue; width: number };
  /** CSS text-shadow 原样透传，如 "0 6px 26px rgba(0,0,0,.6)" */
  shadow?: string;

  // ── 透明度 ──
  opacity?: number; // 0-1
  /** 透明度渐变（mask）：让大字下缘自然淡出 */
  fade?: FadeSpec;

  // ── 背景填充 ──
  /** 背景纯色（"混色版答案" 那种高亮底块） */
  bg?: ColorValue;
  /** 背景渐变：给了就覆盖 bg */
  bgGradient?: GradientSpec;
  bgRadius?: number; // px
  bgPad?: Edges; // 底块内缩；省略 = "0.02em 0.18em"（贴着字的高亮块）

  // ── 装饰线 ──
  underline?: boolean;
  underlineColor?: ColorValue; // 省略 = 跟随字色
  underlineThickness?: number; // em，默认 0.06
  underlineOffset?: number; // em，默认 0.14；调大可落到背景块下方
  overline?: boolean; // 上划线（新契约 line:"UPP"）
  lineThrough?: boolean;
  decorationStyle?: "solid" | "dashed" | "dotted";

  // ── 变换 ──
  rotate?: number; // 整段旋转（deg）
}

/** 一个文本 run = 样式 + 内容；"\n" 在 text 里就是换行 */
export interface TextRun extends TextStyleProps {
  text: string;
}

// ══════════════════════════ 2. 元素 ══════════════════════════

/** 6 位十六进制色值，不带 `#`，如 `"FFFFFF"` */
export type HexColor = string;

/** 水平对齐（horizonAlign）：left 靠左 / right 靠右 / center 居中 / justify 两侧对齐 */
export type HorizonAlign = "left" | "right" | "center" | "justify";
/** 垂直对齐（verticalAligh）：top 靠上 / bottom 靠下 / center 居中 */
export type VerticalAlign = "top" | "bottom" | "center";
/** 线条（line）：LOW 下划线 / UPP 上划线 / DEL 删除线 / "" 无线 */
export type LineKind = "LOW" | "UPP" | "DEL" | "";
/** 角标（subscript）：UP 上角标 / DN 下角标；省略 = 常规字体 */
export type SubscriptKind = "UP" | "DN";

/**
 * 位置 = `[锚点行, 锚点列, 高, 宽]`，四值都是**网格倍数**（示例 `1.0x` 的 `x` 只是「几格」的记法，JSON 里写数字）。
 * 锚点 `(r, c)` 指「把文本左上角放在第 r 行第 c 格的**右下角**」，再从那里向右下撑 `宽` 列 × `高` 行：
 * `[1, 1, 5, 2]` → 左上角在 (1,1) 右下角、右下角在 (6,3) 左上角。
 * 四个数都可以写负值或小数，便于贴着别的元素精确调整位置。
 */
export type TextPosition = [row: number, col: number, height: number, width: number];

/**
 * text 元素的样式字段（逐字段写法）。
 * 角度都不走 CSS 约定：`0°` = 由上到下、`90°` = 由左到右，解析层换算成 CSS 角度时用 `180 − 本值`。
 */
export interface TextElementFields {
  /** 与 TextPresetRef 互斥：写了逐字段就不需要 style，写了 style 就走预设分支 */
  style?: never;
  /** 字体，如 `"思源黑粗"` */
  font: string;
  /** 字号，用字高像素描述，如 `420` = 字高 420px */
  size: number;
  /** 宽高比 = 字宽 / 字高，如 `0.8`；相对字体自然宽以字形横向缩放达成 */
  ratio: number;
  /** true = 加粗 */
  bold: boolean;
  /** true = 斜体（合成倾斜，不是伪斜字体） */
  italic: boolean;
  horizonAlign: HorizonAlign;
  verticalAligh: VerticalAlign;
  line: LineKind;
  /** 渐变色角度：0° 上下填充（字色由上到下 a→b）、90° 左右填充（由左到右 a→b），以此类推 */
  colorAngle: number;
  colorA: HexColor;
  /** 与 colorA 一致时字色相当于纯色 */
  colorB: HexColor;
  /** 透明度角度：0° 字色透明度由上到下 a→b、90° 由左到右 a→b，以此类推 */
  transpAngle: number;
  /** 0-1 */
  transpA: number;
  /** 与 transpA 一致时相当于同一透明度 */
  transpB: number;
  /** 高亮（背景色），如 `"FFFFFF"`；省略 = 不填写该字段 = 无高亮 */
  highlight?: HexColor;
  /** 描边色，如 `"FFFFFF"`；省略 = 不填写该字段 = 无描边 */
  outline?: HexColor;
  subscript?: SubscriptKind;
}

/** 预设写法：写了 style 就无需逐字段填，其余字段只作局部覆盖 */
export type TextPresetRef = { style: string } & Partial<Omit<TextElementFields, "style">>;

/**
 * 文本块：一块文字 = 一套样式，整块内不再分段变色（要分段就拆成多个元素）。
 * 位置与层级走 `position` / `level`（不再用 span / z），内容是一整段字符串。
 * 样式二选一：写 `style` 引用 theme.presets 的预设（title / subtitle / header / footer / page / numbers …），
 * 或省略 `style` 把 TextElementFields 填全；两者都写了时元素字段覆盖预设。
 */
export type TextElement = {
  type: "text";
  /** 层级：数字越小越靠上，如层级 0 的元素遮挡层级 1 的元素 */
  level: number;
  /** 内容文本，如 `"下一代 Hi4T 要来了？"`；`\n` = 换行 */
  data: string;
  position: TextPosition;
  /** 逃生舱：写了 rect（绝对像素）或 span（旧的 from/to 对象）就忽略 position */
  rect?: Rect;
  span?: GridSpan;
} & (TextElementFields | TextPresetRef);

export type ImageFit =
  | "cover" // 铺满并裁掉溢出（默认）
  | "contain" // 完整缩放，留白
  | "fill" // 拉伸变形填满
  | "none" // 原始尺寸居中，裁掉溢出
  | "tile"; // 平铺

/** 四边羽化（px）：分上、右、下、左各自渐隐 */
export interface EdgeFade {
  top?: number;
  right?: number;
  bottom?: number;
  left?: number;
}

export interface ImageElement extends Placement {
  type: "image";
  /** "asset/xxx.png"（相对 scene 目录）或已落地到静态目录的相对路径 */
  data: string;
  fit?: ImageFit;
  position?: string; // object-position / background-position，默认 center
  tileScale?: number; // fit:"tile" 时一张占格宽的比例，默认 0.5
  /** true = 忽略 span，铺满整个画布（作底图） */
  fullBleed?: boolean;
  radius?: number; // 圆角 px
  opacity?: number;
  fade?: FadeSpec; // 整图透明度渐变
  /** 边缘羽化：一个数 = 四边相同；也可分边写 */
  feather?: number | EdgeFade;
  /** 羽化渐入的颜色，默认画布底色 canvas.bg */
  featherColor?: ColorValue;
  /** true = 用 theme.overlay.scrim 压暗（底图保证文字可读）；也可自己写渐变 */
  scrim?: boolean | string;
  rotate?: number;
  scale?: number;
}

export type ShapeKind = "rect" | "circle" | "ellipse" | "triangle" | "line" | "ring";

/** 几何形状样式：颜色/透明度的玩法和文本一致（含渐变与透明度渐变） */
export interface ShapeData {
  fill?: ColorValue;
  gradient?: GradientSpec;
  opacity?: number;
  fade?: FadeSpec;
  stroke?: { color: ColorValue; width: number };
  /** rect 专用：圆角（px 或四角数组） */
  radius?: number | Edges;
  /** line 专用：角度（deg，0=水平）与粗细（px，省略取 stroke.width 或 4） */
  angle?: number;
  thickness?: number;
  /** triangle / ring 朝向 */
  direction?: "up" | "down" | "left" | "right";
}

export interface ShapeElement extends Placement {
  type: "shape";
  shape: ShapeKind;
  data?: ShapeData;
}

/**
 * 图表：先占位（虚线框 + 说明），各类图表的设置项后面再定。
 * 想留个素材位直接放图，用 type:"image" 更省事。
 */
export interface ChartElement extends Placement {
  type: "chart";
  kind?: "placeholder" | "bar" | "line" | "pie"; // 目前只实现 placeholder
  label?: string;
  data?: unknown;
}

/** 一条引线：起止点都写在 JSON 里，方便逐页微调 */
export interface LeaderLine {
  from: GridPos;
  to: GridPos;
  /** 直角折线走法："h"=先横后竖（多条线共用一条水平母线），"v"=先竖后横 */
  via?: "h" | "v";
  /** 端点圆点画在哪一头 */
  dot?: "none" | "start" | "end" | "both";
  width?: number;
  color?: ColorValue;
  dashed?: boolean;
  opacity?: number;
}

/**
 * 引线层：整幅 SVG 铺满画布，只画线不占网格；端点用网格坐标，
 * 好对着别的元素 span 的边角对齐。
 */
export interface LeaderElement {
  type: "leader";
  /** 整层默认样式，逐条线再覆盖 */
  via?: "h" | "v";
  dot?: "none" | "start" | "end" | "both";
  width?: number;
  color?: ColorValue;
  dashed?: boolean;
  opacity?: number;
  data: LeaderLine[];
}

/** 卡片里的一格：键 = 预设声明的槽位名，值 = 文本（字符串 = 单段，数组 = 富文本分段） */
export interface CardItem {
  index?: string | TextRun[];
  label?: string | TextRun[];
  title?: string | TextRun[];
  body?: string | TextRun[];
  value?: string | TextRun[];
  valueLabel?: string | TextRun[];
  /** 本卡的槽位样式覆盖（键 = 槽位名） */
  slotStyle?: Record<string, TextStyleProps>;
  /** 本卡自己的托板/顶线颜色覆盖 */
  panel?: ColorValue | false;
  accent?: ColorValue;
  /** 预设自定义槽位 */
  [extra: string]: unknown;
}

/**
 * 卡片组：预设配方（common/post_engine/cards）把每张卡展开成 shape + text 基础元素，
 * 并按调用处的 span 自适应大小 —— 复用一份配方时只改 span 和文案。
 */
export interface CardElement extends Placement {
  type: "card";
  /** 预设名，默认 theme.cards 的第一项（feature-column） */
  preset?: string;
  data: CardItem[];
  /** 列数，省略 = 卡片条数（等分 span 宽度） */
  cols?: number;
  gap?: number; // 列间距，省略取 canvas.grid.gutter
  pad?: number; // 卡内边距，省略取预设值
  /** 全局槽位样式覆盖，如 { "title": { "size": 72 } } */
  slotStyle?: Record<string, TextStyleProps>;
  panel?: ColorValue | false;
  accent?: ColorValue;
}

/** 页眉/页脚/页码：贴在居中可视框（9:15）的角上，位置由 theme.chrome.slots 决定 */
export type ChromeSlot = "header" | "pagenum" | "footer" | "tagline" | (string & {});

export interface ChromeElement extends TextStyleProps {
  type: "chrome";
  slot: ChromeSlot;
  /** 省略时：pagenum 自动填页码，其余为空白 */
  data?: string | TextRun[];
}

export type TemplateElement =
  | TextElement
  | ImageElement
  | ShapeElement
  | ChartElement
  | CardElement
  | LeaderElement
  | ChromeElement;

export interface SafeAreaSpec {
  top: number; // 比例 0-1
  bottom: number;
  left: number;
  right: number;
}

export interface CanvasSpec {
  width: number;
  height: number;
  bg: string; // 纸黄/墨黑，也是羽化默认渐入色
  font: string; // 默认字体族
  safe: SafeAreaSpec;
  grid: { rows: number; cols: number; gutter: number };
}

/** 居中可视框（小红书全屏图不裁切区）：比例 + 四角文字到框边的距离（px） */
export interface ChromeFrameSpec {
  ratioW: number;
  ratioH: number;
  insetX: number;
  insetY: number;
}

/**
 * 一页图文。
 *
 * canvas/colors 可省略 —— 省略时用 out/post/theme.json 的默认值（深合并，可只改 bg 或只改 safe）。
 * showGrid / showMargin 是调试开关：前者画安全区+网格，后者画 9:15 可视框与页边距。
 */
export interface TemplateDoc {
  type: "template";
  canvas?: Partial<CanvasSpec>;
  colors?: Partial<ColorTokens>;
  elements: TemplateElement[];
  showGrid?: boolean;
  showMargin?: boolean;
}
