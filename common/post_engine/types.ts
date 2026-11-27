/**
 * 图文（静态 PNG）数据契约。
 * 真源 = out/post/<期>/scene-XX/script/scene.json；PostRenderer 按 page.type 路由到对应版式（layouts.tsx）。
 * 具体字段含义与可填值见 out/post/CONTRACT.md。
 */

export type Tone = "ink" | "red" | "cyan" | "gray";

/** 一段富文本；c=颜色 tone，b=加粗 */
export interface Run {
  t: string;
  c?: Tone;
  b?: boolean;
}

export interface CoverPage {
  type: "cover";
  kicker: string;
  title: string;
  focus: string;
  subtitle: string;
}

/** TopGear 工业风封面（带底图 + 抖音安全区） */
export interface TopGearCoverPage {
  type: "cover-topgear";
  header: string; // 极小英文页眉
  big: string; // 视觉中心大字（背刺），金属渐变银
  qmark: string; // 同向倾斜竞速红问号
  mid: string; // 身份锚点主体 / 两行模式的第一行
  midLead?: string; // 两行模式第二行的灰色前缀（二代 Hi4-）
  midTail?: string; // 身份锚点竞速红部分（T）
  midAfter?: string; // 身份锚点红后灰字（前瞻）
  midStack?: boolean; // true：mid 独占一行，midLead+midTail+midAfter 作第二行
  subtitle: string; // 核心论点（单行）
  subtitleTail?: string; // 预留：副标题第二行（当前封面不用）
  bg: string; // 底图（staticFile 相对路径）
}

export interface MagazinePage {
  type: "magazine";
  chapter: string;
  /** 段落数组；每段是若干 Run 行内拼接 */
  body: Run[][];
  note?: string;
}

export interface CompareSide {
  label: string;
  desc: string;
  mark: "x" | "check" | "!";
  tone: Tone;
}

export interface ComparisonPage {
  type: "comparison";
  chapter: string;
  dir: "row" | "col";
  left: CompareSide;
  right: CompareSide;
}

export interface DataFocusPage {
  type: "data";
  chapter: string;
  big: string;
  desc: string;
  tone: Tone;
}

export interface EndingPage {
  type: "ending";
  question: string;
  cta: string;
  handle: string;
}

// ── 通用图文模板（画布 + 安全区 + 6x3 网格 + 元素列表）──

/** 每个语义色由深到浅三级 */
export interface ColorScale {
  deep: string;
  mid: string;
  light: string;
}

export type ColorRole = "primary" | "secondary" | "tertiary";
export type ColorLevel = keyof ColorScale; // "deep" | "mid" | "light"

/** 网格坐标：1 基，含起含止 */
export interface GridPos {
  row: number;
  col: number;
}
export interface GridSpan {
  from: GridPos;
  to: GridPos;
}

export interface SafeAreaSpec {
  top: number; // 比例 0-1
  bottom: number;
  left: number;
  right: number;
}

export interface CanvasSpec {
  width: number;
  height: number;
  bg: string; // 纸黄
  safe: SafeAreaSpec;
  grid: { rows: number; cols: number; gutter: number };
}

export interface ColorTokens {
  primary: ColorScale; // 正文色，默认金属灰
  secondary: ColorScale; // 次级色
  tertiary: ColorScale; // 主题色
}

/** 文字样式：字体角色 + 色阶 + 是否加粗/斜体 */
export interface TextEmphasis {
  bold?: boolean;
  italic?: boolean;
}

/** 分段着色：一段文字 + 可选色阶/语义色覆盖（用于问号红、T 红、紫色短语等） */
export interface Segment {
  t: string;
  role?: ColorRole;
  level?: ColorLevel;
  bold?: boolean;
  metal?: boolean; // 金属光泽渐变填充（一级正文默认用它体现「金属光泽灰」）
  bg?: string; // 纯背景高亮色（如 "#FFFFFF"），给这段文字加底色块
}

