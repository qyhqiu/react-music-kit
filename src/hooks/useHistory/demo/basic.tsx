import { useState } from 'react';
import type { PlayUrlService, SongItem } from 'react-music-kit';
import type { HistoryStorage, PlayHistoryRecord } from 'react-music-kit/hooks';
import {
  useAudioPlayer,
  useHistory,
  usePlayerActions,
} from 'react-music-kit/hooks';

const AUDIO_SRC = 'https://storage.360buyimg.com/jdcdkh/SMB/VCG231024564.wav';

const service: PlayUrlService = async () => AUDIO_SRC;

// Web 平台存储适配：localStorage 是字符串型存储，JSON 序列化由业务适配器负责
// （kit 直接读写 PlayHistoryRecord[]，不做序列化）。
// ⚠️ 需放在模块级，保证引用稳定（勿在组件内内联创建）。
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

const DEMO_ACCOUNTS = [
  { id: 'user:123', name: '账号 A' },
  { id: 'user:456', name: '账号 B' },
];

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

const AUDIO_ID = 'history-demo';

// demo 歌曲缓存：把历史里存的 id 解析回 SongItem
// （业务侧用自己的歌曲缓存 / service 解析，kit 不内置）
function resolveSongById(id: number): SongItem | undefined {
  return defaultPlayList.find((song) => song.id === id);
}

const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);

function formatTime(ms: number): string {
  const d = new Date(ms);
  return `${d.getHours()}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

export default function Demo() {
  const [userId, setUserId] = useState<string | null>(DEMO_ACCOUNTS[0].id);

  // 播放历史：实例按 namespace（账号）隔离，切换账号自动换实例 + 重新 hydrate；
  // 登出传 null：卸载实例 + flush 落盘，返回空数据
  const history = useHistory({
    namespace: userId,
    storage: webHistoryStorage,
    storageKey: userId ? `app:history:${userId}` : undefined,
    recentLimit: 10,
  });

  const { onTogglePlay, playNext, playList } = useAudioPlayer({
    service,
    defaultPlayList,
    audioId: AUDIO_ID,
    // 自定义历史入库阈值（默认 30s / 0.3，业界有效播放口径）：播放 2s 即达标
    behaviors: { history: { minPlayMs: 2000 } },
    // 有效播放达标（behaviors.history 阈值）→ 写入播放历史
    onEvent: (event) => {
      if (event.type === 'played') {
        history.addRecord({
          song: event.song,
          playedMs: event.playedMs,
          thresholdMs: event.thresholdMs,
          context: {
            playlistId: 'demo-playlist',
            // 记录当时的播放队列（点击历史可恢复）
            queueSongIds: playList.map((song) => song.id),
          },
        });
      }
    },
  });

  const { addSongsAndPlay, switchToPlaylistSong } = usePlayerActions(AUDIO_ID);

  // 点击历史：恢复当时的队列并定位到该歌曲
  const restoreRecord = (record: PlayHistoryRecord) => {
    const queue = (record.context?.queueSongIds ?? [])
      .map(resolveSongById)
      .filter((song): song is SongItem => Boolean(song));
    if (queue.length) {
      addSongsAndPlay(queue); // 重建队列并开始播放
      switchToPlaylistSong(record.song); // 定位到历史歌曲
    } else {
      switchToPlaylistSong(record.song); // 无队列上下文：单曲恢复
    }
  };

  return (
    <div style={{ fontSize: 12, color: '#666' }}>
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 8,
          alignItems: 'center',
        }}
      >
        <span>
          当前账号：
          {userId
            ? DEMO_ACCOUNTS.find((account) => account.id === userId)?.name
            : '未登录'}
        </span>
        {DEMO_ACCOUNTS.map((account) => (
          <button
            key={account.id}
            type="button"
            onClick={() => setUserId(account.id)}
          >
            切换{account.name}
          </button>
        ))}
        <button type="button" onClick={() => setUserId(null)}>
          登出
        </button>
      </div>

      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 8,
          alignItems: 'center',
          marginTop: 12,
        }}
      >
        <button type="button" onClick={onTogglePlay}>
          播放 / 暂停
        </button>
        <button type="button" onClick={playNext}>
          下一首
        </button>
        <button
          type="button"
          onClick={() =>
            history.addRecord({
              song: defaultPlayList[0],
              playedMs: 5000,
              context: {
                playlistId: 'demo-playlist',
                queueSongIds: defaultPlayList.map((song) => song.id),
              },
            })
          }
        >
          手动入库一首（不经过播放）
        </button>
        <span>播放超过 2s 自动入库（behaviors.history 自定义阈值）</span>
      </div>

      <div style={{ marginTop: 12 }}>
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
                {item.song.name} · 累计 {item.playCount} 次 · 累计播放{' '}
                {Math.round(item.totalPlayedMs / 1000)}s · 最后{' '}
                {formatTime(item.lastPlayedAt)}
                <button
                  type="button"
                  style={{ marginLeft: 8 }}
                  onClick={() => history.removeSong(item.song.id)}
                >
                  删除该歌
                </button>
              </li>
            ))
          ) : (
            <li>暂无记录，播放超过 2s 或点击「手动入库」试试</li>
          )}
        </ul>
      </div>

      <div style={{ marginTop: 12 }}>
        <strong>完整流水（{history.records.length}）</strong>
        <ul style={{ marginTop: 8 }}>
          {history.records.map((record) => (
            <li key={record.recordId}>
              {record.song.name} · {formatTime(record.playedAt)} · 播放{' '}
              {Math.round((record.playedMs ?? 0) / 1000)}s
              <button
                type="button"
                style={{ marginLeft: 8 }}
                onClick={() => restoreRecord(record)}
              >
                恢复
              </button>
              <button
                type="button"
                style={{ marginLeft: 8 }}
                onClick={() => history.removeRecord(record.recordId)}
              >
                删除该条
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
