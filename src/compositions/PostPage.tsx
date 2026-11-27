/**
 * PostPage — 图文单页 still 组合（1080×1920，durationInFrames:1）。
 * 参数化：render-post.ts 逐页传 inputProps={page,pageNo,total} → renderStill 出 PNG。
 *
 * ⚠️ 字体门：中文字体加载完成前 delayRender，出图前 continueRender，避免豆腐块。
 */

import React, { useEffect, useMemo, useState } from "react";
import { AbsoluteFill, continueRender, delayRender } from "remotion";
import { loadCjkFont } from "../../common/lib/fonts";
import { MAG } from "../../common/post_engine/postTheme";
import { PostRenderer } from "../../common/post_engine/layouts";
import type { Page } from "../../common/post_engine/types";

export const PostPage: React.FC<{ page: Page; pageNo: number; total: number }> = ({
  page,
  pageNo,
  total,
}) => {
  const [ready, setReady] = useState(false);
  const handle = useMemo(() => delayRender("cjk-font"), []);

  useEffect(() => {
    let mounted = true;
    loadCjkFont().then(() => {
      if (mounted) setReady(true);
    });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (ready) continueRender(handle);
  }, [ready, handle]);

  if (!ready) return <AbsoluteFill style={{ background: MAG.bg }} />;
  return <PostRenderer page={page} pageNo={pageNo} total={total} />;
};
