/**
 * 样式解析层：把 scene.json 里的「颜色/渐变/透明度/背景/装饰线」解析成 CSS。
 * 纯函数，不含 JSX —— 渲染组件在 nodes.tsx，编排（算矩形、分层）在 layouts.tsx。
 *
 * 三层合并顺序（后者覆盖前者）：
 *   theme.presets[style]（含 extends 继承链） → 元素级字段 → run 级字段
 * 所以「元素级写一遍 size，run 里只改颜色」是合法且推荐的写法。
 */

import type { CSSProperties } from "react";
import { metalGradient, overlay, textPresets, type TextPreset } from "./theme";
import type {
  CanvasSpec,
  ColorTokens,
  ColorValue,
  Edges,
  FadeSpec,
  GradientSpec,
  GradientStop,
  ImageElement,
  Rect,
  ShapeData,
  TextElement,
  TextElementFields,
  TextStyleProps,
} from "./types";

/** 语义色引用解析失败时的兜底色（不该发生，仅防 theme.json 写错键名） */
const FALLBACK = "#FF00FF";

// ── 颜色 ──

/** ColorValue → 具体色值；undefined 原样返回（交给上层决定继承） */
export function resolveColor(
  v: ColorValue | undefined,
  colors: ColorTokens,
  fallback?: string,
): string | undefined {
  if (v === undefined || v === null) return fallback;
  if (typeof v === "string") return v;
  const scale = colors[v.role];
  return scale ? (scale[v.level ?? "mid"] ?? fallback) : fallback;
}

export const colorOr = (v: ColorValue | undefined, colors: ColorTokens, fallback: string): string =>
  resolveColor(v, colors, fallback) ?? FALLBACK;

/** 一个 stop 是否已经把位置写进字符串里（"#F4F7FA 0%" 这种） */
const hasInlinePos = (s: unknown): s is string =>
  typeof s === "string" && /\s\d*\.?\d+(%|px|em|deg)\s*$/.test(s.trim());

const pct = (at: number): string => `${at <= 1 ? at * 100 : at}%`;

/** GradientSpec → CSS gradient 函数 */
export function gradientCss(g: GradientSpec | undefined, colors: ColorTokens): string | undefined {
  if (!g?.stops?.length) return undefined;
  const parts = g.stops.map((s: GradientStop, i) => {
    if (hasInlinePos(s)) return (s as string).trim();
    const structured = typeof s === "object" && s !== null && "color" in s;
    const raw = structured ? (s as { color: ColorValue }).color : (s as ColorValue);
    const at = structured ? (s as { at?: number }).at : undefined;
    const c = colorOr(raw, colors, FALLBACK);
    return at === undefined ? c : `${c} ${pct(at)}`;
  });
  return g.kind === "radial"
    ? `radial-gradient(circle at 50% 50%, ${parts.join(", ")})`
    : `linear-gradient(${g.angle ?? 180}deg, ${parts.join(", ")})`;
}

/** theme.metalGradient 当作一个 GradientSpec 用 */
export const metalAsGradient = (): GradientSpec => ({
  kind: "linear",
  angle: metalGradient.angle ?? 180,
  stops: metalGradient.stops,
});

/**
 * 不透明度渐变 → CSS mask。
 * 用 mask 而不是颜色渐变，是因为它对文字、图片、形状、托板一律生效，也不影响已上色的文字。
 */
export function fadeMaskCss(f: FadeSpec | undefined): CSSProperties | undefined {
  if (!f) return undefined;
  const alphas = f.stops?.length ? f.stops : [f.from ?? 1, f.to ?? 0];
  const stops = alphas
    .map((a, i) => {
      const at = alphas.length === 1 ? 0 : (i / (alphas.length - 1)) * 100;
      const alpha = Math.max(0, Math.min(1, a));
      return `rgba(0,0,0,${Number(alpha.toFixed(3))}) ${Number(at.toFixed(2))}%`;
    })
    .join(", ");
  const img =
    f.kind === "radial"
      ? `radial-gradient(circle at 50% 50%, ${stops})`
      : `linear-gradient(${f.angle ?? 180}deg, ${stops})`;
  return {
    WebkitMaskImage: img,
    maskImage: img,
    WebkitMaskRepeat: "no-repeat",
    maskRepeat: "no-repeat",
  };
}

