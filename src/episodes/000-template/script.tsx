/**
 * Episode 000 — 模板示例脚本。
 *
 * 用 <Series> / <Series.Sequence> 组装幕顺序，每幕传入对应 JSON 数据。
 *
 * ⚠️ Remotion 约束：
 * - 所有动画由 useCurrentFrame() 驱动
 * - 禁止 CSS @keyframes / Tailwind animate-*
 *
 * 新增一期视频时：复制此文件到 episodes/<NNN>-<slug>/script.tsx，
 * 只改数据引用和幕编排，不改 blocks/ 和 effects/。
 */

import React from "react";
import { Series } from "remotion";
import { HookBlock, type HookBlockData } from "../../blocks/HookBlock";
import {
  DataCompareBlock,
  type DataCompareBlockData,
} from "../../blocks/DataCompareBlock";
import {
  ExplainBlock,
  type ExplainBlockData,
} from "../../blocks/ExplainBlock";
import { CTABlock, type CTABlockData } from "../../blocks/CTABlock";

import hookData from "./data/scene-01.json";
import compareData from "./data/scene-02.json";
import explainData from "./data/scene-03.json";

export const Episode000Script: React.FC = () => {
  return (
    <Series>
      <Series.Sequence durationInFrames={90}>
        <HookBlock data={hookData as HookBlockData} />
      </Series.Sequence>

      <Series.Sequence durationInFrames={150}>
        <DataCompareBlock data={compareData as DataCompareBlockData} />
      </Series.Sequence>

      <Series.Sequence durationInFrames={150}>
        <ExplainBlock data={explainData as ExplainBlockData} />
      </Series.Sequence>

      <Series.Sequence durationInFrames={60}>
        <CTABlock data={(explainData as any).cta ?? { message: "关注我，看更多改装数据" }} />
      </Series.Sequence>
    </Series>
  );
};
