/**
 * 图文版式组件库（电子杂志风 · 静态 PNG）。
 * 全部数据驱动：传入 deck 的 Page 即出图；统一走 PageFrame（网格/页码/细线/左滑引导）。
 *
 * ⚠️ Remotion 约束：字体依赖 lib/fonts.loadCjkFont（在 compositions/PostPage 里 delayRender 等待）。
 */

import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { MAG, MAG_FONT, MAG_TYPE, POST_GRID } from "./postTheme";
import { annotationTheme, chrome, featureTheme, mergeCanvas, mergeColors, overlay, templateCanvas, templateColors, textTheme } from "./theme";
import { gridMetrics, gridRect, resolveColor, safeRect, segmentColor, METALLIC_TEXT, TEMPLATE_FONT, textStyle, type Rect } from "./templateTheme";
import type {
  CanvasSpec,
  CompareSide,
  ColorLevel,
  ColorRole,
  ColorTokens,
  ComparisonPage,
  CoverPage,
  DataFocusPage,
  EndingPage,
  MagazinePage,
  Page,
  Run,
  Segment,
  TemplateDoc,
  TemplateElement,
  Tone,
  TopGearCoverPage,
} from "./types";

const toneColor = (t?: Tone): string =>
  t === "red" ? MAG.red : t === "cyan" ? MAG.cyan : t === "gray" ? MAG.gray : MAG.ink;

// TopGear 工业风封面专用配色（竞速红 / 机械青）
const TG = {
  white: "#FFFFFF",
  red: "#E60012",
  cyan: "#00A3C4",
  gray: "#888888",
  purple: "#9A6FD0", // 图片紫色氛围灯
} as const;

