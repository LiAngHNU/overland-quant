import React from "react";
import { Composition } from "remotion";
import {
  LineChartPreview,
  PieChartPreview,
  ItemSelectorPreview,
  ChapterTitlePreview,
  DimensionLinePreview,
  AngleArcPreview,
} from "./compositions/EffectPreviews";
import { Episode } from "./compositions/Episode";
import { Episode000Script } from "./episodes/000-template/script";

import { VIDEO_WIDTH, VIDEO_HEIGHT, VIDEO_FPS } from "./lib/theme";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      {/* ── Effect Previews ── */}
      <Composition
        id="LineChart"
        component={LineChartPreview}
        width={VIDEO_WIDTH}
        height={VIDEO_HEIGHT}
        fps={VIDEO_FPS}
        durationInFrames={90}
      />
      <Composition
        id="PieChart"
        component={PieChartPreview}
        width={VIDEO_WIDTH}
        height={VIDEO_HEIGHT}
        fps={VIDEO_FPS}
        durationInFrames={90}
      />
      <Composition
        id="ItemSelector"
        component={ItemSelectorPreview}
        width={VIDEO_WIDTH}
        height={VIDEO_HEIGHT}
        fps={VIDEO_FPS}
        durationInFrames={790}
      />
      <Composition
        id="ChapterTitle"
        component={ChapterTitlePreview}
        width={VIDEO_WIDTH}
        height={VIDEO_HEIGHT}
        fps={VIDEO_FPS}
        durationInFrames={150}
      />
      <Composition
        id="DimensionLine"
        component={DimensionLinePreview}
        width={VIDEO_WIDTH}
        height={VIDEO_HEIGHT}
        fps={VIDEO_FPS}
        durationInFrames={90}
      />
      <Composition
        id="AngleArc"
        component={AngleArcPreview}
        width={VIDEO_WIDTH}
        height={VIDEO_HEIGHT}
        fps={VIDEO_FPS}
        durationInFrames={90}
      />

      {/* ── Episode Compositions ── */}
      <Composition
        id="Episode000"
        component={Episode000Script}
        width={VIDEO_WIDTH}
        height={VIDEO_HEIGHT}
        fps={VIDEO_FPS}
        durationInFrames={450}
      />

      {/* ── Generic Episode (inputProps 驱动) ── */}
      <Composition
        id="Episode"
        component={Episode}
        width={VIDEO_WIDTH}
        height={VIDEO_HEIGHT}
        fps={VIDEO_FPS}
        durationInFrames={450}
        defaultProps={{
          episodeId: "000",
          scenes: [],
        }}
      />
    </>
  );
};
