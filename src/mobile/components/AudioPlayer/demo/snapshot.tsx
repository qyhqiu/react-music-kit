import { useEffect, useRef } from 'react';
import type { PlayerSnapshot, RestoreSnapshotOptions } from 'react-music-kit';
import { AudioPlayer } from 'react-music-kit/mobile';

const AUDIO_SRC = 'https://storage.360buyimg.com/jdcdkh/SMB/VCG231024564.wav';

// 播放地址服务：入参歌曲、出参可播放 URL；返回 null/undefined 表示无地址
const service = () => Promise.resolve(AUDIO_SRC);

// 业务侧的持久化 key（账号隔离 / 存储介质 / 保存时机均由业务决定，
// kit 只提供 getSnapshot / restoreSnapshot 原子读写）
const STORAGE_KEY = 'music-kit:demo:mobile-snapshot';

const defaultPlayList = [
  {
    id: 36270426,
    name: '来自天堂的魔鬼',
    duration: 245493,
    album: {
      id: 3189002,
      name: '新的心跳',
      picUrl:
        'https://img2.kuwo.cn/star/albumcover/120/s4s25/23/3583322828.jpg',
    },
    artist: {
      id: 7763,
      name: 'G.E.M.邓紫棋',
    },
  },
  {
    id: 449818741,
    name: '光年之外',
    duration: 235505,
    album: {
      id: 35093341,
      name: '光年之外',
      picUrl: 'https://img2.kuwo.cn/star/albumcover/120/s4s25/3/3256475937.jpg',
    },
    artist: {
      id: 7763,
      name: 'G.E.M.邓紫棋',
    },
  },
];

export default () => {
  // onReady 转发的快照操作：业务可长期持有（内部走 ref 永远读最新实现）
  const snapshotRef = useRef<{
    getSnapshot: () => PlayerSnapshot;
    restoreSnapshot: (
      snapshot: Partial<PlayerSnapshot>,
      opts?: RestoreSnapshotOptions,
    ) => void;
  } | null>(null);

  const save = () => {
    const snap = snapshotRef.current?.getSnapshot();
    if (snap) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(snap));
      } catch {
        /* 存储不可用忽略 */
      }
    }
  };

  // 移动 H5 保存时机：beforeunload 在移动端不可靠——
  // 用 pagehide + visibilitychange 兜底（切后台 / 离开页面都会触发）
  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === 'hidden') save();
    };
    window.addEventListener('pagehide', save);
    document.addEventListener('visibilitychange', onHide);
    return () => {
      window.removeEventListener('pagehide', save);
      document.removeEventListener('visibilitychange', onHide);
    };
  }, []);

  return (
    <div style={{ fontSize: 12, color: '#666', paddingBottom: 24 }}>
      <AudioPlayer
        service={service}
        audioId="mobile-snapshot-demo"
        defaultPlayList={defaultPlayList}
        crossOrigin="anonymous"
        onEvent={(event) => {
          // 恢复快照的自动续播被浏览器拦截：意图已回退、进度已恢复，
          // 业务在此提示用户点击播放继续（埋点 / 提示统一走 onEvent）
          if (event.type === 'autoPlayBlocked') {
            console.warn('浏览器拦截了自动续播——点击播放按钮继续');
          }
        }}
        onReady={(actions) => {
          // 组件场景的快照入口：挂载后拿到 getSnapshot / restoreSnapshot
          snapshotRef.current = actions;

          // 恢复上次播放：恢复 = 更新 UI 状态 + 按播放器 autoPlay prop
          // 决定是否续播（下方已传 autoPlay——尝试续播到快照位置）；
          // 浏览器自动播放策略拦截续播时，进度仍会恢复到快照位置
          // （进度条展示快照时间），统一经 onEvent 的 autoPlayBlocked
          // 事件感知（见上方 onEvent）
          const raw = localStorage.getItem(STORAGE_KEY);
          if (raw) {
            try {
              actions.restoreSnapshot(JSON.parse(raw));
            } catch {
              /* 快照损坏忽略 */
            }
          }
        }}
        onPause={save}
        onSongChange={save}
        onEnded={save}
        autoPlay
      />
      <div
        style={{
          marginTop: 12,
          display: 'flex',
          gap: 8,
          justifyContent: 'center',
        }}
      >
        <button type="button" onClick={save} style={{ padding: '6px 14px' }}>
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
          style={{ padding: '6px 14px' }}
        >
          清空快照
        </button>
      </div>
      <div style={{ marginTop: 8, textAlign: 'center', color: '#999' }}>
        播放中刷新页面验证进度记忆（移动端保存走 pagehide / visibilitychange）
      </div>
    </div>
  );
};
