/**
 * 上一代固定版式（1080×1920 电子杂志风）的 token。
 * 覆盖 scene.json 里 type = cover / cover-topgear / magazine / comparison / data / ending 的页。
 *
 * 数值真源在 out/post/theme.json 的 magazine 段 —— 改那里即可，这个文件只是把它摊平成常量，
 * 让 layouts.tsx 里的老版式组件不用到处写 theme.magazine.xxx。
 */

import { postTheme } from "./theme";

export const POST_W = postTheme.magazine.width;
export const POST_H = postTheme.magazine.height;

export const POST_GRID = {
  marginX: postTheme.magazine.grid.marginX,
  marginY: postTheme.magazine.grid.marginY,
  columns: postTheme.magazine.grid.columns,
  gutter: postTheme.magazine.grid.gutter,
} as const;

export const MAG = {
  bg: postTheme.magazine.colors.bg, // 占位白底（换暗底改这里）
  ink: postTheme.magazine.colors.ink, // 主文字
  red: postTheme.magazine.colors.red, // 警示 / 缺点
  cyan: postTheme.magazine.colors.cyan, // 科技 / 优势 / 参数
  gray: postTheme.magazine.colors.gray, // 次级信息
  line: postTheme.magazine.colors.line,
  stripe: postTheme.magazine.colors.stripe, // 占位斜向纹理
};

export const MAG_FONT = postTheme.magazine.font;

export const MAG_TYPE = {
  focus: postTheme.magazine.typeScale.focus, // 封面焦点词 / 超大数字
  data: postTheme.magazine.typeScale.data, // 数据页大数字
  title: postTheme.magazine.typeScale.title, // 主标题
  subtitle: postTheme.magazine.typeScale.subtitle, // 副标题 / 金句
  body: postTheme.magazine.typeScale.body, // 正文（行距 1.5）
  label: postTheme.magazine.typeScale.label, // 次级标签
  micro: postTheme.magazine.typeScale.micro, // 页码 / 角标
};

/** 跨 cols 列的可用宽度(px)：12 列网格 + gutter */
export const colSpan = (cols: number): number => {
  const contentW = POST_W - POST_GRID.marginX * 2;
  const unit = (contentW + POST_GRID.gutter) / POST_GRID.columns - POST_GRID.gutter;
  return unit * cols + POST_GRID.gutter * (cols - 1);
};
