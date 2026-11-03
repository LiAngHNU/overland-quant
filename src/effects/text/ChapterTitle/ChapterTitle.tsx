/**
 * ChapterTitle — 章节名称过渡动效组件。
 *
 * ⚠️ 修复说明：
 * 1. 时间轴改为：依次展示，每次停留 -> 平滑滚动 -> 停留
 * 2. 选择框改为纯镂空边框（无实心背景遮挡文字）
 * 3. 修复列表居中排布逻辑
 */

import React from "react";
import { useCurrentFrame, interpolate, Easing, AbsoluteFill } from "remotion";
import type { ChapterTitleProps, ChapterItem } from "./schema";

export const ChapterTitle: React.FC<ChapterTitleProps> = ({
  chapters,
  holdDuration = 60,
  transitionDuration = 30,
  frameWidth = 1200,
  frameHeight = 280,
  chapterHeight = 240,
}) => {
  const frame = useCurrentFrame();

  // ── 1. 核心动画：计算当前在时间轴上的连续偏移 (physicalOffset) ──
  // 0 表示第一章居中，1 表示第二章居中，0.5 表示滚动到一半
  let physicalOffset = 0;
  let timeAccumulator = 0;

  for (let i = 0; i < chapters.length; i++) {
    // 停留阶段
    if (frame < timeAccumulator + holdDuration) {
      physicalOffset = i;
      break;
    }
    timeAccumulator += holdDuration;

    // 滚动阶段（最后一章无需滚动）
    if (i < chapters.length - 1) {
      if (frame < timeAccumulator + transitionDuration) {
        const progress = (frame - timeAccumulator) / transitionDuration;
        // 使用 Easing.inOut 实现平滑的加速起步、减速停止
        const eased = interpolate(progress, [0, 1], [0, 1], {
          easing: Easing.inOut(Easing.cubic),
          extrapolateRight: "clamp",
        });
        physicalOffset = i + eased;
        break;
      }
      timeAccumulator += transitionDuration;
    } else {
      physicalOffset = i;
    }
  }

  // ── 2. 样式定义 ──
  const appleGradient =
    "linear-gradient(135deg, #667eea 0%, #764ba2 50%, #f093fb 100%)";

  // 金属质感选择框（纯镂空描边，不遮挡背景）
  const frameStyle: React.CSSProperties = {
    position: "absolute",
    left: "50%",
    top: "50%",
    transform: "translate(-50%, -50%)",
    width: frameWidth,
    height: frameHeight,
    borderRadius: frameHeight / 2, // 胶囊形
    // 纯边框，无实心背景
    border: "4px solid transparent",
    backgroundImage: `linear-gradient(#000, #000), linear-gradient(135deg, #4a4a4a 0%, #a0a0a0 50%, #2b2b2b 100%)`,
    backgroundOrigin: "border-box",
    backgroundClip: "content-box, border-box",
    // 多重阴影模拟金属厚度与发光
    boxShadow: `
      inset 0 0 20px rgba(0,0,0,0.8),
      0 0 30px rgba(102, 126, 234, 0.3),
      0 0 60px rgba(118, 75, 162, 0.2)
    `,
    zIndex: 5,
  };

  return (
    <AbsoluteFill style={{ backgroundColor: "#000000", overflow: "hidden" }}>
      {/* ── 3. 章节列表 ── */}
      <div
        style={{
          position: "absolute",
          left: "50%",
          top: "50%",
          width: "100%",
          height: "100%",
          transform: "translate(-50%, -50%)",
          zIndex: 10,
        }}
      >
        {chapters.map((chapter, i) => {
          const signedOffset = i - physicalOffset;
          const absOffset = Math.abs(signedOffset);

          // 距离中心越远，透明度越低、模糊度越高、缩放越小
          const opacity = interpolate(absOffset, [0, 1, 1.5], [1, 0.3, 0], {
            extrapolateRight: "clamp",
          });
          const scale = interpolate(absOffset, [0, 1], [1, 0.85], {
            extrapolateRight: "clamp",
          });
          const blur = interpolate(absOffset, [0, 1], [0, 8], {
            extrapolateRight: "clamp",
          });

          // 计算垂直位移
          const translateY = signedOffset * chapterHeight;

          return (
            <div
              key={`chapter-${i}`}
              style={{
                position: "absolute",
                left: "50%",
                top: "50%",
                transform: `translate(-50%, -50%) translateY(${translateY}px) scale(${scale})`,
                opacity,
                filter: `blur(${blur}px)`,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                width: "100%",
              }}
            >
              {/* 第一行：Part + 主标题 */}
              <div
                style={{
                  fontSize: 96,
                  fontWeight: 900,
                  fontFamily: "system-ui, sans-serif",
                  background: appleGradient,
                  WebkitBackgroundClip: "text",
                  WebkitTextFillColor: "transparent",
                  textShadow:
                    "0 0 40px rgba(102, 126, 234, 0.4), 0 0 80px rgba(118, 75, 162, 0.2)",
                  letterSpacing: "0.08em",
                  textAlign: "center",
                  whiteSpace: "nowrap",
                  display: "flex",
                  alignItems: "center",
                }}
              >
                <span>{chapter.part}</span>
                <span style={{ margin: "0 32px", color: "#fff" }}>·</span>
                <span>{chapter.title}</span>
              </div>

              {/* 第二行：子标题 */}
              <div
                style={{
                  fontSize: 48,
                  fontWeight: 700,
                  fontFamily: "system-ui, sans-serif",
                  color: "#FFFFFF",
                  textShadow: "0 4px 20px rgba(0, 0, 0, 0.8)",
                  letterSpacing: "0.04em",
                  marginTop: 24,
                  textAlign: "center",
                  whiteSpace: "nowrap",
                }}
              >
                {chapter.subtitle}
              </div>
            </div>
          );
        })}
      </div>

      {/* ── 4. 金属质感选择框（盖在最上层，中间镂空） ── */}
      <div style={frameStyle} />
    </AbsoluteFill>
  );
};