// ── 预设与合并 ──

/** 沿 extends 链合并预设（防环） */
export function resolvePreset(name?: string, seen: Set<string> = new Set()): TextPreset {
  if (!name || seen.has(name)) return {};
  const p = textPresets[name];
  if (!p) return {};
  seen.add(name);
  return p.extends ? { ...resolvePreset(p.extends, seen), ...p } : p;
}

/** 浅合并若干样式层，忽略 undefined 值（这样 run 只写差异不会抹掉预设） */
export function mergeStyle<T extends object>(...layers: (Partial<T> | undefined)[]): T {
  const out: Record<string, unknown> = {};
  for (const layer of layers) {
    if (!layer) continue;
    for (const [k, v] of Object.entries(layer)) if (v !== undefined) out[k] = v;
  }
  return out as T;
}

/** 样式字段白名单：元素/卡片槽位上写这些键 = 文字样式，其余键（type/data/span…）不参与继承 */
const STYLE_KEYS: (keyof TextStyleProps)[] = [
  "style", "font", "size", "weight", "bold", "italic", "skew", "stretchY",
  "tracking", "lineHeight", "align", "textCase", "verticalAlign",
  "color", "gradient", "metal", "stroke", "shadow",
  "opacity", "fade",
  "bg", "bgGradient", "bgRadius", "bgPad",
  "underline", "underlineColor", "underlineThickness", "underlineOffset", "lineThrough", "decorationStyle",
  "rotate",
];

/** 从任意对象里只挑出样式字段，用于「元素级字段 → run 级默认」这一层继承 */
export function pickStyle(src: object): TextStyleProps {
  const out: Record<string, unknown> = {};
  const s = src as Record<string, unknown>;
  for (const k of STYLE_KEYS) if (s[k] !== undefined) out[k] = s[k];
  return out as TextStyleProps;
}

/** Edges（1 / 2 / 4 个值）→ CSS padding 简写 */
export function edgesCss(e: Edges | undefined): string | undefined {
  if (e === undefined) return undefined;
  if (typeof e === "number") return `${e}px`;
  return e.map((n) => `${n}px`).join(" ");
}

// ── 文字 ──

export interface ResolvedText {
  /** 字形样式（字体、字号、颜色/渐变、装饰线、变换、透明度） */
  css: CSSProperties;
  /** 行内底块（bg / bgGradient / 圆角 / 内缩）；没有底块时为 undefined */
  box?: CSSProperties;
  /** 字色走渐变时需要 background-clip:text，此时装饰线颜色不能跟随 transparent 的 color */
  glyphColor: string;
}

