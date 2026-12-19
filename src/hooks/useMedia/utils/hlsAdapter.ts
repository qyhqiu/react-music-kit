import type {
  MediaErrorReason,
  SourceAdapter,
  SourceAdapterHandle,
} from '../../../types';

type HlsCtor = any;

export function createHlsSourceAdapter(
  getHls?: () => Promise<HlsCtor> | HlsCtor,
): SourceAdapter {
  return async (el, src, ctx) => {
    const canNative =
      typeof el.canPlayType === 'function' &&
      el.canPlayType('application/vnd.apple.mpegurl') !== '';

    let Hls: HlsCtor;

    try {
      const mod = getHls ? await getHls() : await import('hls.js');
      Hls = (mod as any).default ?? mod;
    } catch {
      // 未安装 hls.js：Safari 等支持原生 HLS 时回退原生播放
      if (canNative) {
        el.src = src;
        el.load();
        return {
          isLive: false,
          destroy: () => {
            el.removeAttribute('src');
            el.load();
          },
        };
      }
      ctx.emitError(
        'MEDIA_ERR_SRC_NOT_SUPPORTED',
        'HLS 播放需要安装 hls.js 或传入 getHls 工厂',
      );
      return;
    }

    if (!Hls?.isSupported?.()) {
      if (canNative) {
        el.src = src;
        el.load();
        return {
          isLive: false,
          destroy: () => {
            el.removeAttribute('src');
            el.load();
          },
        };
      }
      ctx.emitError('MEDIA_ERR_SRC_NOT_SUPPORTED', '当前浏览器不支持 HLS 播放');
      return;
    }

    const hls = new Hls({
      enableWorker: true,
      lowLatencyMode: true,
    });

    const handle: SourceAdapterHandle = {
      isLive: false,
      destroy: () => {
        try {
          hls.destroy();
        } catch {
          /* ignore */
        }
      },
      getLiveSyncPosition: () =>
        typeof hls.liveSyncPosition === 'number' ? hls.liveSyncPosition : null,
      seekToLiveEdge: () => {
        if (
          typeof hls.liveSyncPosition === 'number' &&
          Number.isFinite(hls.liveSyncPosition)
        ) {
          el.currentTime = hls.liveSyncPosition;
          return hls.liveSyncPosition;
        }
        try {
          hls.startLoad?.(-1);
        } catch {
          /* ignore */
        }
        return undefined;
      },
    };

    hls.on(Hls.Events?.MANIFEST_PARSED, () => {
      const live = Boolean(
        hls.liveSyncPosition !== null ||
        hls.levels?.some((level: any) => level.details?.live),
      );
      handle.isLive = live;
      ctx.setLive(live);
    });

    hls.on(Hls.Events?.LEVEL_LOADED, (_event: unknown, data: any) => {
      if (data?.details?.live) {
        handle.isLive = true;
        ctx.setLive(true);
      }
    });

    hls.on(Hls.Events?.ERROR, (_event: unknown, data: any) => {
      if (!data?.fatal) return;

      if (data.type === Hls.ErrorTypes?.NETWORK_ERROR) {
        try {
          hls.startLoad();
          return;
        } catch {
          /* ignore */
        }
      }

      if (data.type === Hls.ErrorTypes?.MEDIA_ERROR) {
        try {
          hls.recoverMediaError();
          return;
        } catch {
          /* ignore */
        }
      }

      ctx.emitError(
        'MEDIA_ERR_NETWORK' as MediaErrorReason,
        `HLS fatal: ${data.details ?? data.type ?? 'unknown'}`,
      );
    });

    hls.loadSource(src);
    hls.attachMedia(el);

    return handle;
  };
}
