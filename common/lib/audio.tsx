/**
 * 音效包装组件。
 *
 * ⚠️ Remotion 约束：
 * - 音频文件放 common/assets/audio/，用 staticFile(`audio/${name}`) 引用
 * - 使用 @remotion/media 的 <Audio> 组件
 */

import React from "react";
import { Audio, staticFile } from "remotion";

export interface SfxProps {
  /** 音效文件名（不含路径，如 "click.wav"） */
  name: string;
  /** 音量 0-1 */
  volume?: number;
  /** 延迟帧数 */
  startFrame?: number;
  /** 淡入帧数 */
  fadeIn?: number;
  /** 淡出帧数 */
  fadeOut?: number;
}

/**
 * 音效组件。
 * 自动从 common/assets/audio/ 加载文件。
 */
export const Sfx: React.FC<SfxProps> = ({
  name,
  volume = 1,
  startFrame = 0,
  fadeIn = 0,
  fadeOut = 0,
}) => {
  return (
    <Audio
      src={staticFile(`audio/${name}`)}
      volume={(frame) => {
        if (frame < startFrame) return 0;
        const relativeFrame = frame - startFrame;

        if (fadeIn > 0 && relativeFrame < fadeIn) {
          return (relativeFrame / fadeIn) * volume;
        }

        return volume;
      }}
    />
  );
};

/**
 * BGM 组件（循环背景音乐）。
 */
export interface BgmProps {
  name: string;
  volume?: number;
  loop?: boolean;
}

export const Bgm: React.FC<BgmProps> = ({
  name,
  volume = 0.3,
  loop = true,
}) => {
  return <Audio src={staticFile(`audio/${name}`)} volume={volume} loop={loop} />;
};