// ── 页框：页眉(章节标签+页码) / 内容 / 页脚细线 / 右侧「左滑 ➜」──
export const PageFrame: React.FC<{
  pageNumber: number;
  totalPages: number;
  chapter?: string;
  showSwipeHint?: boolean;
  children: React.ReactNode;
}> = ({ pageNumber, totalPages, chapter, showSwipeHint = true, children }) => (
  <AbsoluteFill
    style={{
      background: MAG.bg,
      fontFamily: MAG_FONT,
      color: MAG.ink,
      boxSizing: "border-box",
      overflow: "hidden",
    }}
  >
    <div
      style={{
        position: "absolute",
        top: POST_GRID.marginY,
        left: POST_GRID.marginX,
        right: POST_GRID.marginX,
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
        <div style={{ width: 34, height: 6, background: MAG.cyan }} />
        <span
          style={{
            fontSize: MAG_TYPE.label,
            fontWeight: 700,
            letterSpacing: "0.08em",
            color: MAG.ink,
          }}
        >
          {chapter ?? ""}
        </span>
      </div>
      <span
        style={{
          fontSize: MAG_TYPE.micro,
          fontWeight: 700,
          color: MAG.gray,
          letterSpacing: "0.1em",
        }}
      >
        {String(pageNumber).padStart(2, "0")} / {String(totalPages).padStart(2, "0")}
      </span>
    </div>

    <div
      style={{
        position: "absolute",
        top: POST_GRID.marginY + 80,
        left: POST_GRID.marginX,
        right: POST_GRID.marginX,
        bottom: POST_GRID.marginY + 50,
        boxSizing: "border-box",
      }}
    >
      {children}
    </div>

    <div
      style={{
        position: "absolute",
        bottom: POST_GRID.marginY,
        left: POST_GRID.marginX,
        width: 120,
        height: 3,
        background: MAG.line,
      }}
    />
    {showSwipeHint && (
      <div
        style={{
          position: "absolute",
          bottom: POST_GRID.marginY - 6,
          right: POST_GRID.marginX,
          display: "flex",
          alignItems: "center",
          gap: 10,
          color: MAG.gray,
          fontSize: MAG_TYPE.label,
          fontWeight: 700,
        }}
      >
        <span>左滑</span>
        <span style={{ color: MAG.cyan, fontSize: MAG_TYPE.subtitle, lineHeight: 1 }}>➜</span>
      </div>
    )}
  </AbsoluteFill>
);

const RichText: React.FC<{ runs: Run[]; size: number; weight?: number; lh?: number }> = ({
  runs,
  size,
  weight = 700,
  lh = 1.5,
}) => (
  <span style={{ fontSize: size, lineHeight: lh }}>
    {runs.map((r, i) => (
      <span key={i} style={{ color: toneColor(r.c), fontWeight: r.b ? 900 : weight }}>
        {r.t}
      </span>
    ))}
  </span>
);

// ── 1. 封面（大字报 + 斜向纹理占位）──
export const CoverLayout: React.FC<{ page: CoverPage; pageNo: number; total: number }> = ({
  page,
  pageNo,
  total,
}) => (
  <AbsoluteFill
    style={{
      background: MAG.bg,
      fontFamily: MAG_FONT,
      color: MAG.ink,
      boxSizing: "border-box",
      padding: `${POST_GRID.marginY}px ${POST_GRID.marginX}px`,
      overflow: "hidden",
    }}
  >
    <div
      style={{
        position: "absolute",
        inset: 0,
        background: `repeating-linear-gradient(135deg, ${MAG.stripe} 0 2px, transparent 2px 48px)`,
      }}
    />
    <div style={{ position: "relative", display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
      <span style={{ fontSize: MAG_TYPE.label, fontWeight: 700, letterSpacing: "0.14em" }}>{page.kicker}</span>
      <span style={{ fontSize: MAG_TYPE.micro, fontWeight: 700, color: MAG.gray, letterSpacing: "0.18em" }}>
        ELECTRONIC MAGAZINE
      </span>
    </div>

    <div style={{ position: "relative", marginTop: 150, transform: "rotate(-4deg)" }}>
      <div style={{ fontSize: MAG_TYPE.title, fontWeight: 900, lineHeight: 1.15 }}>{page.title}</div>
    </div>

    <div style={{ position: "absolute", top: "42%", left: POST_GRID.marginX, right: POST_GRID.marginX }}>
      <div
        style={{
          fontSize: MAG_TYPE.focus,
          fontWeight: 900,
          lineHeight: 0.95,
          letterSpacing: "-0.02em",
          color: MAG.cyan,
          textShadow: "0 8px 0 rgba(10,17,30,0.08)",
        }}
      >
        {page.focus}
      </div>
    </div>

    <div
      style={{
        position: "absolute",
        bottom: POST_GRID.marginY + 30,
        left: POST_GRID.marginX,
        right: POST_GRID.marginX,
      }}
    >
      <div style={{ width: 96, height: 8, background: MAG.red, marginBottom: 24 }} />
      <div style={{ fontSize: MAG_TYPE.subtitle, fontWeight: 900, color: MAG.red, lineHeight: 1.2 }}>
        {page.subtitle}
      </div>
      <div style={{ position: "absolute", bottom: 0, right: 0, fontSize: MAG_TYPE.micro, color: MAG.gray, fontWeight: 700 }}>
        {String(pageNo).padStart(2, "0")} / {String(total).padStart(2, "0")}
      </div>
    </div>
  </AbsoluteFill>
);

// ── 2. 纯文本 / 金句页 ──
export const MagazineTextLayout: React.FC<{ page: MagazinePage; pageNo: number; total: number }> = ({
  page,
  pageNo,
  total,
}) => (
  <PageFrame pageNumber={pageNo} totalPages={total} chapter={page.chapter}>
    <div style={{ height: "100%", display: "flex", flexDirection: "column", justifyContent: "center" }}>
      <div style={{ fontSize: 200, lineHeight: 0.5, height: 84, color: MAG.cyan, fontWeight: 900 }}>“</div>
      {page.body.map((para, i) => (
        <div key={i} style={{ marginTop: i ? 34 : 8 }}>
          <RichText runs={para} size={MAG_TYPE.subtitle} />
        </div>
      ))}
      {page.note && (
        <div style={{ marginTop: 64, fontSize: MAG_TYPE.label, color: MAG.gray, fontWeight: 700 }}>{page.note}</div>
      )}
    </div>
  </PageFrame>
);

// ── 3. 对比 / 优劣势页 ──
const Mark: React.FC<{ mark: CompareSide["mark"]; tone: Tone }> = ({ mark, tone }) => {
  const c = toneColor(tone);
  const sym = mark === "check" ? "✓" : mark === "x" ? "✕" : "!";
  return (
    <div
      style={{
        width: 104,
        height: 104,
        borderRadius: 52,
        border: `6px solid ${c}`,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        color: c,
        fontSize: 60,
        fontWeight: 900,
        flexShrink: 0,
      }}
    >
      {sym}
    </div>
  );
};

const bgForTone = (tone: Tone): string =>
  tone === "red"
    ? "rgba(255,77,79,0.07)"
    : tone === "cyan"
      ? "rgba(0,212,255,0.09)"
      : "rgba(10,17,30,0.04)";

const Side: React.FC<{ s: CompareSide }> = ({ s }) => (
  <div
    style={{
      flex: 1,
      display: "flex",
      flexDirection: "column",
      gap: 24,
      padding: 40,
      boxSizing: "border-box",
      justifyContent: "center",
      background: bgForTone(s.tone),
      borderLeft: `10px solid ${toneColor(s.tone)}`,
    }}
  >
    <Mark mark={s.mark} tone={s.tone} />
    <div style={{ fontSize: MAG_TYPE.subtitle, fontWeight: 900, color: toneColor(s.tone), lineHeight: 1.15 }}>
      {s.label}
    </div>
    <div style={{ fontSize: MAG_TYPE.body, fontWeight: 400, color: MAG.ink, lineHeight: 1.5 }}>{s.desc}</div>
  </div>
);

export const ComparisonLayout: React.FC<{ page: ComparisonPage; pageNo: number; total: number }> = ({
  page,
  pageNo,
  total,
}) => (
  <PageFrame pageNumber={pageNo} totalPages={total} chapter={page.chapter}>
    <div
      style={{
        height: "100%",
        display: "flex",
        flexDirection: page.dir === "col" ? "column" : "row",
        gap: 26,
        alignItems: "stretch",
        justifyContent: "center",
      }}
    >
      <Side s={page.left} />
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div
          style={{
            width: 66,
            height: 66,
            borderRadius: 33,
            background: MAG.ink,
            color: MAG.bg,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 26,
            fontWeight: 900,
          }}
        >
          {page.dir === "col" ? "↓" : "VS"}
        </div>
      </div>
      <Side s={page.right} />
    </div>
  </PageFrame>
);

// ── 4. 数据 / 参数页 ──
export const DataFocusLayout: React.FC<{ page: DataFocusPage; pageNo: number; total: number }> = ({
  page,
  pageNo,
  total,
}) => (
  <PageFrame pageNumber={pageNo} totalPages={total} chapter={page.chapter}>
    <div
      style={{
        height: "100%",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        position: "relative",
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          opacity: 0.05,
          fontSize: 460,
          fontWeight: 900,
          color: MAG.ink,
          letterSpacing: "-0.04em",
        }}
      >
        Hi4-T
      </div>
      <div
        style={{
          position: "relative",
          fontSize: MAG_TYPE.data,
          fontWeight: 900,
          color: toneColor(page.tone),
          lineHeight: 1,
          letterSpacing: "-0.02em",
          textAlign: "center",
        }}
      >
        {page.big}
      </div>
      <div style={{ width: 120, height: 6, background: toneColor(page.tone), margin: "48px 0" }} />
      <div
        style={{
          position: "relative",
          fontSize: MAG_TYPE.body,
          fontWeight: 400,
          color: MAG.ink,
          lineHeight: 1.5,
          textAlign: "center",
          maxWidth: 840,
        }}
      >
        {page.desc}
      </div>
    </div>
  </PageFrame>
);

// ── 5. 结尾互动页 ──
export const EndingLayout: React.FC<{ page: EndingPage; pageNo: number; total: number }> = ({ page }) => (
  <AbsoluteFill
    style={{
      background: MAG.bg,
      fontFamily: MAG_FONT,
      color: MAG.ink,
      boxSizing: "border-box",
      padding: `${POST_GRID.marginY}px ${POST_GRID.marginX}px`,
      display: "flex",
      flexDirection: "column",
      justifyContent: "center",
      overflow: "hidden",
    }}
  >
    <div style={{ fontSize: MAG_TYPE.label, fontWeight: 700, letterSpacing: "0.14em", color: MAG.gray }}>
      INTERACTION · 说说你的看法
    </div>
    <div style={{ marginTop: 40, fontSize: MAG_TYPE.title, fontWeight: 900, lineHeight: 1.25 }}>{page.question}</div>
    <div style={{ marginTop: 72 }}>
      <div
        style={{
          display: "inline-block",
          padding: "18px 40px",
          background: MAG.red,
          color: "#FFFFFF",
          borderRadius: 100,
          fontSize: MAG_TYPE.subtitle,
          fontWeight: 900,
        }}
      >
        {page.cta}
      </div>
    </div>
    <div
      style={{
        position: "absolute",
        bottom: POST_GRID.marginY,
        left: POST_GRID.marginX,
        display: "flex",
        alignItems: "center",
        gap: 18,
      }}
    >
      <div style={{ width: 48, height: 48, borderRadius: 24, background: MAG.ink }} />
      <div style={{ fontSize: MAG_TYPE.body, fontWeight: 700 }}>{page.handle}</div>
    </div>
  </AbsoluteFill>
);

// ── 6. TopGear 工业风封面（底图 + 抖音安全区）──
export const TopGearCoverLayout: React.FC<{ page: TopGearCoverPage; pageNo: number; total: number }> = ({
  page,
}) => {
  const SAFE_TOP = 240; // 顶部安全区（加大）
  const SAFE_BOTTOM = 380; // 底部安全区（加大，避开更多 UI 遮罩）
  const padX = 100; // 左右安全区（加大）
  return (
    <AbsoluteFill style={{ background: "#08090C", fontFamily: MAG_FONT, overflow: "hidden" }}>
      {/* 底图（压暗动力总成） */}
      <Img
        src={staticFile(page.bg)}
        style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }}
      />
      {/* 顶部压暗遮罩：页眉 + 大字对比 */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "linear-gradient(180deg, rgba(6,7,11,0.85) 0%, rgba(6,7,11,0.35) 30%, rgba(6,7,11,0) 52%)",
        }}
      />
      {/* 底部压暗遮罩：副标题避开亮地面 */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: "linear-gradient(0deg, rgba(6,7,11,0.9) 0%, rgba(6,7,11,0.4) 22%, rgba(6,7,11,0) 44%)",
        }}
      />

      {/* 页眉：极小英文页眉（贴加大后的顶部安全区边缘，无页码） */}
      <div
        style={{
          position: "absolute",
          top: SAFE_TOP,
          left: padX,
          right: padX,
          display: "flex",
          justifyContent: "flex-start",
          alignItems: "center",
        }}
      >
        <span
          style={{
            fontSize: 24,
            fontWeight: 700,
            letterSpacing: "0.5em",
            color: TG.gray,
            textTransform: "uppercase",
          }}
        >
          {page.header}
        </span>
      </div>

      {/* 视觉中心：（金属渐变银，斜体8°，自上而下渐透明但底部保留较高不透明度，避免下缘显示不全）+ 同向倾斜竞速红问号 */}
      <div style={{ position: "absolute", top: 300, left: padX, display: "flex", alignItems: "baseline", gap: 6 }}>
        <span
          style={{
            fontSize: 285,
            fontWeight: 900,
            lineHeight: 0.9,
            letterSpacing: "-0.02em",
            transform: "skewX(-8deg) scaleY(1.12)",
            transformOrigin: "left top",
            backgroundImage:
              "linear-gradient(180deg, #F2F5F7 0%, #D2D8DE 38%, #A8AEB6 68%, rgba(150,156,164,0.82) 100%)",
            WebkitBackgroundClip: "text",
            backgroundClip: "text",
            WebkitTextFillColor: "transparent",
            color: "transparent",
            filter: "drop-shadow(0 6px 26px rgba(0,0,0,0.6))",
          }}
        >
          {page.big}
        </span>
        <span
          style={{
            fontSize: 195,
            fontWeight: 900,
            color: TG.red,
            lineHeight: 0.9,
            transform: "skewX(-8deg)",
            textShadow: "0 4px 28px rgba(0,0,0,0.55)",
          }}
        >
          {page.qmark}
        </span>
      </div>

      {/* 身份锚点：贴近背刺下方。两行模式（midStack）：第一行 mid，第二行 midLead + 竞速红 midTail + midAfter */}
      <div
        style={{
          position: "absolute",
          top: 630,
          left: padX + 60,
          display: "flex",
          flexDirection: page.midStack ? "column" : "row",
          alignItems: page.midStack ? "flex-start" : "baseline",
          gap: page.midStack ? 10 : 14,
        }}
      >
        {page.midStack ? (
          <>
            <div
              style={{
                fontSize: 84,
                fontWeight: 700,
                color: TG.gray,
                letterSpacing: "0.02em",
                transform: "skewX(-8deg)",
                textShadow: "0 3px 20px rgba(0,0,0,0.7)",
              }}
            >
              {page.mid}
            </div>
            <div style={{ display: "flex", alignItems: "baseline", gap: 12 }}>
              <span
                style={{
                  fontSize: 84,
                  fontWeight: 700,
                  color: TG.gray,
                  letterSpacing: "0.02em",
                  transform: "skewX(-8deg)",
                  textShadow: "0 3px 20px rgba(0,0,0,0.7)",
                }}
              >
                {page.midLead}
              </span>
              {page.midTail ? (
                <span
                  style={{
                    fontSize: 84,
                    fontWeight: 700,
                    color: TG.red,
                    letterSpacing: "0.02em",
                    transform: "skewX(-8deg)",
                    textShadow: "0 3px 20px rgba(0,0,0,0.7)",
                  }}
                >
                  {page.midTail}
                </span>
              ) : null}
              {page.midAfter ? (
                <span
                  style={{
                    fontSize: 84,
                    fontWeight: 700,
                    color: TG.gray,
                    letterSpacing: "0.02em",
                    transform: "skewX(-8deg)",
                    textShadow: "0 3px 20px rgba(0,0,0,0.7)",
                  }}
                >
                  {page.midAfter}
                </span>
              ) : null}
            </div>
          </>
        ) : (
          <>
            <span
              style={{
                fontSize: 100,
                fontWeight: 700,
                color: TG.gray,
                letterSpacing: "0.02em",
                transform: "skewX(-8deg)",
                textShadow: "0 3px 20px rgba(0,0,0,0.6)",
              }}
            >
              {page.mid}
            </span>
            {page.midTail ? (
              <span
                style={{
                  fontSize: 100,
                  fontWeight: 700,
                  color: TG.red,
                  letterSpacing: "0.02em",
                  transform: "skewX(-8deg)",
                  textShadow: "0 3px 20px rgba(0,0,0,0.6)",
                }}
              >
                {page.midTail}
              </span>
            ) : null}
            {page.midAfter ? (
              <span
                style={{
                  fontSize: 100,
                  fontWeight: 700,
                  color: TG.gray,
                  letterSpacing: "0.02em",
                  transform: "skewX(-8deg)",
                  textShadow: "0 3px 20px rgba(0,0,0,0.6)",
                }}
              >
                {page.midAfter}
              </span>
            ) : null}
          </>
        )}
      </div>

      {/* 核心论点：思源黑粗单行，纯白右下45°投影（无辉光）；下方竞速红实线 */}
      <div style={{ position: "absolute", bottom: SAFE_BOTTOM, left: padX, right: padX }}>
        <div
          style={{
            fontFamily: MAG_FONT,
            fontSize: 52,
            fontWeight: 700,
            color: TG.white,
            lineHeight: 1.2,
            textShadow: "12px 12px 0 rgba(255,255,255,0.5)",
          }}
        >
          {page.subtitle}
        </div>
        <div style={{ width: 360, height: 2, background: TG.red, marginTop: 18 }} />
      </div>
    </AbsoluteFill>
  );
};

