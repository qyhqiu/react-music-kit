import React, { memo } from 'react';

export const ProgressSpark = memo(() => {
  return (
    <div className="progress-spark">
      <svg
        viewBox="0 0 100 40"
        width="100%"
        height="100%"
        xmlns="http://www.w3.org/2000/svg"
        className="spark-svg"
      >
        <defs>
          {/* 滤镜缩小，光晕更收敛 */}
          <filter id="glow-blur" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="1" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>
          <filter id="core-glow" x="-100%" y="-100%" width="300%" height="300%">
            <feGaussianBlur stdDeviation="2" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>

          {/* 渐变保持不变 */}
          <linearGradient id="trail-grad" x1="100%" y1="50%" x2="0%" y2="50%">
            <stop offset="0%" stopColor="#d8b4fe" stopOpacity="1" />
            <stop offset="30%" stopColor="#a855f7" stopOpacity="0.8" />
            <stop offset="100%" stopColor="#3b82f6" stopOpacity="0" />
          </linearGradient>

          <linearGradient id="ray-grad" x1="100%" y1="50%" x2="0%" y2="50%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
            <stop offset="40%" stopColor="#c084fc" stopOpacity="0.6" />
            <stop offset="100%" stopColor="#a855f7" stopOpacity="0" />
          </linearGradient>

          <radialGradient id="core-grad" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
            <stop offset="40%" stopColor="#e9d5ff" stopOpacity="1" />
            <stop offset="100%" stopColor="#a855f7" stopOpacity="0.8" />
          </radialGradient>

          {/* 缩小星星尺寸 */}
          <polygon
            id="star-5"
            points="0,-4 1,-1.5 4,-1.5 1.5,0.5 2.5,3 0,1.5 -2.5,3 -1.5,0.5 -4,-1.5 -1,-1.5"
            fill="#fff"
          />
          <path
            id="star-4"
            d="M 0,-5 Q 0,0 5,0 Q 0,0 0,5 Q 0,0 -5,0 Q 0,0 0,-5 Z"
            fill="#fff"
          />
          <circle id="dot" r="1" fill="#00e5ff" />
        </defs>

        {/* ================= 1. 核心光效 (大幅缩小并压扁) ================= */}
        <g>
          {/* 拖尾射线，减少上下跨度 */}
          <path
            d="M 85 20 Q 70 10 40 5 Q 60 15 85 20"
            fill="url(#ray-grad)"
            opacity="0.3"
          />
          <path
            d="M 85 20 Q 70 30 40 35 Q 60 25 85 20"
            fill="url(#ray-grad)"
            opacity="0.3"
          />
          <line
            x1="85"
            y1="20"
            x2="20"
            y2="20"
            stroke="url(#ray-grad)"
            strokeWidth="1.5"
            opacity="0.7"
          />

          {/* 主干拖尾，变细 */}
          <path
            d="M 85 20 Q 70 15 45 18 Q 65 20 45 22 Q 70 25 85 20"
            fill="url(#trail-grad)"
            filter="url(#glow-blur)"
          />

          {/* 核心光球，半径从 8 缩小到 4 */}
          <circle
            cx="85"
            cy="20"
            r="4"
            fill="url(#core-grad)"
            filter="url(#core-glow)"
          />
        </g>

        {/* ================= 2. 星星动画 ================= */}

        {/* 大星星 */}
        <g opacity="0">
          <animateTransform
            attributeName="transform"
            type="translate"
            values="75,15; 40,-5; 10,-20"
            dur="1.5s"
            repeatCount="indefinite"
          />
          <animate
            attributeName="opacity"
            values="0; 1; 0"
            dur="1.5s"
            repeatCount="indefinite"
          />
          <use href="#star-5" transform="scale(1.2)" filter="url(#glow-blur)" />
        </g>

        {/* 另外一颗大星星，飞向下方 */}
        <g opacity="0">
          <animateTransform
            attributeName="transform"
            type="translate"
            values="65,25; 30,35; 0,45"
            dur="1.8s"
            repeatCount="indefinite"
            begin="0.4s"
          />
          <animate
            attributeName="opacity"
            values="0; 1; 0"
            dur="1.8s"
            repeatCount="indefinite"
            begin="0.4s"
          />
          <use href="#star-4" transform="scale(1)" filter="url(#glow-blur)" />
        </g>

        {/* 小星星 */}
        <g opacity="0">
          <animateTransform
            attributeName="transform"
            type="translate"
            values="50,15; 20,10; -10,5"
            dur="1.2s"
            repeatCount="indefinite"
            begin="0.8s"
          />
          <animate
            attributeName="opacity"
            values="0; 0.8; 0"
            dur="1.2s"
            repeatCount="indefinite"
            begin="0.8s"
          />
          <use href="#star-5" transform="scale(0.8)" fill="#e0f7fa" />
        </g>

        {/* 光点群 */}
        <g opacity="0">
          <animateTransform
            attributeName="transform"
            type="translate"
            values="40,20; 10,15; -20,5"
            dur="2s"
            repeatCount="indefinite"
            begin="0.2s"
          />
          <animate
            attributeName="opacity"
            values="0; 1; 0"
            dur="2s"
            repeatCount="indefinite"
            begin="0.2s"
          />
          <use href="#dot" x="0" y="0" />
          <use href="#dot" x="-10" y="8" fill="#a855f7" />
        </g>
      </svg>
    </div>
  );
});
