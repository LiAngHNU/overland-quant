/**
 * TemplatePage — 通用图文模板的 Studio 预览/渲染组合（1620×3366，durationInFrames:1）。
 *
 * 单一真源是 out/post/<期号>/scene-XX/script/scene.json（经 common/post_engine/templates 注册表引入）。
 * 编辑那份 JSON → Studio 即时热更；render-post.ts 读的也是同一份文件。
 *
 * ⚠️ 字体门：中文加载完成前 delayRender，否则首帧会渲出fallback 字形。
 */

import React, { useEffect, useMemo, useState } from "react";
import { AbsoluteFill, continueRender, delayRender } from "remotion";
import { loadCjkFont } from "../../common/post_engine/fonts";
import { TemplateLayout } from "../../common/post_engine/layouts";
import { hi4tCoverTemplate } from "../../common/post_engine/templates";
import { templateCanvas } from "../../common/post_engine/theme";
import type { TemplateDoc } from "../../common/post_engine/types";

export const TemplatePage: React.FC<{ page?: TemplateDoc; pageNo?: number; total?: number }> = ({
  page = hi4tCoverTemplate,
  pageNo = 1,
  total = 8,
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

  if (!ready) return <AbsoluteFill style={{ background: page.canvas?.bg ?? templateCanvas.bg }} />;
  return <TemplateLayout page={page} pageNo={pageNo} total={total} />;
};
