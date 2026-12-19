import type { MediaType } from '../../../types';

export type CreateMediaOptions = {
  /** 媒体元素类型：audio 或 video */
  tag: MediaType;
  /**
   * 是否强制用 document.createElement 创建（video 恒为 true，无 new Video() 构造器；
   * audio 默认 false，优先 new Audio()）。
   */
  useH5Tag?: boolean;
  crossOrigin?: '' | 'anonymous' | 'use-credentials';
  src?: string;
  /**
   * 预加载策略，默认 "auto"。
   * 注意：autoPlay 时的 none→auto 提升由上层（useMedia 初始化 / switchSrc 切源 /
   * usePropSync 动态同步）通过 utils/preload.ts#resolvePreload 统一完成，
   * 此处只忠实透传，不做任何 autoPlay 判断（保持纯工厂职责）。
   */
  preload?: 'none' | 'metadata' | 'auto';
};

export type CreatedMedia = {
  el: HTMLMediaElement;
  /** 是否用 document.createElement 创建（卸载时若已挂载需从 DOM 摘除） */
  useH5Tag: boolean;
};

export function createMediaElement(
  opts: CreateMediaOptions,
): CreatedMedia | null {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return null;
  }

  // video 没有 new Video() 构造器，恒走 DOM 元素；
  // audio 仅在显式要求或环境不支持 new Audio() 时走 DOM 元素
  const useH5Tag =
    opts.tag === 'video' ||
    opts.useH5Tag === true ||
    typeof Audio === 'undefined';

  let el: HTMLMediaElement;
  if (useH5Tag) {
    const tagEl = document.createElement(opts.tag);
    tagEl.dataset.mediaPlayer = 'useMedia';
    // video 不自动挂载（离屏）：位置与宽高由业务容器决定（useMedia 的 container
    // 挂载 effect 或业务自行 append）；audio 挂 body（不可见，无影响）
    if (opts.tag === 'audio') {
      document.body.appendChild(tagEl);
    }
    el = tagEl;
  } else {
    el = new Audio();
  }

  // ==========================================
  // 1. 核心属性设置（统一用 setAttribute 兼容部分老旧 WebView）
  // ==========================================
  // preload 必须在 src 之前设置，资源选择算法才会读到提示
  el.setAttribute('preload', opts.preload || 'auto');

  // crossOrigin 也必须在 src 之前设置，首次资源请求才会带 CORS 模式
  if (opts.crossOrigin) {
    el.crossOrigin = opts.crossOrigin;
  }

  // ==========================================
  // 2. 移动端 / AirPlay / 内联播放兼容
  //    （playsinline 对 iOS 内联 video 必需，对 audio 无副作用）
  // ==========================================
  el.setAttribute('playsinline', 'true');
  el.setAttribute('webkit-playsinline', 'true');
  el.setAttribute('x5-playsinline', 'true');
  el.setAttribute('x-webkit-airplay', 'allow');

  // ==========================================
  // 3. 赋值媒体源
  // ==========================================
  if (opts.src) {
    el.src = opts.src;
  }

  return { el, useH5Tag };
}
