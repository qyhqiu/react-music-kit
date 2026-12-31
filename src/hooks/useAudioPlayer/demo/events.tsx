import { useState } from 'react';
import type { PlayUrlService, SongItem } from 'react-music-kit';
import type { HistoryStorage, PlayHistoryRecord } from 'react-music-kit/hooks';
import { useAudioPlayer, useHistory } from 'react-music-kit/hooks';

const AUDIO_SRC = 'https://storage.360buyimg.com/jdcdkh/SMB/VCG231024564.wav';

const service: PlayUrlService = async () => AUDIO_SRC;

const DEMO_USER_ID = 'user:123';

// Web 平台存储适配：localStorage 是字符串型存储，JSON 序列化由业务适配器负责
// （kit 直接读写 PlayHistoryRecord[]，不做序列化）
const webHistoryStorage: HistoryStorage = {
  getItem: (key) => {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as PlayHistoryRecord[];
    } catch {
      return null; // 损坏数据按无历史处理
    }
  },
  setItem: (key, value) =>
    window.localStorage.setItem(key, JSON.stringify(value)),
  removeItem: (key) => window.localStorage.removeItem(key),
};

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
];

const AUDIO_ID = 'events-demo';

function formatEvent(event: { type: string; [key: string]: unknown }): string {
  switch (event.type) {
    case 'played':
    case 'play':
    case 'pause':
    case 'ended':
    case 'autoPlayBlocked':
      return `${event.type} · ${(event.song as SongItem | null)?.name ?? '-'}`;
    case 'seek':
      return `seek · ${event.time}s · ${(event.song as SongItem | null)?.name ?? '-'}`;
    case 'buffering':
      return 'buffering · 缓冲中';
    case 'bufferingEnd':
      return 'bufferingEnd · 缓冲结束';
    case 'ready':
      return 'ready · 可播放';
    case 'seeked':
      return `seeked · ${event.currentTime}s`;
    case 'rateChange':
      return `rateChange · ${event.playbackRate}x`;
    case 'volumeChange':
      return `volumeChange · ${event.volume}`;
    case 'durationChange':
      return `durationChange · ${event.duration}s`;
    case 'error':
      return `error · ${event.code} · ${event.message}`;
    case 'songChange':
      return `songChange · ${
        (event.prevSong as SongItem | null)?.name ?? '-'
      } → ${(event.song as SongItem | null)?.name ?? '-'}`;
    case 'modeChange':
      return `modeChange · ${(event.prevMode as { title?: string })?.title ?? '-'} → ${
        (event.mode as { title?: string })?.title ?? '-'
      }`;
    case 'media':
      return `media · ${(event.event as { type: string })?.type}`;
    default:
      return event.type;
  }
}

export default function Demo() {
  const [events, setEvents] = useState<string[]>([]);

  const push = (event: { type: string; [key: string]: unknown }) =>
    setEvents((prev) => [formatEvent(event), ...prev].slice(0, 12));

  // 播放历史：按账号 namespace 隔离，storage / storageKey 由业务注入；
  // 登出时传 namespace: null（自动卸载实例 + flush 落盘）
  const history = useHistory({
    namespace: DEMO_USER_ID,
    storage: webHistoryStorage,
    storageKey: `app:history:${DEMO_USER_ID}`,
  });

  const { onTogglePlay, playNext, playPrev, onSeek, onSwitchPlayMode } =
    useAudioPlayer({
      service,
      defaultPlayList,
      audioId: AUDIO_ID,
      // 统一业务事件：埋点 / 统计 / 业务联动（如 analytics.track）
      onEvent: (event) => {
        push(event);
        // 有效播放达标 → 写入播放历史
        if (event.type === 'played') {
          history.addRecord({
            song: event.song,
            playedMs: event.playedMs,
            thresholdMs: event.thresholdMs,
            context: { playlistId: 'demo-playlist' },
          });
        }
      },
      // 或者直接使用快捷回调（内部同样会触发 onEvent）
      onPlay: (song) => push({ type: 'play(shortcut)', song }),
      onPause: (song) => push({ type: 'pause(shortcut)', song }),
      onEnded: (song) => push({ type: 'ended(shortcut)', song }),
      onSeek: (time, song) => push({ type: 'seek(shortcut)', time, song }),
      onSongChange: (song, prevSong) =>
        push({ type: 'songChange(shortcut)', song, prevSong }),
      onModeChange: (mode, prevMode) =>
        push({ type: 'modeChange(shortcut)', mode, prevMode }),
    });

  return (
    <div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        <button type="button" onClick={playPrev}>
          上一首
        </button>
        <button type="button" onClick={onTogglePlay}>
          播放 / 暂停
        </button>
        <button type="button" onClick={playNext}>
          下一首
        </button>
        <button type="button" onClick={() => onSeek(30)}>
          跳到 30s
        </button>
        <button type="button" onClick={onSwitchPlayMode}>
          切换模式
        </button>
      </div>

      <div style={{ marginTop: 12, fontSize: 12, color: '#666' }}>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <strong>最近播放（{history.recentList.length}）</strong>
          <button type="button" onClick={history.clear}>
            清空历史
          </button>
        </div>
        <ul style={{ marginTop: 8 }}>
          {history.recentList.length ? (
            history.recentList.map((item) => (
              <li key={item.song.id}>
                {item.song.name} · 累计 {item.playCount} 次
                <button
                  type="button"
                  style={{ marginLeft: 8 }}
                  onClick={() => history.removeSong(item.song.id)}
                >
                  删除
                </button>
              </li>
            ))
          ) : (
            <li>暂无记录，播放超过 3s 后自动入库</li>
          )}
        </ul>
      </div>

      <ul style={{ marginTop: 12, fontSize: 12, color: '#666' }}>
        {events.length
          ? events.map((item, index) => <li key={index}>{item}</li>)
          : '暂无事件，试试上面的按钮'}
      </ul>
    </div>
  );
}
