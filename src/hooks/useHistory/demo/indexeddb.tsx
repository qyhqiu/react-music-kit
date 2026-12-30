import { useEffect, useState } from 'react';
import type { PlayUrlService, SongItem } from 'react-music-kit';
import type { HistoryStorage, PlayHistoryRecord } from 'react-music-kit/hooks';
import { useAudioPlayer, useHistory } from 'react-music-kit/hooks';

const AUDIO_SRC = 'https://storage.360buyimg.com/jdcdkh/SMB/VCG231024564.wav';

const service: PlayUrlService = async () => AUDIO_SRC;

// ---- IndexedDB 存储适配 ----
// IndexedDB 原生支持结构化数据：直接存取 PlayHistoryRecord[] 对象数组，
// 无需 JSON 序列化，DevTools 中可展开查看。
// HistoryStorage 支持 Promise 异步返回：hydrate / 写回异步完成；
// 容量远大于 localStorage（约 5MB 上限），适合大数据量历史。
// 也可用 idb-keyval 库替代下面的手写实现。
const DB_NAME = 'app:history-db';
const STORE_NAME = 'kv';

function openHistoryDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(STORE_NAME)) {
        req.result.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function idbRequest<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

/** ⚠️ 模块级定义，保证引用稳定（勿在组件内内联创建） */
const idbStorage: HistoryStorage = {
  async getItem(key) {
    const db = await openHistoryDb();
    try {
      const value = (await idbRequest(
        db.transaction(STORE_NAME, 'readonly').objectStore(STORE_NAME).get(key),
      )) as PlayHistoryRecord[] | undefined;
      return value ?? null;
    } finally {
      db.close();
    }
  },
  async setItem(key, value) {
    const db = await openHistoryDb();
    try {
      await idbRequest(
        db
          .transaction(STORE_NAME, 'readwrite')
          .objectStore(STORE_NAME)
          .put(value, key),
      );
    } finally {
      db.close();
    }
  },
  async removeItem(key) {
    const db = await openHistoryDb();
    try {
      await idbRequest(
        db
          .transaction(STORE_NAME, 'readwrite')
          .objectStore(STORE_NAME)
          .delete(key),
      );
    } finally {
      db.close();
    }
  },
};

const DEMO_USER_ID = 'user:123';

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

const AUDIO_ID = 'history-idb-demo';

const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);

function formatTime(ms: number): string {
  const d = new Date(ms);
  return `${d.getHours()}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

export default function Demo() {
  // 存储自检：隐私模式 / 沙箱 iframe 下 IndexedDB 会被浏览器禁用，
  // 此时历史自动降级为纯内存（写入失败静默兜底）
  const [idbStatus, setIdbStatus] = useState('IndexedDB 检测中…');

  useEffect(() => {
    let cancelled = false;
    openHistoryDb()
      .then((db) => {
        db.close();
        if (!cancelled) {
          setIdbStatus(`IndexedDB 可用：${DB_NAME} / ${STORE_NAME}`);
        }
      })
      .catch(() => {
        if (!cancelled) setIdbStatus('IndexedDB 不可用：历史仅内存生效');
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // 与基础用法唯一区别：storage 换成 IndexedDB 适配。
  // hydrate / 写回异步完成，用法与 localStorage 完全一致。
  const history = useHistory({
    namespace: DEMO_USER_ID,
    storage: idbStorage,
    storageKey: `app:history-db:${DEMO_USER_ID}`,
    recentLimit: 10,
  });

  const { onTogglePlay, playNext } = useAudioPlayer({
    service,
    defaultPlayList,
    audioId: AUDIO_ID,
    // 自定义历史入库阈值（默认 30s / 0.3）：播放 2s 即达标
    behaviors: { history: { minPlayMs: 2000 } },
    onEvent: (event) => {
      if (event.type === 'played') {
        history.addRecord({
          song: event.song,
          playedMs: event.playedMs,
          thresholdMs: event.thresholdMs,
          context: { playlistId: 'demo-playlist' },
        });
      }
    },
  });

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
              context: { playlistId: 'demo-playlist' },
            })
          }
        >
          手动入库一首（不经过播放）
        </button>
        <span>播放超过 2s 自动入库</span>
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
                onClick={() => history.removeRecord(record.recordId)}
              >
                删除该条
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div style={{ marginTop: 12, color: '#999' }}>
        <div>{idbStatus}（DevTools → Application → IndexedDB 查看）</div>
        <div>
          历史仅写 IndexedDB；localStorage 中的 player-store_* 是 useAudioPlayer
          播放器自身的持久化，与历史无关。
        </div>
      </div>
    </div>
  );
}