// ── 7. 通用图文模板（画布 + 安全区 + 6x3 网格 + 元素列表）──
//
// 这一版式是「数据驱动 + 配置驱动」两层：
//   配置（out/post/theme.json）= 画布尺寸、安全区比例、网格行列、配色、各类元素的默认字号；
//   数据（scene.json）        = 这一页放哪些元素、各占哪个网格跨度、文字内容与分段着色。
// 想全局调一处 → theme.json；想只调这一页 → 在元素上写同名可选字段（下面所有 `el.xxx ?? theme` 就是这个意思）。

// 调试用参考线：安全区边框 + 网格线
const GridOverlay: React.FC<{ canvas: CanvasSpec }> = ({ canvas }) => {
  const sr = safeRect(canvas);
  const m = gridMetrics(canvas);
  const v = Array.from({ length: canvas.grid.cols - 1 }, (_, i) => sr.x + (i + 1) * (m.cellW + m.gutter) - m.gutter / 2);
  const h = Array.from({ length: canvas.grid.rows - 1 }, (_, i) => sr.y + (i + 1) * (m.cellH + m.gutter) - m.gutter / 2);
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={{ position: "absolute", left: sr.x, top: sr.y, width: sr.w, height: sr.h, border: "2px dashed rgba(0,163,196,0.55)" }} />
      {v.map((x, i) => (
        <div key={`v${i}`} style={{ position: "absolute", left: x, top: sr.y, width: 1, height: sr.h, background: "rgba(255,255,255,0.16)" }} />
      ))}
      {h.map((y, i) => (
        <div key={`h${i}`} style={{ position: "absolute", left: sr.x, top: y, width: sr.w, height: 1, background: "rgba(255,255,255,0.16)" }} />
      ))}
    </AbsoluteFill>
  );
};

