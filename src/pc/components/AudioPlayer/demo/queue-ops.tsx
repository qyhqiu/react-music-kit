import { useState } from 'react';
import { AudioPlayer } from 'react-music-kit';
import { usePlayerActions, usePlayerStore } from 'react-music-kit/hooks';
import {
  selectPlayList,
  selectPlayMode,
  selectShuffleOrder,
} from 'react-music-kit/selectors';

const AUDIO_SRC = 'https://storage.360buyimg.com/jdcdkh/SMB/VCG231024564.wav';

const service = () => Promise.resolve(AUDIO_SRC);

// 歌曲池：初始列表取前 3 首，剩余用于「插入」演示
const SONG_POOL = [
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
    id: 209643,
    name: '日不落',
    duration: 228506,
    album: { id: 21325, name: '特务J' },
    artist: { id: 7219, name: '蔡依林' },
  },
  {
    id: 144380,
    name: '天涯',
    duration: 328040,
    album: { id: 14428, name: '为爱走天涯' },
    artist: { id: 4895, name: '任贤齐' },
  },
  {
    id: 255858,
    name: '海阔天空',
    duration: 326040,
    album: { id: 25588, name: '乐与怒' },
    artist: { id: 2, name: 'Beyond' },
  },
];

const AUDIO_ID = 'queue-ops-demo';

export default function Demo() {
  // 队列操作走全局控制器（与 store action 同源，无需依赖底层 store）
  const { insertToPlaylist, movePlaylistSong, replacePlaylist } =
    usePlayerActions(AUDIO_ID);

  // 状态读取走 selector 订阅：随机队列展示用 selectShuffleOrder 响应式订阅
  // （洗牌队列推进时 playList 不变，命令式读取无法触发重渲染）
  const playList = usePlayerStore(selectPlayList, AUDIO_ID);
  const playMode = usePlayerStore(selectPlayMode, AUDIO_ID);
  const shuffleOrder = usePlayerStore(selectShuffleOrder, AUDIO_ID);

  // 插入演示：循环取池中歌曲插到第 2 位（已存在的歌会被去重忽略）
  const [insertCursor, setInsertCursor] = useState(0);
  const handleInsert = () => {
    insertToPlaylist([SONG_POOL[insertCursor]], 1);
    setInsertCursor((n) => (n + 1) % SONG_POOL.length);
  };

  return (
    <div style={{ fontSize: 12, color: '#666' }}>
      <AudioPlayer
        audioId={AUDIO_ID}
        service={service}
        defaultPlayList={SONG_POOL.slice(0, 3)}
      />

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
        <button type="button" onClick={handleInsert}>
          插入一首到第 2 位（insertToPlaylist）
        </button>
        <button
          type="button"
          onClick={() => replacePlaylist(SONG_POOL.slice(0, 2), true)}
        >
          整体替换为前 2 首（replacePlaylist）
        </button>
        <span>
          随机队列：
          {playMode === 'random' && shuffleOrder.length
            ? shuffleOrder.join(' → ')
            : '（未开启随机模式）'}
        </span>
        <span>当前洗牌顺序：{}</span>
      </div>

      <ul style={{ marginTop: 8, paddingLeft: 0, listStyle: 'none' }}>
        {playList.map((song, index) => (
          <li
            key={song.id}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '2px 0',
            }}
          >
            <span style={{ width: 24 }}>{index + 1}.</span>
            <span style={{ width: 150 }}>{song.name}</span>
            {/* 拖拽排序：kit 只给数据操作 movePlaylistSong，这里用上移/下移按钮简化演示 */}
            <button
              type="button"
              disabled={index === 0}
              onClick={() => movePlaylistSong(index, index - 1)}
            >
              上移
            </button>
            <button
              type="button"
              disabled={index === playList.length - 1}
              onClick={() => movePlaylistSong(index, index + 1)}
            >
              下移
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
