import { useMemo, useRef, useState } from 'react';
import { AudioVisualizer, type SongItem } from 'react-music-kit';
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
  {
    id: 144381,
    name: '心太软',
    duration: 352000,
    album: { id: 14429, name: '心太软' },
    artist: { id: 4895, name: '任贤齐' },
  },
];

interface FetchLog {
  id: number;
  songId: number;
  songName: string;
  startAt: number;
  costMs?: number;
  aborted?: boolean;
  from: 'play' | 'preload';
}

export default () => {
  const [enabled, setEnabled] = useState(true);
  const [triggerRatio, setTriggerRatio] = useState(0.8);
  const [remainingSeconds, setRemainingSeconds] = useState(5);
  const [cacheTtlMs, setCacheTtlMs] = useState(5 * 60 * 1000);
  const [simulateDelayMs, setSimulateDelayMs] = useState(300);

  const [logs, setLogs] = useState<FetchLog[]>([]);
  const seqRef = useRef(0);
  const logMapRef = useRef(new Map<number, FetchLog>());

  const pushLog = (log: FetchLog) => {
    logMapRef.current.set(log.id, log);
    setLogs((prev) => [log, ...prev].slice(0, 30));
  };

  const updateLog = (id: number, patch: Partial<FetchLog>) => {
    const prev = logMapRef.current.get(id);
    if (!prev) return;
    const next = { ...prev, ...patch };
    logMapRef.current.set(id, next);
    setLogs((list) => list.map((item) => (item.id === id ? next : item)));
  };

  // 包装 service：记录每次请求 + 可模拟弱网延迟 + 支持 AbortSignal
  const fetchPlayUrl = async (
    song: SongItem,
    options?: { signal?: AbortSignal },
  ) => {
    const logId = ++seqRef.current;
    const startAt = Date.now();

    // 粗略判断来源：预加载通常由 hook 内部触发，这里通过调用栈/时机无法可靠区分，
    // 用“当前是否在播放且请求的是非当前曲”来近似展示，实际以日志顺序为准
    pushLog({
      id: logId,
      songId: song.id,
      songName: song.name,
      startAt,
      from: 'preload',
    });

    try {
      if (simulateDelayMs > 0) {
        await new Promise<void>((resolve, reject) => {
          const timer = setTimeout(resolve, simulateDelayMs);
          options?.signal?.addEventListener(
            'abort',
            () => {
              clearTimeout(timer);
              reject(new DOMException('Aborted', 'AbortError'));
            },
            { once: true },
          );
        });
      }

      if (options?.signal?.aborted) {
        throw new DOMException('Aborted', 'AbortError');
      }

      updateLog(logId, { costMs: Date.now() - startAt, aborted: false });
      return `${AUDIO_URL}?songId=${song.id}`;
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        updateLog(logId, { costMs: Date.now() - startAt, aborted: true });
        throw error;
      }
      updateLog(logId, { costMs: Date.now() - startAt, aborted: false });
      return null;
    }
  };

  const {
    audioEl,
    playing,
    currentSong,
    currentTime,
    duration,
    playMode,
    onTogglePlay,
    playPrev,
    playNext,
    onSwitchPlayMode,
    onSeek,
  } = useAudioPlayer({
    audioId: 'demo-preload-next',
    service: fetchPlayUrl,
    defaultPlayList,
    crossOrigin: 'anonymous',
    behaviors: {
      fade: {
        enabled: true,
        // 放大时长便于听出效果
        fadeInDuration: 600,
        fadeOutDuration: 400,
        switchFadeOutDuration: 250,
      },

      preloadNext: {
        enabled,
        triggerRatio,
        remainingSeconds,
        cacheTtlMs,
        timeoutMs: 4000,
        maxCacheSize: 3,
      },
    },
    onEvent: (event) => {
      if (event.type === 'songChange') {
        // 切歌日志：方便对照是否命中预加载（命中时不会新增 service 调用）
        // 这里只保留控制台输出，页面下方通过日志列表对照
        // eslint-disable-next-line no-console
        console.log(
          '[preload-demo] songChange:',
          event.prevSong?.id,
          '->',
          event.song?.id,
        );
      }
    },
  });

  const progressPercent = useMemo(() => {
    if (!duration) return 0;
    return Math.min(100, Math.max(0, (currentTime / duration) * 100));
  }, [currentTime, duration]);

  const remaining = Math.max(0, duration - currentTime);

  const clearLogs = () => {
    seqRef.current = 0;
    logMapRef.current.clear();
    setLogs([]);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div>
        <p>Demo 操作建议:</p>
        <p>
          1、验证预加载触发：点“播放”，然后点“跳到 75%”或“跳到剩余 4s”，等待约
          simulateDelayMs 后，日志应出现下一首的 service
          请求，而当前曲没有重新请求。
        </p>
        <p>
          2、验证缓存复用：预加载完成后点“下一首”，日志中不应再出现该曲的
          service 请求（直接命中缓存）
        </p>
        <p>
          3、验证随机模式：切到 random，预加载会按 peekShuffleSongId
          预测下一首；多次切歌会发现预加载的歌曲与 playNext
          实际切到的歌曲一致，且洗牌顺序未被打乱
        </p>
        <p>
          4、验证单曲/顺序末首：切到 single，进度到 90%
          不应出现预加载请求；order 模式播到最后一首时也不应预加载
        </p>
        <p>
          5、验证弱网/超时：把“模拟接口延迟”拉到 大于 4000ms（超过
          timeoutMs），预加载请求会被 abort，日志显示“已
          Abort”；再点下一首会重新走 service 并正常加载
        </p>
        <p>验证关闭开关：取消“启用预加载”，进度到阈值不再出现后台请求</p>
      </div>
      <p>
        {currentSong?.name ?? '暂无歌曲'}（{playing ? '播放中' : '已暂停'}）
      </p>
      <p>
        {currentTime.toFixed(1)}s / {duration.toFixed(1)}s · 剩余{' '}
        {remaining.toFixed(1)}s · 进度 {progressPercent.toFixed(1)}%
      </p>
      <p>
        模式：{playMode}
        （单曲/顺序末首不会预加载；随机仅预测不推进队列）
      </p>

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button onClick={playPrev}>上一首</button>
        <button onClick={onTogglePlay}>{playing ? '暂停' : '播放'}</button>
        <button onClick={playNext}>下一首</button>
        <button onClick={onSwitchPlayMode}>切换模式</button>
        <button onClick={() => onSeek(Math.max(0, duration * 0.75))}>
          跳到 75%
        </button>
        <button onClick={() => onSeek(Math.max(0, duration - 4))}>
          跳到剩余 4s
        </button>
        <button onClick={clearLogs}>清空日志</button>
      </div>

      <fieldset>
        <legend>预加载配置</legend>
        <label>
          <input
            type="checkbox"
            checked={enabled}
            onChange={(e) => setEnabled(e.target.checked)}
          />
          启用预加载
        </label>
        <div>
          triggerRatio：{triggerRatio}
          <input
            type="range"
            min={0.1}
            max={0.95}
            step={0.05}
            value={triggerRatio}
            onChange={(e) => setTriggerRatio(Number(e.target.value))}
          />
        </div>
        <div>
          remainingSeconds：{remainingSeconds}s
          <input
            type="range"
            min={1}
            max={30}
            step={1}
            value={remainingSeconds}
            onChange={(e) => setRemainingSeconds(Number(e.target.value))}
          />
        </div>
        <div>
          cacheTtlMs：{Math.round(cacheTtlMs / 1000)}s
          <input
            type="range"
            min={5}
            max={600}
            step={5}
            value={cacheTtlMs / 1000}
            onChange={(e) => setCacheTtlMs(Number(e.target.value) * 1000)}
          />
        </div>
        <div>
          模拟接口延迟：{simulateDelayMs}ms
          <input
            type="range"
            min={0}
            max={2000}
            step={100}
            value={simulateDelayMs}
            onChange={(e) => setSimulateDelayMs(Number(e.target.value))}
          />
        </div>
      </fieldset>

      <h4>service 调用日志（最新在上）</h4>
      <p style={{ fontSize: 12, color: '#666' }}>
        播放到阈值后应看到下一首的请求提前出现；随后点“下一首”若命中缓存，不应新增该曲请求。
        随机模式下预加载只 peek，不会打乱顺序。
      </p>
      <ul
        style={{ maxHeight: 260, overflow: 'auto', margin: 0, paddingLeft: 18 }}
      >
        {logs.map((log) => (
          <li key={log.id} style={{ fontSize: 12 }}>
            #{log.id} · songId={log.songId}（{log.songName}） ·
            {log.costMs != null ? ` ${log.costMs}ms` : ' 请求中…'} ·
            {log.aborted ? ' 已 Abort' : ' 完成'}
          </li>
        ))}
        {!logs.length && <li style={{ fontSize: 12 }}>暂无调用</li>}
      </ul>
      <AudioVisualizer mediaEl={audioEl} mode="bars" />
    </div>
  );
};