type TextEl = Extract<TemplateElement, { kind: "title" | "subtitle" | "body" }>;
type FeatureEl = Extract<TemplateElement, { kind: "feature" }>;

/** 分段着色：段内可覆盖语义色/色阶/字重，metal 走金属渐变，bg 走纯色高亮块 */
const buildSegments = (
  segments: Segment[] | undefined,
  fallback: React.ReactNode,
  colors: ColorTokens,
  baseRole?: ColorRole,
  baseLevel?: ColorLevel,
): React.ReactNode =>
  segments?.length
    ? segments.map((seg, k) => {
        const st: React.CSSProperties = seg.metal
          ? { ...METALLIC_TEXT }
          : { color: segmentColor(colors, seg, baseRole, baseLevel) };
        if (seg.bold !== undefined) st.fontWeight = seg.bold ? 900 : 400;
        if (seg.bg) {
          st.backgroundColor = seg.bg;
          st.padding = "0.02em 0.18em";
          st.borderRadius = "3px";
          st.boxDecorationBreak = "clone";
          st.WebkitBoxDecorationBreak = "clone";
        }
        return (
          <span key={k} style={st}>
            {seg.t}
          </span>
        );
      })
    : fallback;

export const TemplateLayout: React.FC<{ page: TemplateDoc; pageNo: number; total: number }> = ({
  page,
  pageNo,
  total,
}) => {
  // canvas/colors 缺省走 out/post/theme.json；写了就按字段覆盖（深合并，可只改 bg 或只改 safe）
  const canvas = mergeCanvas(templateCanvas, page.canvas);
  const colors = mergeColors(templateColors, page.colors);
  const m = gridMetrics(canvas);
  const sr = safeRect(canvas);
  const topInset = canvas.height * canvas.safe.top;
  const botInset = canvas.height * canvas.safe.bottom;
  // 页眉/页码/页脚都落在安全区外的空白带：位置 = 内缩距离 × bandFactor − 外挪量
  const bandTop = Math.round(topInset * chrome.bandFactor - chrome.bandNudgeTop);
  const bandBottom = Math.round(botInset * chrome.bandFactor - chrome.bandNudgeBottom);

  // 预排：带 span 的元素用网格；无 span 的 subtitle/body 从上一个文本块下方流式排布
  let contentBottom = sr.y;
  const rects: Rect[] = page.elements.map((el) => {
    if (el.kind === "title") {
      const r = gridRect(el.span, m);
      contentBottom = Math.max(contentBottom, r.y + r.h);
      return r;
    }
    if (
      el.kind === "image" ||
      el.kind === "chart" ||
      el.kind === "annotation" ||
      el.kind === "feature"
    ) {
      return gridRect(el.span, m);
    }
    if (el.kind === "subtitle" || el.kind === "body") {
      if (el.span) {
        const r = gridRect(el.span, m);
        contentBottom = Math.max(contentBottom, r.y + r.h);
        return r;
      }
      const g = canvas.grid.gutter;
      // 无 span 时按「几行字」估高：正文 3 行、标题类 2.3 行（theme.text 可调）
      const h = el.kind === "body" ? el.height * textTheme.flowBodyRows : el.height * textTheme.flowHeadingRows;
      const r = { x: sr.x, y: contentBottom + g, w: sr.w, h };
      contentBottom = r.y + r.h;
      return r;
    }
    return { x: 0, y: 0, w: 0, h: 0 };
  });

  // L0 底图（全出血 / 网格）+ 压暗遮罩
  const renderImage = (el: Extract<TemplateElement, { kind: "image" }>, i: number): React.ReactNode => {
    const r = el.fullBleed ? { x: 0, y: 0, w: canvas.width, h: canvas.height } : rects[i];
    return (
      <React.Fragment key={i}>
        <div style={{ position: "absolute", left: r.x, top: r.y, width: r.w, height: r.h, overflow: "hidden" }}>
          <Img src={staticFile(el.src)} style={{ width: "100%", height: "100%", objectFit: el.fit ?? "cover" }} />
        </div>
        {el.scrim && (
          <div
            style={{
              position: "absolute",
              left: r.x,
              top: r.y,
              width: r.w,
              height: r.h,
              background: overlay.scrim,
            }}
          />
        )}
      </React.Fragment>
    );
  };

  // L1 图表占位
  const renderChart = (el: Extract<TemplateElement, { kind: "chart" }>, i: number): React.ReactNode => {
    const r = rects[i];
    return (
      <div
        key={i}
        style={{
          position: "absolute",
          left: r.x,
          top: r.y,
          width: r.w,
          height: r.h,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          border: `2px dashed ${colors.secondary.mid}`,
          color: colors.secondary.light,
          fontSize: 40,
        }}
      >
        {el.label ?? "图表占位"}
      </div>
    );
  };

  // L2 文本块（标题/副标题/正文）：支持分段着色（segments）；斜体整块 skewX
  const renderText = (el: TextEl, i: number): React.ReactNode => {
    const r = rects[i];
    const baseColor = resolveColor(colors, el.color, el.level);
    const bold = el.kind === "body" ? el.emphasis?.bold ?? false : el.emphasis?.bold ?? true;
    const italic = el.emphasis?.italic ?? el.kind !== "body";
    const inner: React.ReactNode = buildSegments(
      el.segments,
      el.content,
      colors,
      el.color,
      el.level,
    );
    const txt = textStyle({
      size: el.height,
      color: baseColor,
      bold,
      italic,
      lineHeight: el.kind === "body" ? textTheme.bodyLineHeight : textTheme.headingLineHeight,
      opacity: el.opacity,
    });
    if (el.underline) {
      txt.textDecorationLine = "underline";
      txt.textDecorationColor = el.underlineColor ?? baseColor;
      txt.textDecorationThickness = "0.06em";
      txt.textUnderlineOffset = `${el.underlineOffset ?? 0.14}em`;
    }
    return (
      <div
        key={i}
        style={{
          position: "absolute",
          left: r.x,
          top: r.y,
          width: r.w,
          height: r.h,
          display: "flex",
          alignItems: el.kind === "body" ? "flex-start" : "center",
          overflow: "visible",
        }}
      >
        <div style={txt}>{inner}</div>
      </div>
    );
  };

  // L2.5 底部英文标注条：按列等分、顶部细线，序号红 / 数值亮银 / 英文标签弱化灰
  const renderAnnotation = (
    el: Extract<TemplateElement, { kind: "annotation" }>,
    i: number,
  ): React.ReactNode => {
    const r = rects[i];
    const labelSize = el.size ?? annotationTheme.size;
    const valueSize = Math.round(labelSize * annotationTheme.valueRatio);
    const indexSize = Math.round(labelSize * annotationTheme.indexRatio);
    const valueColor = resolveColor(colors, el.color ?? "primary", el.level ?? "light");
    const labelColor = resolveColor(colors, "primary", "mid");
    const indexColor = resolveColor(colors, "secondary", "mid");
    return (
      <React.Fragment key={i}>
        {/* 底部压暗托版：自上方渐入的深色带，保证 micro-typography 在亮底图上也清晰 */}
        <div
          style={{
            position: "absolute",
            left: r.x,
            top: r.y - annotationTheme.captionExtend,
            width: r.w,
            height: r.h + annotationTheme.captionExtend,
            background: overlay.annotationBand,
          }}
        />
        <div
          style={{
            position: "absolute",
            left: r.x,
            top: r.y,
            width: r.w,
            height: r.h,
            display: "flex",
            alignItems: "flex-end",
            gap: canvas.grid.gutter,
            borderTop: `1px solid ${overlay.rule}`,
            paddingBottom: Math.round(labelSize * 0.5),
          }}
        >
          {el.items.map((it, k) => (
            <div
              key={k}
              style={{
                flex: 1,
                display: "flex",
                flexDirection: "column",
                gap: Math.round(labelSize * 0.3),
              }}
            >
              {it.index && (
                <div style={textStyle({ size: indexSize, color: indexColor, bold: true, tracking: 0.18 })}>
                  {it.index}
                </div>
              )}
              {it.value && (
                <div style={textStyle({ size: valueSize, color: valueColor, bold: true, tracking: 0.02 })}>
                  {it.value}
                </div>
              )}
              <div style={textStyle({ size: labelSize, color: labelColor, bold: false, tracking: 0.22 })}>
                {it.label}
              </div>
            </div>
          ))}
        </div>
      </React.Fragment>
    );
  };

  // L2.8 多列说明卡：列等分对齐网格，顶部强调色粗线 + 序号/英文标签，
  // 标题沿用次级标题格式（粗体 + skewX 倾斜 + 金属光泽），正文解释原因，底部撑出结论词。
  const renderFeature = (el: FeatureEl, i: number): React.ReactNode => {
    const r = rects[i];
    const F = featureTheme;
    const pad = el.pad ?? F.pad;
    const gap = el.gap ?? canvas.grid.gutter;
    const titleSize = el.titleSize ?? F.titleSize;
    const bodySize = el.bodySize ?? F.bodySize;
    const indexSize = el.indexSize ?? F.indexSize;
    const valueSize = el.valueSize ?? F.valueSize;
    const microSize = Math.round(indexSize * F.microRatio); // 英文小标签比序号再小一档
    const accent = resolveColor(colors, el.accent ?? F.accent, "mid");
    const light = resolveColor(colors, "primary", "light");
    const mid = resolveColor(colors, "primary", "mid");
    const bodyColor = resolveColor(colors, "primary", el.bodyLevel ?? F.bodyLevel);
    const hairline = `1px solid ${overlay.hairline}`;
    return (
      <div
        key={i}
        style={{
          position: "absolute",
          left: r.x,
          top: r.y,
          width: r.w,
          height: r.h,
          display: "flex",
          alignItems: "stretch",
          gap,
        }}
      >
        {el.items.map((it, k) => (
          <div
            key={k}
            style={{
              flex: 1,
              minWidth: 0,
              boxSizing: "border-box",
              display: "flex",
              flexDirection: "column",
              padding: `${pad}px ${pad}px ${Math.round(pad * 0.85)}px`,
              borderTop: `5px solid ${accent}`,
              background: (el.panel ?? true) ? overlay.featurePanel : undefined,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
              {it.index && (
                <span
                  style={textStyle({
                    size: indexSize,
                    color: accent,
                    bold: true,
                    italic: false,
                    tracking: 0.14,
                  })}
                >
                  {it.index}
                </span>
              )}
              {it.label && (
                <span
                  style={{
                    ...textStyle({ size: microSize, color: mid, bold: true, italic: false, tracking: 0.2 }),
                    textAlign: "right",
                  }}
                >
                  {it.label}
                </span>
              )}
            </div>

            <div
              style={{
                marginTop: Math.round(pad * 0.9),
                ...textStyle({ size: titleSize, color: light, bold: true, italic: true, lineHeight: F.titleLineHeight }),
              }}
            >
              {it.titleSegments?.length
                ? buildSegments(it.titleSegments, null, colors, el.accent, "light")
                : (
                  <span style={METALLIC_TEXT}>{it.title}</span>
                )}
            </div>

            <div style={{ marginTop: Math.round(pad * 0.7), height: 1, background: overlay.rule }} />

            <div
              style={{
                ...textStyle({
                  size: bodySize,
                  color: bodyColor,
                  bold: false,
                  italic: false,
                  lineHeight: F.bodyLineHeight,
                }),
                marginTop: Math.round(pad * 0.8),
              }}
            >
              {buildSegments(it.bodySegments, it.body, colors, "primary", el.bodyLevel ?? F.bodyLevel)}
            </div>

            <div style={{ flex: 1 }} />

            {(it.value || it.valueLabel) && (
              <div>
                <div style={{ borderTop: hairline, marginBottom: Math.round(pad * 0.7) }} />
                {it.value && (
                  <div style={textStyle({ size: valueSize, color: light, bold: true, italic: true, lineHeight: 1 })}>
                    {it.value}
                  </div>
                )}
                {it.valueLabel && (
                  <div
                    style={{
                      marginTop: 12,
                      ...textStyle({ size: microSize, color: mid, bold: true, italic: false, tracking: 0.22 }),
                    }}
                  >
                    {it.valueLabel}
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    );
  };

  // L3 页眉 / 页脚 / 页码：落在安全区外的页边空白带，避免压住网格首行
  const renderChrome = (el: TemplateElement, i: number): React.ReactNode => {
    switch (el.kind) {
      case "header":
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: sr.x,
              top: bandTop,
              ...textStyle({ size: chrome.headerSize, color: resolveColor(colors, "primary", chrome.headerLevel), bold: true, italic: false, tracking: el.tracking ?? chrome.headerTracking }),
            }}
          >
            {el.content}
          </div>
        );
      case "footer":
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              right: sr.x,
              bottom: bandBottom,
              ...textStyle({ size: chrome.footerSize, color: resolveColor(colors, "primary", chrome.footerLevel), bold: false, italic: false }),
            }}
          >
            {el.content}
          </div>
        );
      case "pagenum":
        if (pageNo <= 1) return null; // 首页不标页码
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              right: sr.x,
              top: bandTop,
              ...textStyle({ size: chrome.pageNumSize, color: resolveColor(colors, "primary", chrome.headerLevel), bold: true, italic: false }),
            }}
          >
            {String(pageNo).padStart(2, "0")} / {String(total).padStart(2, "0")}
          </div>
        );
      default:
        return null;
    }
  };

  const isText = (el: TemplateElement): el is TextEl =>
    el.kind === "title" || el.kind === "subtitle" || el.kind === "body";

  return (
    <AbsoluteFill style={{ background: canvas.bg, fontFamily: TEMPLATE_FONT }}>
      {page.elements.map((el, i) => (el.kind === "image" ? renderImage(el, i) : null))}
      {page.elements.map((el, i) => (el.kind === "chart" ? renderChart(el, i) : null))}
      {page.elements.map((el, i) => (isText(el) ? renderText(el, i) : null))}
      {page.elements.map((el, i) => (el.kind === "annotation" ? renderAnnotation(el, i) : null))}
      {page.elements.map((el, i) => (el.kind === "feature" ? renderFeature(el, i) : null))}
      {page.elements.map((el, i) =>
        el.kind === "header" || el.kind === "footer" || el.kind === "pagenum" ? renderChrome(el, i) : null,
      )}
      {page.showGrid && <GridOverlay canvas={canvas} />}
    </AbsoluteFill>
  );
};

// ── 路由 ──
export const PostRenderer: React.FC<{ page: Page; pageNo: number; total: number }> = ({ page, pageNo, total }) => {
  switch (page.type) {
    case "cover":
      return <CoverLayout page={page} pageNo={pageNo} total={total} />;
    case "magazine":
      return <MagazineTextLayout page={page} pageNo={pageNo} total={total} />;
    case "comparison":
      return <ComparisonLayout page={page} pageNo={pageNo} total={total} />;
    case "data":
      return <DataFocusLayout page={page} pageNo={pageNo} total={total} />;
    case "ending":
      return <EndingLayout page={page} pageNo={pageNo} total={total} />;
    case "cover-topgear":
      return <TopGearCoverLayout page={page} pageNo={pageNo} total={total} />;
    case "template":
      return <TemplateLayout page={page} pageNo={pageNo} total={total} />;
    default:
      return <AbsoluteFill style={{ background: MAG.bg }} />;
  }
};
