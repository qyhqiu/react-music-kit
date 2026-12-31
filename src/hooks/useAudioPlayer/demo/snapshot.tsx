import { useEffect, useRef } from 'react';
import type { PlayerSnapshot } from 'react-music-kit';
import { useAudioPlayer } from 'react-music-kit/hooks';

const AUDIO_SRC = 'https://storage.360buyimg.com/jdcdkh/SMB/VCG231024564.wav';

const service = () => Promise.resolve(AUDIO_SRC);

// 业务侧的持久化 key（账号隔离 / 存储介质 / 保存时机均由业务决定，
// kit 只提供 getSnapshot / restoreSnapshot 原子读写）
const STORAGE_KEY = 'music-kit:demo:snapshot';

const defaultPlayList = [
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

export default () => {
  const {
    playing,
    currentSong,
    playList,
    onTogglePlay,
    playNext,
    onSeek,
    getSnapshot,
    restoreSnapshot,
  } = useAudioPlayer({
    service,
    defaultPlayList,
    audioId: 'snapshot-demo',
  });

  // 页面卸载时保存快照（此处用 localStorage 演示；跨端同步 = 把 JSON 传到另一端 restore）
  useEffect(() => {
    const save = () => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(getSnapshot()));
      } catch {
        /* 存储不可用忽略 */
      }
    };
    window.addEventListener('beforeunload', save);
    return () => window.removeEventListener('beforeunload', save);
  }, [getSnapshot]);

  // 挂载后恢复上次播放（不自动播放：停在恢复的位置）
  const restoredRef = useRef(false);
  useEffect(() => {
    if (restoredRef.current) return;
    restoredRef.current = true;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        restoreSnapshot(JSON.parse(raw) as Partial<PlayerSnapshot>);
      }
    } catch {
      /* 快照损坏忽略 */
    }
  }, [restoreSnapshot]);

  return (
    <div style={{ fontSize: 12, color: '#666' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        <button type="button" onClick={onTogglePlay}>
          {playing ? '暂停' : '播放'}
        </button>
        <button type="button" onClick={playNext}>
          下一首
        </button>
        <button type="button" onClick={() => onSeek(60)}>
          跳到 60s
        </button>
        <button
          type="button"
          onClick={() => {
            try {
              localStorage.setItem(STORAGE_KEY, JSON.stringify(getSnapshot()));
            } catch {
              /* ignore */
            }
          }}
        >
          立即保存快照
        </button>
        <button
          type="button"
          onClick={() => {
            try {
              localStorage.removeItem(STORAGE_KEY);
            } catch {
              /* ignore */
            }
          }}
        >
          清空快照
        </button>
      </div>
      <div style={{ marginTop: 8 }}>
        当前：{currentSong?.name ?? '未播放'} · 列表 {playList.length} 首 ·
        {playing ? ' 播放中' : ' 已暂停'}（刷新页面验证进度记忆）
      </div>
      <div>{JSON.stringify(getSnapshot())}</div>
    </div>
  );
};
