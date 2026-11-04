/**
 * ItemSelector — 3D 循环选择器动效组件。
 *
 * ⚠️ Remotion 约束：
 * - 所有动画由 useCurrentFrame() 驱动
 * - 禁止 CSS @keyframes / transition
 * - interpolate 一律加 extrapolateRight: 'clamp'
 * - 图片用 <Img>，不用原生 <img>
 *
 * 功能：
 * - 横向/纵向 3D 透视循环滚动（items >= 3，首尾相接）
 * - 两侧渐变遮罩
 * - 步进缓动（Easing.inOut(Easing.ease)）
 * - 选中后闪烁 N 次，动效自然结束
 * - 总帧数由 items 数量 + cycles + stepInterval 决定
 */

import React from "react";
import { useCurrentFrame, Img, interpolate, Easing, AbsoluteFill } from "remotion";
import type { ItemSelectorProps } from "./schema";
import { colors, VIDEO_WIDTH, VIDEO_HEIGHT } from "../../../lib/theme";

// ── 工具：从 CSS gradient 字符串中提取颜色 ──
function parseGradientColors(gradient: string): [string, string] {
  const matches = gradient.match(/#[0-9A-Fa-f]{3,8}/g);
  if (matches && matches.length >= 2) return [matches[0], matches[1]];
  if (matches && matches.length === 1) return [matches[0], matches[0]];
  return ["#FFD700", "#FF8C00"];
}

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
  frameBorderWidth = 8,
  frameBorderRadius = 20,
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

  // 物理偏移量（以 item 为单位，连续值）
  const physicalOffset = isScrolling
    ? currentStep + easedProgress
    : totalSteps;

  // ── 闪烁阶段：选中高亮（平滑正弦波过渡） ──
  const blinkFrame = frame - scrollEndFrame;
  const blinkCycle = blinkInterval * 2; // 完整闪烁周期帧数
  // 使用正弦波实现平滑的明暗过渡
  const smoothBlink = isBlinking
    ? (Math.sin((blinkFrame / blinkCycle) * Math.PI * 2) + 1) / 2 // 0 到 1 平滑振荡
    : isDone
    ? 1
    : 0;
  const glowOpacity = smoothBlink;
  const glowRadius = interpolate(glowOpacity, [0, 1], [0, 50], {
    extrapolateRight: "clamp",
  });

  // ── 可见范围：中心 ± radius ──
  const visibleRadius = 4;
  const centerSlot = Math.round(physicalOffset);

  // ── 渐变遮罩 ──
  const MaskLayer: React.FC<{ side: "start" | "end" }> = ({ side }) => {
    const gradient = isHorizontal
      ? side === "start"
        ? "to right"
        : "to left"
      : side === "start"
        ? "to bottom"
        : "to top";

    const size = isHorizontal ? 350 : 250;

    return (
      <div
        style={{
          position: "absolute",
          zIndex: 10,
          pointerEvents: "none",
          background: `linear-gradient(${gradient}, ${colors.bg} 0%, transparent 100%)`,
          ...(isHorizontal
            ? {
                top: 0,
                bottom: 0,
                width: size,
                ...(side === "start" ? { left: 0 } : { right: 0 }),
              }
            : {
                left: 0,
                right: 0,
                height: size,
                ...(side === "start" ? { top: 0 } : { bottom: 0 }),
              }),
        }}
      />
    );
  };

  // ── 选择框（SVG 描边边框 + 厚度感，中心透明） ──
  const [gradColor1, gradColor2] = parseGradientColors(frameBorderGradient);
  const frameDepth = 25; // 框的"厚度"视觉深度（像素）
  const frameW = itemWidth + frameBorderWidth * 2;
  const frameH = itemHeight + frameBorderWidth * 2;
  const gradId = "itemSelectorFrameGrad";
  const glowGradId = "itemSelectorGlowGrad";
  const depthGradId = "itemSelectorDepthGrad";
  const highlightGradId = "itemSelectorHighlightGrad";

  const SelectionFrame: React.FC = () => (
    <svg
      width={frameW + frameDepth * 2}
      height={frameH + frameDepth * 2}
      style={{
        position: "absolute",
        left: "50%",
        top: "50%",
        transform: "translate(-50%, -50%)",
        zIndex: 2, // 框在图片下方
        overflow: "visible",
      }}
    >
      <defs>
        {/* 主边框渐变 */}
        <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor={gradColor1} />
          <stop offset="100%" stopColor={gradColor2} />
        </linearGradient>
        {/* 厚度感渐变：上亮下暗 */}
        <linearGradient id={depthGradId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={gradColor1} stopOpacity={0.8} />
          <stop offset="100%" stopColor={gradColor2} stopOpacity={1} />
        </linearGradient>
        {/* 高光渐变：模拟 3D 边缘高光 */}
        <linearGradient id={highlightGradId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity={0.4} />
          <stop offset="50%" stopColor="#FFFFFF" stopOpacity={0} />
          <stop offset="100%" stopColor="#000000" stopOpacity={0.2} />
        </linearGradient>
        <filter id={glowGradId}>
          <feGaussianBlur stdDeviation={glowRadius} result="blur" />
          <feComposite in="SourceGraphic" in2="blur" operator="over" />
        </filter>
      </defs>
      
      {/* 外层厚度框（模拟 3D 深度，使用描边而非填充） */}
      <rect
        x={frameDepth}
        y={frameDepth}
        width={frameW}
        height={frameH}
        rx={frameBorderRadius + frameDepth / 2}
        ry={frameBorderRadius + frameDepth / 2}
        fill="none"
        stroke={`url(#${depthGradId})`}
        strokeWidth={frameDepth}
        filter={glowOpacity > 0 ? `url(#${glowGradId})` : undefined}
      />
      
      {/* 内层主边框 */}
      <rect
        x={frameDepth}
        y={frameDepth}
        width={frameW}
        height={frameH}
        rx={frameBorderRadius}
        ry={frameBorderRadius}
        fill="none"
        stroke={`url(#${gradId})`}
        strokeWidth={frameBorderWidth}
      />
      
      {/* 高光边缘（模拟 3D 光照效果） */}
      <rect
        x={frameDepth}
        y={frameDepth}
        width={frameW}
        height={frameH}
        rx={frameBorderRadius}
        ry={frameBorderRadius}
        fill="none"
        stroke={`url(#${highlightGradId})`}
        strokeWidth={2}
      />
    </svg>
  );

  // ── 箭头（实心三角形，尖尖朝向图片） ──
  const Arrow: React.FC<{ position: "start" | "end" }> = ({ position }) => {
    const triSize = 24; // 三角形边长
    const gap = 14; // 箭头与选择框的间距
    const frameTotalW = frameW + frameDepth * 2;
    const frameTotalH = frameH + frameDepth * 2;

    let left = 0;
    let top = 0;
    let points = "";

    if (isHorizontal) {
      // 横向模式：上下各一个三角形，尖端朝中间
      const cx = VIDEO_WIDTH / 2;
      if (position === "start") {
        // 上方三角形：尖端朝下 ▼
        top = VIDEO_HEIGHT / 2 - frameTotalH / 2 - gap - triSize;
        points = `${cx - triSize / 2},${top} ${cx + triSize / 2},${top} ${cx},${top + triSize}`;
      } else {
        // 下方三角形：尖端朝上 ▲
        top = VIDEO_HEIGHT / 2 + frameTotalH / 2 + gap;
        points = `${cx - triSize / 2},${top + triSize} ${cx + triSize / 2},${top + triSize} ${cx},${top}`;
      }
    } else {
      // 纵向模式：左右各一个三角形，尖端朝中间
      const cy = VIDEO_HEIGHT / 2;
      if (position === "start") {
        // 左方三角形：尖端朝右 ▶
        left = VIDEO_WIDTH / 2 - frameTotalW / 2 - gap - triSize;
        points = `${left},${cy - triSize / 2} ${left},${cy + triSize / 2} ${left + triSize},${cy}`;
      } else {
        // 右方三角形：尖端朝左 ◀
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
        }}
      >
        <polygon
          points={points}
          fill={arrowColor}
          filter={glowOpacity > 0 ? `url(#${glowGradId})` : undefined}
        />
      </svg>
    );
  };

  // ── 渲染单个 item（循环索引） ──
  const renderItem = (slot: number) => {
    const itemIndex = mod(slot, items.length);
    const item = items[itemIndex];

    // 该 slot 相对于中心的有符号偏移
    const signedOffset = slot - physicalOffset;
    const absOffset = Math.abs(signedOffset);

    // 3D 旋转角度：根据有符号偏移决定方向
    const maxAngle = 50;
    const angle = interpolate(
      absOffset,
      [0, 1, 2, 3, 4],
      [0, maxAngle * 0.6, maxAngle, maxAngle, maxAngle],
      { extrapolateRight: "clamp" },
    );

    // 修复 issue #4：根据 signedOffset 的符号决定旋转方向
    let rotateValue = 0;
    if (isHorizontal) {
      // 横向：右侧 (signedOffset > 0) rotateY 负值，左侧 rotateY 正值
      rotateValue = signedOffset > 0 ? -angle : angle;
    } else {
      // 纵向：下方 (signedOffset > 0) rotateX 正值，上方 rotateX 负值
      rotateValue = signedOffset > 0 ? angle : -angle;
    }

    // 缩放
    const scale = interpolate(
      absOffset,
      [0, 1, 2, 3, 4],
      [1, 0.82, 0.65, 0.5, 0.38],
      { extrapolateRight: "clamp" },
    );

    // 透明度
    const opacity = interpolate(
      absOffset,
      [0, 1, 2, 3, 4],
      [1, 0.85, 0.6, 0.35, 0.15],
      { extrapolateRight: "clamp" },
    );

    // z 轴位移（远离中心 → 向后退）
    const zPush = interpolate(absOffset, [0, 3], [0, -200], {
      extrapolateRight: "clamp",
    });

    // 根据方向计算主轴尺寸
    const itemSize = isHorizontal ? itemWidth : itemHeight;

    // 位置偏移（像素）
    const pixelOffset = signedOffset * (itemSize + itemGap);

    // 选中高亮（仅 targetIndex 对应的 item）
    const isTarget =
      (isBlinking || isDone) && itemIndex === targetIndex && absOffset < 0.5;
    const itemGlow = isTarget ? glowRadius : 0;

    // 选中时的缩放脉冲效果（使用平滑闪烁值）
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
        isHorizontal
          ? `translateX(${pixelOffset}px)`
          : `translateY(${pixelOffset}px)`,
        `translateZ(${zPush}px)`,
        isHorizontal
          ? `rotateY(${rotateValue}deg)`
          : `rotateX(${rotateValue}deg)`,
        `scale(${scale * targetScale})`,
      ].join(" "),
      opacity,
      filter:
        itemGlow > 0
          ? `drop-shadow(0 0 ${itemGlow}px ${arrowColor}) drop-shadow(0 0 ${itemGlow * 0.5}px ${arrowColor})`
          : "none",
      zIndex: isTarget ? 10 : 5, // 所有图片都在选择框（zIndex: 2）上方
    };

    return (
      <div key={`${item.id}-slot-${slot}`} style={itemStyle}>
        <Img
          src={item.image}
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            borderRadius: 12,
          }}
        />
        {/* 主标题 + 副标题 */}
        <div
          style={{
            position: "absolute",
            bottom: isHorizontal ? -60 : undefined,
            right: !isHorizontal ? -60 : undefined,
            ...(isHorizontal
              ? { left: 0, textAlign: "center" }
              : { top: 0, textAlign: "center", writingMode: "vertical-rl" }),
            display: "flex",
            flexDirection: isHorizontal ? "column" : "row",
            alignItems: "center",
            gap: isHorizontal ? 4 : 8,
            zIndex: 20, // 确保文字在选择框（zIndex: 2）和图片（zIndex: 5/10）上方
          }}
        >
          {/* 主标题：白色粗体大字 */}
          <span
            style={{
              color: "#FFFFFF",
              fontSize: 32,
              fontWeight: 900,
              fontFamily: "Inter, -apple-system, sans-serif",
              textShadow: "0 2px 12px rgba(0,0,0,0.9)",
              whiteSpace: "nowrap",
              letterSpacing: "0.02em",
            }}
          >
            {item.mainText}
          </span>
          {/* 副标题：渐变色小字 */}
          <span
            style={{
              fontSize: 24,
              fontWeight: 700,
              fontFamily: "Inter, -apple-system, sans-serif",
              background: frameBorderGradient,
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              backgroundClip: "text",
              textShadow: "0 2px 8px rgba(0,0,0,0.6)",
              whiteSpace: "nowrap",
              letterSpacing: "0.01em",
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
      {/* 渐变遮罩 */}
      <MaskLayer side="start" />
      <MaskLayer side="end" />

      {/* 选择框 */}
      <SelectionFrame />

      {/* 箭头 */}
      <Arrow position="start" />
      <Arrow position="end" />

      {/* Item 列表 */}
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