export interface TitleElement {
  kind: "title";
  content?: string;
  segments?: Segment[];
  span: GridSpan;
  height: number; // 字号（高度）px
  color?: ColorRole;
  level?: ColorLevel;
  emphasis?: TextEmphasis;
  opacity?: number; // 整块不透明度（做层次：主标题最亮=1，越次要越低）
  underline?: boolean; // 整句加下划线
  underlineColor?: string; // 下划线颜色，默认取块主色
  underlineOffset?: number; // 下划线相对基线的偏移（em），调大可落到色块下方
}
export interface SubtitleElement {
  kind: "subtitle";
  content?: string;
  segments?: Segment[]; // 段内 "\n" 触发换行
  span?: GridSpan; // 不填则紧接主标题下方
  height: number;
  color?: ColorRole;
  level?: ColorLevel;
  emphasis?: TextEmphasis;
  opacity?: number;
  underline?: boolean;
  underlineColor?: string;
  underlineOffset?: number;
}
export interface BodyElement {
  kind: "body";
  content?: string;
  segments?: Segment[];
  span?: GridSpan;
  height: number;
  color?: ColorRole;
  level?: ColorLevel;
  emphasis?: TextEmphasis;
  opacity?: number;
  underline?: boolean;
  underlineColor?: string;
  underlineOffset?: number;
}
export interface ImageElement {
  kind: "image";
  src: string; // "asset/…" 或 public 相对路径
  span: GridSpan;
  fit?: "cover" | "contain";
  fullBleed?: boolean; // true：忽略 span，铺满整个画布（作底图层）
  scrim?: boolean; // 作为底图时叠加压暗遮罩，保证文字可读
}
export interface ChartElement {
  kind: "chart";
  span: GridSpan;
  label?: string; // 占位图表说明
}
export interface PageHeaderElement {
  kind: "header";
  content: string;
  tracking?: number; // 字间距（em）
}
export interface PageFooterElement {
  kind: "footer";
  content: string;
}
export interface PageNumberElement {
  kind: "pagenum";
}

/** 技术标注条目：序号 + 数值 + 英文标签（瑞士网格常用的 micro-typography） */
export interface AnnotationItem {
  index?: string; // 小号序号（红），如 "01"
  value?: string; // 主数值（亮银），如 "P2 + P3"
  label: string; // 英文标签（弱化灰、大字距），如 "DUAL MOTOR"
}

/** 底部英文标注条：按列等分排布，顶部一条细线，呼应网格列 */
export interface AnnotationElement {
  kind: "annotation";
  span: GridSpan;
  items: AnnotationItem[];
  size?: number; // 标签字号，默认 theme.annotation.size
  color?: ColorRole; // value 的语义色，默认 primary
  level?: ColorLevel; // value 的色阶，默认 light
}

/** 多列文本框（优点/要点卡片）里的一列 */
export interface FeatureItem {
  index?: string; // 序号（强调色，瑞士网格常用的 01/02/03）
  label?: string; // 英文小标签（弱化灰 + 大字距）
  title: string; // 标题，走次级标题格式（粗体 + 倾斜 + 金属光泽）
  titleSegments?: Segment[]; // 需要逐字着色时覆盖 title
  body: string; // 正文，解释「为什么有这个优点」
  bodySegments?: Segment[];
  value?: string; // 卡片底部的结论词
  valueLabel?: string; // 结论词下方的英文注
}

/**
 * 图片下方的多列说明卡：span 内按列等分（cols=3 且跨满三列时正好对齐网格列）。
 * 卡片顶一条强调色粗线 + 序号/英文标签，中间标题+正文，底部细线 + 结论词撑满卡片高度。
 */
export interface FeatureElement {
  kind: "feature";
  span: GridSpan;
  items: FeatureItem[];
  titleSize?: number; // 默认 theme.feature.titleSize
  bodySize?: number; // 默认 theme.feature.bodySize
  indexSize?: number; // 默认 theme.feature.indexSize
  valueSize?: number; // 默认 theme.feature.valueSize
  pad?: number; // 卡片内边距，默认 theme.feature.pad
  gap?: number; // 列间距，默认取 canvas.grid.gutter
  panel?: boolean; // 半透明托板，默认 true（托板颜色见 theme.overlay.featurePanel）
  accent?: ColorRole; // 序号/顶线颜色，默认 theme.feature.accent
  bodyLevel?: ColorLevel; // 正文色阶，默认 theme.feature.bodyLevel
}

export type TemplateElement =
  | TitleElement
  | SubtitleElement
  | BodyElement
  | ImageElement
  | ChartElement
  | PageHeaderElement
  | PageFooterElement
  | PageNumberElement
  | AnnotationElement
  | FeatureElement;

/**
 * 一页通用模板文档。
 *
 * canvas/colors 都可以省略 —— 省略时用 out/post/theme.json 的 template 段（见 post_engine/theme.ts）。
 * 想整页换底色或只调某一页的安全区，写一个同名的局部字段即可（mergeCanvas/mergeColors 做深合并）。
 */
export interface TemplateDoc {
  type: "template";
  canvas?: Partial<CanvasSpec>;
  colors?: Partial<ColorTokens>;
  elements: TemplateElement[];
  showGrid?: boolean; // 仅调试：叠加安全区/网格参考线（Studio 预览用）
}

export type Page =
  | CoverPage
  | TopGearCoverPage
  | MagazinePage
  | ComparisonPage
  | DataFocusPage
  | EndingPage
  | TemplateDoc;

export interface Deck {
  slug: string;
  title: string;
  format: string;
  pages: Page[];
}
