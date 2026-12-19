import React, { useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import './style.less';

export interface LoadingProps {
  /** 是否显示加载，默认 true */
  loading?: boolean;
  /** 加载文案，渲染在 spinner 下方 */
  text?: string;
  /** 是否全屏遮罩（插入 body） */
  fullscreen?: boolean;
  /** 全屏时是否锁定滚动 */
  lock?: boolean;
  /** 遮罩背景色 */
  background?: string;
  /** 尺寸，默认 42px */
  size?: number;
  /** 图标与文案颜色，默认 #409eff */
  color?: string;
  /** 容器模式下的子元素（fullscreen 时忽略） */
  children?: React.ReactNode;
  /** 自定义类名，叠加在遮罩层上 */
  className?: string;
}

function Spinner() {
  return (
    <svg
      className="loading-spinner"
      xmlns="http://www.w3.org/2000/svg"
      viewBox="25 25 50 50"
      role="img"
      aria-label="加载中"
    >
      <g>
        <animateTransform
          attributeName="transform"
          type="rotate"
          from="0 50 50"
          to="360 50 50"
          dur="2s"
          repeatCount="indefinite"
        />
        <circle
          className="loading-spinner__circle"
          cx="50"
          cy="50"
          r="20"
          strokeDasharray="1 200"
          strokeDashoffset="0"
        >
          <animate
            attributeName="stroke-dasharray"
            values="1 200;90 150;90 150"
            keyTimes="0;0.5;1"
            dur="1.5s"
            repeatCount="indefinite"
            calcMode="spline"
            keySplines="0.42 0 0.58 1;0.42 0 0.58 1"
          />
          <animate
            attributeName="stroke-dashoffset"
            values="0;-40;-120"
            keyTimes="0;0.5;1"
            dur="1.5s"
            repeatCount="indefinite"
            calcMode="spline"
            keySplines="0.42 0 0.58 1;0.42 0 0.58 1"
          />
        </circle>
      </g>
    </svg>
  );
}

const Loading: React.FC<LoadingProps> = ({
  loading = true,
  text,
  fullscreen = false,
  lock = false,
  background = 'transparent',
  size = 32,
  color = '#409eff',
  children,
  className,
}) => {
  /* -------- lock 滚动锁定（仅全屏时生效） -------- */
  useEffect(() => {
    if (!fullscreen || !lock || !loading) return;

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, [fullscreen, lock, loading]);

  /* -------- 动态值通过 CSS 变量注入，布局样式全部交给 CSS -------- */
  const cssVars = useMemo(
    () =>
      ({
        '--loading-size': `${size}px`,
        '--loading-color': color,
        '--loading-background': background,
      }) as React.CSSProperties,
    [size, color, background],
  );

  const maskClassName = [
    'loading-mask custom',
    fullscreen && 'loading-mask--fullscreen',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  const content = (
    <div
      className={maskClassName}
      style={cssVars}
      aria-busy="true"
      aria-live="polite"
    >
      <Spinner />
      {text && <p className="loading-text">{text}</p>}
    </div>
  );

  /* -------- 全屏模式：portal 到 body -------- */
  if (fullscreen) {
    return loading ? createPortal(content, document.body) : null;
  }

  /* -------- 无 children：直接渲染遮罩块 -------- */
  if (!children) {
    return loading ? content : null;
  }

  /* -------- 容器模式：外层提供 relative 定位基准 -------- */
  return (
    <div className="loading-container">
      {children}
      {loading && content}
    </div>
  );
};

export default Loading;
