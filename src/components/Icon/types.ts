/** 图标组件通用 Props：所有 Icon 子组件与 <Icon> 动态入口共用 */
export type IconProps = {
  /** 悬浮提示（渲染在 span 的 title 上） */
  title?: string;
  /** 追加类名（合并到 `.svg-icon` 上，可用于覆盖尺寸 / 颜色） */
  className?: string;
  /** 点击回调（绑定在外层 span 上） */
  onClick?: () => void;
  /** 内联样式（作用于内部 svg 元素，可直接覆盖尺寸 / 颜色，优先级高于 className） */
  style?: React.CSSProperties;
};
