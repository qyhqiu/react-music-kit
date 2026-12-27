import { useMemo, useState } from 'react';
import type { SongItem } from 'react-music-kit';
import { useAudioPlayer } from 'react-music-kit/hooks';

const AUDIO_URL = 'https://storage.360buyimg.com/jdcdkh/SMB/VCG231024564.wav';

const defaultPlayList: SongItem[] = [
  {
    id: 36270426,
    name: '来自天堂的魔鬼',
    duration: 245493,
    album: { id: 3189002, name: '新的心跳' },
    artist: { id: 7763, name: 'G.E.M.邓紫棋' },
  },
  {
    id: 449818741,
    name: '光年之外',
    duration: 235505,
    album: { id: 35093341, name: '光年之外' },
    artist: { id: 7763, name: 'G.E.M.邓紫棋' },
  },
  {
    id: 144380,
    name: '天涯',
    duration: 328040,
    album: { id: 14428, name: '为爱走天涯' },
    artist: { id: 4895, name: '任贤齐' },
  },
];

type MediaPreload = 'none' | 'metadata' | 'range';

export default function Demo() {
  const [mode, setMode] = useState<MediaPreload>('metadata');
  const [bytes, setBytes] = useState(256 * 1024);
  const [urlLogs, setUrlLogs] = useState<string[]>([]);

  // 包装 service：记录 URL 预取调用（媒体预取发生在 URL 预取成功之后）
  const fetchPlayUrl = async (
    song: SongItem,
    options?: { signal?: AbortSignal },
  ) => {
    const now = new Date().toLocaleTimeString();
    setUrlLogs((prev) =>
      [`${now} · URL 预取 → songId=${song.id}（${song.name}）`, ...prev].slice(
        0,
        12,
      ),
    );

    // 支持取消
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(resolve, 200);
      options?.signal?.addEventListener(
        'abort',
        () => {
          clearTimeout(timer);
          reject(new DOMException('Aborted', 'AbortError'));
        },
        { once: true },
      );
    });

    return `${AUDIO_URL}?songId=${song.id}`;
  };

  const {
    currentSong,
    currentTime,
    duration,
    playing,
    onTogglePlay,
    playNext,
    playPrev,
    onSeek,
  } = useAudioPlayer({
    audioId: 'demo-preload-media',
    service: fetchPlayUrl,
    defaultPlayList,
    behaviors: {
      preloadNextConfig: {
        enabled: true,
        // 媒体预取：URL 预取成功后的可选增强
        mediaPreload: mode,
        mediaPreloadBytes: bytes,
        mediaPreloadTimeoutMs: 6000,
        // 省流模式 / 2G 网络自动跳过
        mediaPreloadRespectSaveData: true,
      },
    },
  });

  const progressPercent = useMemo(() => {
    if (!duration) return 0;
    return Math.min(100, Math.max(0, (currentTime / duration) * 100));
  }, [currentTime, duration]);

  // 从 performance resource entries 观察媒体预取是否真实发起
  const resources = useMemo(() => {
    if (typeof performance === 'undefined') return [];
    const entries = performance.getEntriesByType(
      'resource',
    ) as PerformanceResourceTiming[];
    return entries
      .filter((entry) => entry.name.includes('VCG231024564'))
      .map((entry) => ({
        initiator: entry.initiatorType,
        bytes: entry.transferSize,
        url: entry.name,
      }))
      .slice(-8);
  }, [urlLogs]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <p style={{ fontSize: 12, color: '#666' }}>
        媒体预取是 URL 预取的**可选增强**：URL 预取（缓存播放地址）始终先执行，
        拿到下一首 URL 后再按 <code>mediaPreload</code> 模式预热媒体数据——
        <code>metadata</code> 用隐藏 audio 加载元数据（任何服务端适用）；
        <code>range</code> 用 fetch Range 预取首段字节（需服务端支持 206，
        不支持时自动降级 metadata）；<code>none</code> 只缓存 URL。
      </p>

      <p>
        {currentSong?.name ?? '暂无歌曲'}（{playing ? '播放中' : '已暂停'}）·
        进度 {progressPercent.toFixed(1)}%
      </p>

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button onClick={playPrev}>上一首</button>
        <button onClick={onTogglePlay}>播放 / 暂停</button>
        <button onClick={playNext}>下一首</button>
        <button onClick={() => onSeek(Math.max(0, duration * 0.75))}>
          跳到 75%（触发预取）
        </button>
      </div>

      <fieldset>
        <legend>媒体预取配置（behaviors.preloadNextConfig）</legend>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {(['none', 'metadata', 'range'] as const).map((item) => (
            <label key={item}>
              <input
                type="radio"
                checked={mode === item}
                onChange={() => setMode(item)}
              />
              {item}
            </label>
          ))}
        </div>
        {mode === 'range' && (
          <div>
            mediaPreloadBytes：{Math.round(bytes / 1024)}KB
            <input
              type="range"
              min={64}
              max={2048}
              step={64}
              value={bytes / 1024}
              onChange={(e) => setBytes(Number(e.target.value) * 1024)}
            />
          </div>
        )}
      </fieldset>

      <div>
        <h4>URL 预取日志（最新在上）</h4>
        <ul style={{ maxHeight: 160, overflow: 'auto', paddingLeft: 18 }}>
          {urlLogs.map((item, index) => (
            <li key={index} style={{ fontSize: 12 }}>
              {item}
            </li>
          ))}
          {!urlLogs.length && <li style={{ fontSize: 12 }}>暂无调用</li>}
        </ul>
      </div>

      <div>
        <h4>媒体资源请求（performance resource entries）</h4>
        <p style={{ fontSize: 12, color: '#666' }}>
          进度到阈值后点「查看资源请求」：<code>range</code> 模式出现
          initiatorType 为 <code>fetch</code> 的请求；<code>metadata</code>{' '}
          模式出现 <code>media</code> / <code>audio</code> 的请求（另可打开
          Network 面板对照）。
        </p>
        <ul style={{ paddingLeft: 18 }}>
          {resources.map((item, index) => (
            <li key={index} style={{ fontSize: 12 }}>
              [{item.initiator}] {item.bytes}B · {item.url}
            </li>
          ))}
          {!resources.length && <li style={{ fontSize: 12 }}>暂无资源记录</li>}
        </ul>
      </div>
    </div>
  );
}