/** TextStyleProps → 可直接铺到 <span> 上的 CSS */
export function resolveText(
  st: TextStyleProps,
  colors: ColorTokens,
  canvas: CanvasSpec,
): ResolvedText {
  const css: CSSProperties = {
    fontFamily: st.font ?? canvas.font,
    fontSize: st.size,
    lineHeight: st.lineHeight ?? 1.1,
    whiteSpace: "pre-wrap",
  };
  if (st.weight !== undefined) css.fontWeight = st.weight;
  else if (st.bold !== undefined) css.fontWeight = st.bold ? 900 : 400;
  if (st.tracking !== undefined) css.letterSpacing = `${st.tracking}em`;
  if (st.align) css.textAlign = st.align;
  if (st.textCase === "upper") css.textTransform = "uppercase";
  else if (st.textCase === "lower") css.textTransform = "lowercase";
  if (st.shadow) css.textShadow = st.shadow;
  if (st.stroke) {
    css.WebkitTextStrokeWidth = `${st.stroke.width}px`;
    css.WebkitTextStrokeColor = colorOr(st.stroke.color, colors, FALLBACK);
  }
  if (st.opacity !== undefined) css.opacity = st.opacity;
  Object.assign(css, fadeMaskCss(st.fade) ?? {});

  const skew = st.skew ?? (st.italic ? -8 : undefined);
  const tf: string[] = [];
  if (st.rotate) tf.push(`rotate(${st.rotate}deg)`);
  if (skew) tf.push(`skewX(${skew}deg)`);
  if (st.stretchX !== undefined && st.stretchX !== 1) tf.push(`scaleX(${st.stretchX})`);
  if (st.stretchY && st.stretchY !== 1) tf.push(`scaleY(${st.stretchY})`);
  if (tf.length) {
    css.transform = tf.join(" ");
    css.transformOrigin =
      st.stretchX !== undefined
        ? st.align === "center"
          ? "center top"
          : st.align === "right"
            ? "right top"
            : "left top"
        : "left top";
    css.display = "inline-block";
  }

  const grad = st.metal
    ? gradientCss(st.gradient ?? metalAsGradient(), colors)
    : gradientCss(st.gradient, colors);
  const solid = colorOr(st.color, colors, colorOr({ role: "primary", level: "light" }, colors, FALLBACK));
  let glyphColor = solid;
  if (grad) {
    css.backgroundImage = grad;
    css.WebkitBackgroundClip = "text";
    css.backgroundClip = "text";
    css.WebkitTextFillColor = "transparent";
    css.color = "transparent";
    // 渐变字本身 color 是 transparent，下划线得显式给色，否则看不见
    glyphColor = resolveColor(st.color, colors) ?? solid;
  } else {
    css.color = solid;
  }

  const lines = [st.underline && "underline", st.overline && "overline", st.lineThrough && "line-through"].filter(Boolean);
  if (lines.length) {
    css.textDecorationLine = lines.join(" ") as CSSProperties["textDecorationLine"];
    css.textDecorationColor = resolveColor(st.underlineColor, colors, glyphColor);
    css.textDecorationThickness = `${st.underlineThickness ?? 0.06}em`;
    css.textUnderlineOffset = `${st.underlineOffset ?? 0.14}em`;
    if (st.decorationStyle) css.textDecorationStyle = st.decorationStyle;
  }

  const hasBg = st.bg !== undefined || st.bgGradient !== undefined;
  const box: CSSProperties | undefined = hasBg
    ? {
        backgroundColor: resolveColor(st.bg, colors),
        backgroundImage: gradientCss(st.bgGradient, colors),
        borderRadius: st.bgRadius,
        padding: st.bgPad === undefined ? "0.02em 0.18em" : edgesCss(st.bgPad),
        boxShadow: "none",
        boxDecorationBreak: "clone",
        WebkitBoxDecorationBreak: "clone",
      }
    : undefined;

  return { css, box, glyphColor };
}

// ── 新 text 契约（TextElementFields / 预设引用） ──

const HEX_ONLY = /^[0-9a-fA-F]{3,8}$/;

/** 契约里的颜色是「不带 # 的十六进制」，补齐 #；#fff / rgba() 这类已带前缀的原样透传 */
export function hexColor(v: string | undefined): string | undefined {
  if (!v) return undefined;
  return HEX_ONLY.test(v) ? `#${v}` : v;
}

/** 「思源黑粗 / 思源黑体」这类叫法统一落到字体门实际加载的 Noto Sans SC */
export function fontFamilyOf(font: string | undefined, fallback: string): string {
  if (!font) return fallback;
  if (/思源|Noto|Source Han/i.test(font) && /黑|Sans/i.test(font)) return "'Noto Sans SC'";
  return font;
}

export interface ContractTextStyle {
  style: TextStyleProps;
  /** 字宽/字高（契约 ratio）；渲染层据此做 scaleX */
  ratio: number;
  subscript?: "UP" | "DN";
}

/**
 * 新 text 元素 → TextStyleProps。
 * 有 style 时从预设起步，只覆盖写了的新契约字段；没写 style 时按契约把字段填全。
 */
