/**
 * ItemSelector — 3D 循环选择器动效组件。
 */

import React from "react";
import { useCurrentFrame, Img, interpolate, Easing, AbsoluteFill } from "remotion";
import type { ItemSelectorProps } from "./schema";
import { colors, VIDEO_WIDTH, VIDEO_HEIGHT } from "../../../lib/theme";

// ── 工具：循环取模（支持负数） ──
function mod(n: number, m: number): number {
  return ((n % m) + m) % m;
}

export const ItemSelector: React.FC<ItemSelectorProps> = ({
  items,
  targetIndex,
  direction = "horizontal",
  stepInterval = 15,
  blinkCount = 3,
  blinkInterval = 15,
  itemWidth = 900,
  itemHeight = 675,
  itemGap = 80,
  frameBorderWidth = 20,     // 放大：边框加粗到 20
  frameBorderRadius = 32,    // 放大：圆角加大
  cycles = 2,
  frameBorderGradient = "linear-gradient(135deg, #667eea 0%, #764ba2 50%, #f093fb 100%)",
  arrowColor = "#667eea",
}) => {
  const frame = useCurrentFrame();
  const isHorizontal = direction === "horizontal";

  // ── 动画阶段计算 ──
  const totalSteps = cycles * items.length + targetIndex;
  const scrollEndFrame = totalSteps * stepInterval;
  const blinkEndFrame = scrollEndFrame + blinkCount * blinkInterval * 2;

  const isScrolling = frame < scrollEndFrame;
  const isBlinking = frame >= scrollEndFrame && frame < blinkEndFrame;
  const isDone = frame >= blinkEndFrame;

  // ── 滚动阶段：步进缓动 ──
  const currentStep = Math.min(Math.floor(frame / stepInterval), totalSteps);
  const stepProgress = isScrolling ? (frame % stepInterval) / stepInterval : 0;
  const easedProgress = interpolate(stepProgress, [0, 1], [0, 1], {
    easing: Easing.inOut(Easing.ease),
    extrapolateRight: "clamp",
  });

  // 物理偏移量
  const physicalOffset = isScrolling ? currentStep + easedProgress : totalSteps;

  // ── 闪烁阶段：选中高亮 ──
  const blinkFrame = frame - scrollEndFrame;
  const blinkCycle = blinkInterval * 2;
  const smoothBlink = isBlinking
    ? (Math.sin((blinkFrame / blinkCycle) * Math.PI * 2) + 1) / 2
    : isDone
    ? 1
    : 0;
  const glowOpacity = smoothBlink;
  const glowRadius = interpolate(glowOpacity, [0, 1], [0, 60], { // 发光范围稍微放大
    extrapolateRight: "clamp",
  });

  // ── 可见范围 ──
  const visibleRadius = 4;
  const centerSlot = Math.round(physicalOffset);

  // ── 渐变遮罩 ──
  const MaskLayer: React.FC<{ side: "start" | "end" }> = ({ side }) => {
    const gradient = isHorizontal
      ? side === "start" ? "to right" : "to left"
      : side === "start" ? "to bottom" : "to top";
    const size = isHorizontal ? 350 : 250;

    return (
      <div
        style={{
          position: "absolute",
          zIndex: 10,
          pointerEvents: "none",
          background: `linear-gradient(${gradient}, ${colors.bg} 0%, transparent 100%)`,
          ...(isHorizontal
            ? { top: 0, bottom: 0, width: size, ...(side === "start" ? { left: 0 } : { right: 0 }) }
            : { left: 0, right: 0, height: size, ...(side === "start" ? { top: 0 } : { bottom: 0 }) }),
        }}
      />
    );
  };

  // ── 选择框 ──
  const frameDepth = 25;
  const frameW = itemWidth + frameBorderWidth * 2;
  const frameH = itemHeight + frameBorderWidth * 2;

  const SelectionFrame: React.FC = () => (
    <div
      style={{
        position: "absolute",
        left: "50%",
        top: "50%",
        transform: "translate(-50%, -50%)",
        width: frameW + frameDepth * 2,
        height: frameH + frameDepth * 2,
        zIndex: 2,
        pointerEvents: "none",
        // 外发光
        filter: glowOpacity > 0 ? `drop-shadow(0 0 ${glowRadius}px ${arrowColor})` : "none",
      }}
    >
      {/* 1. 底部阴影层 */}
      <div
        style={{
          position: "absolute",
          inset: frameDepth,
          borderRadius: frameBorderRadius + frameBorderWidth,
          boxShadow: `0 20px 50px rgba(0,0,0,0.9)`,
        }}
      />

      {/* 2. 主体镂空渐变边框 (使用 mask-composite 实现完美镂空) */}
      <div
        style={{
          position: "absolute",
          inset: frameDepth,
          borderRadius: frameBorderRadius + frameBorderWidth,
          padding: frameBorderWidth, // 这个 padding 决定了边框的厚度
          background: frameBorderGradient,
          // 核心魔法：挖空中间
          WebkitMask: "linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)",
          WebkitMaskComposite: "xor",
          maskComposite: "exclude",
          // 让边框具有金属质感和厚度
          boxShadow: `
            inset 0 2px 6px rgba(255,255,255,0.6),
            inset 0 -2px 6px rgba(0,0,0,0.8)
          `,
        }}
      />
    </div>
  );

  // ── 箭头（放大） ──
  const Arrow: React.FC<{ position: "start" | "end" }> = ({ position }) => {
    const triSize = 48; // 放大：从 24 改为 48
    const gap = 24;     // 放大：距离框稍微远一点
    const frameTotalW = frameW + frameDepth * 2;
    const frameTotalH = frameH + frameDepth * 2;

    let left = 0;
    let top = 0;
    let points = "";

    if (isHorizontal) {
      const cx = VIDEO_WIDTH / 2;
      if (position === "start") {
        top = VIDEO_HEIGHT / 2 - frameTotalH / 2 - gap - triSize;
        points = `${cx - triSize / 2},${top} ${cx + triSize / 2},${top} ${cx},${top + triSize}`;
      } else {
        top = VIDEO_HEIGHT / 2 + frameTotalH / 2 + gap;
        points = `${cx - triSize / 2},${top + triSize} ${cx + triSize / 2},${top + triSize} ${cx},${top}`;
      }
    } else {
      const cy = VIDEO_HEIGHT / 2;
      if (position === "start") {
        left = VIDEO_WIDTH / 2 - frameTotalW / 2 - gap - triSize;
        points = `${left},${cy - triSize / 2} ${left},${cy + triSize / 2} ${left + triSize},${cy}`;
      } else {
        left = VIDEO_WIDTH / 2 + frameTotalW / 2 + gap;
        points = `${left + triSize},${cy - triSize / 2} ${left + triSize},${cy + triSize / 2} ${left},${cy}`;
      }
    }

    return (
      <svg
        width={VIDEO_WIDTH}
        height={VIDEO_HEIGHT}
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          zIndex: 6,
          pointerEvents: "none",
          filter: glowOpacity > 0 ? `drop-shadow(0 0 ${glowRadius}px ${arrowColor})` : "none",
        }}
      >
        <polygon points={points} fill={arrowColor} />
      </svg>
    );
  };

  // ── 渲染单个 item ──
  const renderItem = (slot: number) => {
    const itemIndex = mod(slot, items.length);
    const item = items[itemIndex];

    const signedOffset = slot - physicalOffset;
    const absOffset = Math.abs(signedOffset);

    const maxAngle = 50;
    const angle = interpolate(
      absOffset,
      [0, 1, 2, 3, 4],
      [0, maxAngle * 0.6, maxAngle, maxAngle, maxAngle],
      { extrapolateRight: "clamp" },
    );

    let rotateValue = 0;
    if (isHorizontal) {
      rotateValue = signedOffset > 0 ? -angle : angle;
    } else {
      rotateValue = signedOffset > 0 ? angle : -angle;
    }

    const scale = interpolate(
      absOffset,
      [0, 1, 2, 3, 4],
      [1, 0.82, 0.65, 0.5, 0.38],
      { extrapolateRight: "clamp" },
    );

    const opacity = interpolate(
      absOffset,
      [0, 1, 2, 3, 4],
      [1, 0.85, 0.6, 0.35, 0.15],
      { extrapolateRight: "clamp" },
    );

    const zPush = interpolate(absOffset, [0, 3], [0, -200], {
      extrapolateRight: "clamp",
    });

    const itemSize = isHorizontal ? itemWidth : itemHeight;
    const pixelOffset = signedOffset * (itemSize + itemGap);

    const isTarget = (isBlinking || isDone) && itemIndex === targetIndex && absOffset < 0.5;
    const itemGlow = isTarget ? glowRadius : 0;

    const targetScale = isTarget && isBlinking
      ? interpolate(smoothBlink, [0, 1], [1.02, 1.06], { extrapolateRight: "clamp" })
      : 1;

    const itemStyle: React.CSSProperties = {
      position: "absolute",
      left: "50%",
      top: "50%",
      width: itemWidth,
      height: itemHeight,
      transformStyle: "preserve-3d",
      transform: [
        `translate(-50%, -50%)`,
        isHorizontal ? `translateX(${pixelOffset}px)` : `translateY(${pixelOffset}px)`,
        `translateZ(${zPush}px)`,
        isHorizontal ? `rotateY(${rotateValue}deg)` : `rotateX(${rotateValue}deg)`,
        `scale(${scale * targetScale})`,
      ].join(" "),
      opacity,
      filter: itemGlow > 0
          ? `drop-shadow(0 0 ${itemGlow}px ${arrowColor}) drop-shadow(0 0 ${itemGlow * 0.5}px ${arrowColor})`
          : "none",
      zIndex: isTarget ? 10 : 5,
    };

    return (
      <div key={`${item.id}-slot-${slot}`} style={itemStyle}>
        <Img
          src={item.image}
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            borderRadius: 24, // 图片圆角加大
          }}
        />
        
        {/* 主标题 + 副标题（放大版） */}
        <div
          style={{
            position: "absolute",
            bottom: isHorizontal ? -90 : undefined, // 向下移动，给大字体留空间
            right: !isHorizontal ? -90 : undefined,
            ...(isHorizontal
              ? { left: 0, textAlign: "center" }
              : { top: 0, textAlign: "center", writingMode: "vertical-rl" }),
            display: "flex",
            flexDirection: isHorizontal ? "column" : "row",
            alignItems: "center",
            gap: isHorizontal ? 8 : 12,
            zIndex: 20,
          }}
        >
          {/* 主标题：白色粗体超大字 */}
          <span
            style={{
              color: "#FFFFFF",
              fontSize: 64,      // 放大：从 32 改为 64
              fontWeight: 900,
              fontFamily: "Inter, -apple-system, sans-serif",
              textShadow: "0 4px 20px rgba(0,0,0,0.9)",
              whiteSpace: "nowrap",
              letterSpacing: "0.02em",
            }}
          >
            {item.mainText}
          </span>
          {/* 副标题：渐变色大字 */}
          <span
            style={{
              fontSize: 36,      // 放大：从 24 改为 36
              fontWeight: 800,
              fontFamily: "Inter, -apple-system, sans-serif",
              background: frameBorderGradient,
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              backgroundClip: "text",
              textShadow: "0 4px 12px rgba(0,0,0,0.8)",
              whiteSpace: "nowrap",
              letterSpacing: "0.02em",
            }}
          >
            {item.subText}
          </span>
        </div>
      </div>
    );
  };

  // ── 生成可见 slot 列表 ──
  const slots: number[] = [];
  for (let s = centerSlot - visibleRadius; s <= centerSlot + visibleRadius; s++) {
    slots.push(s);
  }

  return (
    <AbsoluteFill
      style={{
        backgroundColor: colors.bg,
        perspective: 1200,
        perspectiveOrigin: "50% 50%",
        overflow: "hidden",
      }}
    >
      <MaskLayer side="start" />
      <MaskLayer side="end" />
      <SelectionFrame />
      <Arrow position="start" />
      <Arrow position="end" />

      <div
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          width: "100%",
          height: "100%",
          transformStyle: "preserve-3d",
        }}
      >
        {slots.map((slot) => renderItem(slot))}
      </div>
    </AbsoluteFill>
  );
};