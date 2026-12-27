export type MediaPreloadMode = 'none' | 'metadata' | 'range';

export interface PreloadMediaOptions {
  mode?: MediaPreloadMode;
  /** range 模式预取字节数，默认 256KB */
  bytes?: number;
  /** 媒体预取超时，默认 6000ms */
  timeoutMs?: number;
  /** 与主播放器保持一致的跨域配置 */
  crossOrigin?: '' | 'anonymous' | 'use-credentials';
  /** 省流/2G 跳过，默认 true */
  respectSaveData?: boolean;
  /** 外部取消信号（卸载/切 audioId 用） */
  signal?: AbortSignal;
}

function shouldSkipMediaPreload(respectSaveData = true): boolean {
  if (typeof navigator === 'undefined') return true;
  const conn = (navigator as any).connection;
  if (!conn) return false;

  if (respectSaveData && conn.saveData) return true;

  const et = conn.effectiveType as string | undefined;
  if (et === 'slow-2g' || et === '2g') return true;

  return false;
}

function isSameOrigin(url: string): boolean {
  try {
    return new URL(url, window.location.href).origin === window.location.origin;
  } catch {
    return false;
  }
}

/**
 * 预取媒体资源（不是只拿 URL）。
 * 失败全部静默，不影响当前播放；只做首段/元数据，不整首下载。
 */
/**
 * metadata 方式预取：创建独立的隐藏 Audio 元素（muted + preload='metadata'）只加载元数据，
 * 触发浏览器对该 URL 的 HTTP 缓存预热。
 *
 * 说明：隐藏元素与主播放元素完全隔离——不连接任何 AudioContext，
 * 不影响主元素播放、不影响 Web Audio 频谱分析（source 按元素缓存）、
 * 不影响 GainNode 淡入淡出（gain 链路只挂在主元素 source 上）。
 */
async function preloadViaMetadata(
  url: string,
  options: PreloadMediaOptions,
  controller: AbortController,
): Promise<void> {
  await new Promise<void>((resolve) => {
    const el = new Audio();
    el.preload = 'metadata';
    el.muted = true;
    if (options.crossOrigin) el.crossOrigin = options.crossOrigin;

    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;

      el.removeEventListener('loadedmetadata', finish);
      el.removeEventListener('canplay', finish);
      el.removeEventListener('error', finish);
      controller.signal.removeEventListener('abort', finish);

      // 释放隐藏元素
      el.src = '';
      el.load();
      resolve();
    };

    el.addEventListener('loadedmetadata', finish, { once: true });
    el.addEventListener('canplay', finish, { once: true });
    el.addEventListener('error', finish, { once: true });
    controller.signal.addEventListener('abort', finish, { once: true });

    el.src = url;
    el.load();
  });
}

export async function preloadMediaResource(
  url: string,
  options: PreloadMediaOptions = {},
): Promise<void> {
  if (typeof window === 'undefined' || !url) return;

  const mode = options.mode ?? 'none';
  if (mode === 'none') return;
  if (shouldSkipMediaPreload(options.respectSaveData ?? true)) return;

  // 内部 controller：统一承接外部 signal 与超时
  const controller = new AbortController();
  const onExternalAbort = () => controller.abort();

  if (options.signal) {
    if (options.signal.aborted) return;
    options.signal.addEventListener('abort', onExternalAbort, {
      once: true,
    });
  }

  const timeoutMs = options.timeoutMs ?? 6000;
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    if (mode === 'range') {
      // fetch 默认 cors；跨域且业务未配置 crossOrigin 时，主 audio 可能靠 no-cors 播放，
      // 但 fetch 会被 CORS 拦截，这里直接跳过避免无意义请求
      if (!isSameOrigin(url) && !options.crossOrigin) return;

      const metadataFallback = () =>
        preloadViaMetadata(url, options, controller);

      const bytes = Math.max(64 * 1024, options.bytes ?? 256 * 1024);
      const credentials =
        options.crossOrigin === 'use-credentials' ? 'include' : 'same-origin';

      const res = await fetch(url, {
        method: 'GET',
        headers: { Range: `bytes=0-${bytes - 1}` },
        signal: controller.signal,
        credentials,
      });

      if (res.status !== 206) {
        // 服务端不支持 Range（无 Content-Range / Accept-Ranges: bytes）：
        // 取消 body，降级为 metadata 方式预取（隐藏 audio 加载元数据，
        // 任何服务端都适用；URL 缓存不受影响）
        try {
          await res.body?.cancel();
        } catch {
          /* ignore */
        }
        return metadataFallback();
      }

      // 读完这一段 Range 响应，促使浏览器写入 HTTP 缓存
      await res.arrayBuffer();
      return;
    }

    if (mode === 'metadata') {
      await preloadViaMetadata(url, options, controller);
    }
  } catch {
    // 静默：预取失败不影响播放
  } finally {
    clearTimeout(timer);
    options.signal?.removeEventListener('abort', onExternalAbort);
  }
}