export function contractTextStyle(el: TextElement): ContractTextStyle {
  const f = el as Partial<TextElementFields> & { style?: string };
  const base = f.style ? resolvePreset(f.style) : {};
  const over: TextStyleProps = {};

  if (f.font !== undefined) over.font = fontFamilyOf(f.font, base.font ?? "");
  if (f.size !== undefined) over.size = f.size;
  if (f.bold !== undefined) over.bold = f.bold;
  if (f.italic !== undefined) over.italic = f.italic;
  if (f.horizonAlign !== undefined) over.align = f.horizonAlign;
  if (f.verticalAligh !== undefined) {
    over.verticalAlign = f.verticalAligh === "center" ? "middle" : f.verticalAligh;
  }
  if (f.line !== undefined) {
    over.underline = f.line === "LOW";
    over.overline = f.line === "UPP";
    over.lineThrough = f.line === "DEL";
  }
  if (f.colorA !== undefined || f.colorB !== undefined) {
    const a = hexColor(f.colorA);
    const b = hexColor(f.colorB) ?? a;
    if (a && b && a.toLowerCase() === b.toLowerCase()) {
      over.color = a;
      // 预设里 metal:true 会盖过纯色，这里显式关掉才能真的填成纯色
      over.metal = false;
    } else if (a && b) over.gradient = { angle: 180 - (f.colorAngle ?? 0), stops: [a, b] };
  }
  if (f.transpA !== undefined || f.transpB !== undefined) {
    const a = f.transpA ?? 1;
    const b = f.transpB ?? a;
    if (a !== 1 || b !== 1) over.fade = { angle: 180 - (f.transpAngle ?? 0), from: a, to: b };
  }
  if (f.highlight !== undefined) over.bg = hexColor(f.highlight);
  if (f.outline !== undefined) {
    const size = f.size ?? base.size ?? 40;
    over.stroke = { color: hexColor(f.outline) ?? "#FFFFFF", width: Math.max(2, Math.round(size * 0.035)) };
  }

  const ratio = f.ratio ?? base.stretchX ?? 1;
  if (ratio !== 1) over.stretchX = ratio;

  return { style: mergeStyle<TextStyleProps>(base, over), ratio, subscript: f.subscript };
}

// ── 形状 ──

/** ShapeData → 一个绝对定位块需要的 CSS（含圆角、描边、三角裁切） */
export function resolveShape(
  shape: string,
  data: ShapeData,
  rect: Rect,
  colors: ColorTokens,
  canvas: CanvasSpec,
): { style: CSSProperties; clipPath?: string } {
  const fill = resolveColor(data.fill, colors);
  const grad = gradientCss(data.gradient, colors);
  const style: CSSProperties = {
    position: "absolute",
    left: rect.x,
    top: rect.y,
    width: rect.w,
    height: rect.h,
    backgroundColor: grad ? undefined : fill,
    backgroundImage: grad,
    opacity: data.opacity,
  };
  Object.assign(style, fadeMaskCss(data.fade) ?? {});
  if (data.stroke) {
    style.border = `${data.stroke.width}px solid ${colorOr(data.stroke.color, colors, FALLBACK)}`;
    style.boxSizing = "border-box";
  }

  switch (shape) {
    case "circle":
      style.borderRadius = "50%";
      break;
    case "ellipse":
      style.borderRadius = "50%";
      if (data.stroke) style.transform = undefined;
      break;
    case "rect":
      style.borderRadius = typeof data.radius === "number" ? `${data.radius}px` : edgesCss(data.radius);
      break;
    case "triangle": {
      const d = data.direction ?? "up";
      const clip = {
        up: "polygon(50% 0%, 100% 100%, 0% 100%)",
        down: "polygon(0% 0%, 100% 0%, 50% 100%)",
        left: "polygon(0% 50%, 100% 0%, 100% 100%)",
        right: "polygon(0% 0%, 100% 50%, 0% 100%)",
      }[d];
      style.clipPath = clip;
      break;
    }
    case "line": {
      const angle = data.angle ?? 0;
      const thickness = data.thickness ?? data.stroke?.width ?? 4;
      style.height = thickness;
      style.width = rect.w;
      style.top = rect.y + rect.h / 2 - thickness / 2;
      style.backgroundColor = grad ? undefined : colorOr(data.fill, colors, canvas.bg);
      style.backgroundImage = grad;
      style.border = undefined;
      style.transform = `rotate(${angle}deg)`;
      style.transformOrigin = "center";
      break;
    }
    case "ring": {
      style.borderRadius = "50%";
      style.backgroundColor = undefined;
      style.backgroundImage = undefined;
      style.border = `${data.thickness ?? data.stroke?.width ?? 4}px solid ${colorOr(
        data.stroke?.color ?? data.fill,
        colors,
        FALLBACK,
      )}`;
      style.boxSizing = "border-box";
      break;
    }
    default:
      break;
  }
  return { style };
}

