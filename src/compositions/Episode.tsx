/**
 * Episode — 通用 Episode Composition。
 *
 * 通过 inputProps 驱动渲染具体哪一期视频。
 * 在 Root.tsx 中注册，渲染时通过 --props 传入 episodeId 和 scenes。
 *
 * ⚠️ Remotion 约束：
 * - 所有动画由 useCurrentFrame() 驱动
 * - 禁止 CSS @keyframes / Tailwind animate-*
 *
 * 渲染示例：
 *   npx remotion render Episode000 out/episode-000.mp4
 *   npx remotion render Episode001 out/episode-001.mp4 --props='{"episodeId":"001"}'
 */

import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { Series } from "remotion";
import { z } from "zod";
import { colors } from "../lib/theme";

import { HookBlock, type HookBlockData, HookBlockDataSchema } from "../blocks/HookBlock";
import {
  DataCompareBlock,
  type DataCompareBlockData,
  DataCompareBlockDataSchema,
} from "../blocks/DataCompareBlock";
import {
  ExplainBlock,
  type ExplainBlockData,
  ExplainBlockDataSchema,
} from "../blocks/ExplainBlock";
import { CTABlock, type CTABlockData, CTABlockDataSchema } from "../blocks/CTABlock";

// ── inputProps schema ──
export const EpisodeSceneSchema = z.object({
  block: z.enum(["HookBlock", "DataCompareBlock", "ExplainBlock", "CTABlock"]),
  data: z.unknown(),
  startFrame: z.number().int().min(0),
  durationInFrames: z.number().int().positive(),
});

export const EpisodePropsSchema = z.object({
  episodeId: z.string(),
  scenes: z.array(EpisodeSceneSchema),
});

export type EpisodeScene = z.infer<typeof EpisodeSceneSchema>;
export type EpisodeProps = z.infer<typeof EpisodePropsSchema>;

// ── Block 渲染映射 ──
const BLOCK_COMPONENTS: Record<
  EpisodeScene["block"],
  React.FC<{ data: any; durationInFrames?: number }>
> = {
  HookBlock: HookBlock,
  DataCompareBlock: DataCompareBlock,
  ExplainBlock: ExplainBlock,
  CTABlock: CTABlock,
};

/**
 * 通用 Episode 组件。
 * 按 scenes 数组顺序用 <Series> 渲染每一幕。
 */
export const Episode: React.FC<EpisodeProps> = ({ episodeId, scenes }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();

  if (scenes.length === 0) {
    return (
      <AbsoluteFill
        style={{
          backgroundColor: colors.bg,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <h1 style={{ color: colors.text, fontSize: 64 }}>
          Episode {episodeId} — 暂无场景数据
        </h1>
      </AbsoluteFill>
    );
  }

  return (
    <AbsoluteFill style={{ backgroundColor: colors.bg }}>
      <Series>
        {scenes.map((scene, index) => {
          const BlockComponent = BLOCK_COMPONENTS[scene.block];
          if (!BlockComponent) {
            console.warn(`Unknown block type: ${scene.block}`);
            return null;
          }

          return (
            <Series.Sequence
              key={`${episodeId}-scene-${index}`}
              durationInFrames={scene.durationInFrames}
            >
              <BlockComponent
                data={scene.data}
                durationInFrames={scene.durationInFrames}
              />
            </Series.Sequence>
          );
        })}
      </Series>
    </AbsoluteFill>
  );
};