// ── 图片 ──

const FIT_MAP: Record<string, string> = {
  cover: "cover",
  contain: "contain",
  fill: "100% 100%",
  none: "auto",
};

export interface ResolvedImage {
  /** 承载矩形（圆角、旋转、整体透明度、mask 渐隐） */
  frame: CSSProperties;
  /** 贴图层（background-image + fit + position） */
  layer: CSSProperties;
  /** 四边羽化的遮罩块，自上、右、下、左 */
  feathers: CSSProperties[];
  scrim?: string;
}

/**
 * 图片用 div 的 background 而不是 <Img>：这样 fit 的四种语义、平铺、四边羽化
 * 都能在同一个盒子里表达，且羽化直接叠渐变色块，不依赖 mask-composite 的浏览器兼容。
 */
export function resolveImage(
  el: ImageElement,
  rect: Rect,
  url: string,
  colors: ColorTokens,
  canvas: CanvasSpec,
): ResolvedImage {
  const fit = el.fit ?? "cover";
  const layer: CSSProperties = {
    position: "absolute",
    inset: 0,
    backgroundImage: `url("${url}")`,
    backgroundRepeat: fit === "tile" ? "repeat" : "no-repeat",
    backgroundSize: fit === "tile" ? `${Math.round(rect.w * (el.tileScale ?? 0.5))}px auto` : FIT_MAP[fit] ?? "cover",
    backgroundPosition: el.position ?? "center",
  };

  const frame: CSSProperties = {
    position: "absolute",
    left: rect.x,
    top: rect.y,
    width: rect.w,
    height: rect.h,
    overflow: "hidden",
    borderRadius: el.radius,
    opacity: el.opacity,
    transform: [el.rotate && `rotate(${el.rotate}deg)`, el.scale && el.scale !== 1 && `scale(${el.scale})`]
      .filter(Boolean)
      .join(" "),
  };
  Object.assign(frame, fadeMaskCss(el.fade) ?? {});

  const f = typeof el.feather === "number" ? { top: el.feather, right: el.feather, bottom: el.feather, left: el.feather } : el.feather;
  const feathers: CSSProperties[] = [];
  if (f) {
    const c = resolveColor(el.featherColor, colors, canvas.bg) ?? canvas.bg;
    // 每条边一块渐变色带：从 featherColor 淡出到完全透明，压住图片的那条边。
    // 不用 mask 是因为四边要同时羽化，而多段 mask 的合成方式在 Chromium 上不好控。
    const edge = (px: number | undefined, side: "top" | "right" | "bottom" | "left") => {
      if (!px) return;
      const axis = side === "top" || side === "bottom";
      // CSS 角度指向「颜色渐变的终点方向」：180deg = 自上而下，所以顶边要实色起头就写 180
      const angle = side === "top" ? 180 : side === "right" ? 270 : side === "bottom" ? 0 : 90;
      feathers.push({
        position: "absolute",
        [side]: 0,
        ...(axis ? { left: 0, right: 0, height: px } : { top: 0, bottom: 0, width: px }),
        background: `linear-gradient(${angle}deg, ${c} 0%, ${withAlpha(c, 0)} 100%)`,
      });
    };
    edge(f.top, "top");
    edge(f.right, "right");
    edge(f.bottom, "bottom");
    edge(f.left, "left");
  }

  const scrim = el.scrim ? (typeof el.scrim === "string" ? el.scrim : overlay.scrim) : undefined;
  return { frame, layer, feathers, scrim };
}

/** "#15181D" / "rgba(...)" → 同色但 alpha=0 的 rgba，给羽化渐变收尾用 */
export function withAlpha(color: string, alpha: number): string {
  const c = color.trim();
  if (c.startsWith("#")) {
    const hex = c.slice(1);
    const full = hex.length === 3 ? hex.split("").map((h) => h + h).join("") : hex.slice(0, 6);
    const n = parseInt(full, 16);
    return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
  }
  const m = c.match(/rgba?\(([^)]+)\)/);
  if (m) {
    const parts = m[1].split(",").map((p) => p.trim());
    return `rgba(${parts[0]}, ${parts[1]}, ${parts[2]}, ${alpha})`;
  }
  return c;
}
