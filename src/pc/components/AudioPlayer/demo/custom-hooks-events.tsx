import { useEffect, useState } from 'react';
import { AudioPlayer } from 'react-music-kit';
import {
  usePlaybackTimeStore,
  usePlayerActions,
  usePlayerPhysicalStore,
  usePlayerStore,
} from 'react-music-kit/hooks';
import {
  selectAudioEl,
  selectBuffering,
  selectCurrentSong,
  selectDuration,
  selectIsPlaying,
  selectPlayList,
  selectPlayMode,
  selectPlaybackTimeSeconds,
  selectPlaying,
} from 'react-music-kit/selectors';

const AUDIO_SRC = 'https://storage.360buyimg.com/jdcdkh/SMB/VCG231024564.wav';

const service = () => Promise.resolve(AUDIO_SRC);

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
    artist: { id: 7763, name: 'G.E.M.邓紫棋' },
  },
  {
    id: 449818741,
    name: '光年之外',
    duration: 235505,
    album: {
      id: 35093341,
      name: '光年之外',
      picUrl:
        'https://p3.music.126.net/fkqFqMaEt0CzxYS-0NpCog==/18587244069235039.jpg',
    },
    artist: { id: 7763, name: 'G.E.M.邓紫棋' },
  },
];

const AUDIO_ID = 'custom-hooks-events-demo';

function CustomPlayerUI() {
  // 状态：意图态 / 物理态 / 高精度时间分别从对应 store 订阅
  const currentSong = usePlayerStore(selectCurrentSong);
  const playList = usePlayerStore(selectPlayList);
  const playMode = usePlayerStore(selectPlayMode);
  const isPlayingIntent = usePlayerStore(selectIsPlaying);
  const physicalPlaying = usePlayerPhysicalStore(selectPlaying);
  const buffering = usePlayerPhysicalStore(selectBuffering);
  const duration = usePlayerPhysicalStore(selectDuration);
  const audioEl = usePlayerPhysicalStore(selectAudioEl);
  const currentTime = usePlaybackTimeStore(selectPlaybackTimeSeconds);

  // 操作：一次性取出全部控制器方法（引用稳定）
  const {
    onTogglePlay,
    playNext,
    playPrev,
    onSwitchPlayMode,
    onSeekBackward,
    onSeekForward,
    onRateChange,
    onVolumeChange,
  } = usePlayerActions();

  // 事件：监听底层原生媒体事件
  const [events, setEvents] = useState<string[]>([]);
  useEffect(() => {
    if (!audioEl) return;
    const push = (name: string) =>
      setEvents((prev) => [name, ...prev].slice(0, 6));
    const handlers: Record<string, () => void> = {
      play: () => push('play'),
      pause: () => push('pause'),
      ended: () => push('ended'),
      waiting: () => push('waiting'),
      canplay: () => push('canplay'),
      seeked: () => push('seeked'),
    };
    Object.entries(handlers).forEach(([name, handler]) =>
      audioEl.addEventListener(name, handler),
    );
    return () => {
      Object.entries(handlers).forEach(([name, handler]) =>
        audioEl.removeEventListener(name, handler),
      );
    };
  }, [audioEl]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div>
        <strong>{currentSong?.name ?? '未播放'}</strong>
        <span>
          {' '}
          - {currentSong?.artist?.name ?? '未知歌手'}（列表 {playList.length}{' '}
          首，模式 {playMode}）
        </span>
      </div>
      <div>
        意图：{isPlayingIntent ? '想播放' : '想暂停'}；物理：
        {physicalPlaying ? '播放中' : '已暂停'}
        {buffering ? '（缓冲中）' : ''}；进度 {currentTime.toFixed(1)}s /{' '}
        {duration.toFixed(1)}s
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        <button onClick={playPrev}>上一首</button>
        <button onClick={onTogglePlay}>
          {physicalPlaying ? '暂停' : '播放'}
        </button>
        <button onClick={playNext}>下一首</button>
        <button onClick={() => onSeekBackward()}>快退 15s</button>
        <button onClick={() => onSeekForward()}>快进 15s</button>
        <button onClick={onSwitchPlayMode}>切换模式</button>
        <button onClick={() => onRateChange(1.5)}>1.5 倍速</button>
        <button onClick={() => onVolumeChange(0.5)}>音量 50%</button>
      </div>
      <div style={{ fontSize: 12, color: '#666' }}>
        最近原生事件：{events.length ? events.join(' → ') : '暂无'}
      </div>
    </div>
  );
}

export default function Demo() {
  const [lastTimeUpdate, setLastTimeUpdate] = useState(0);
  const [errorText, setErrorText] = useState('');

  return (
    <div>
      <AudioPlayer
        audioId={AUDIO_ID}
        service={service}
        defaultPlayList={defaultPlayList}
        // onTimeUpdate：底层 timeupdate 事件映射（秒）
        onTimeUpdate={(time) => setLastTimeUpdate(Number(time.toFixed(1)))}
        // 错误统一走 onEvent 的 error 事件（不再单独透传 onError）
        onEvent={(event) => {
          if (event.type === 'error') {
            setErrorText(`${event.code}: ${event.message}`);
          }
        }}
      >
        <CustomPlayerUI />
      </AudioPlayer>
      <div style={{ marginTop: 8, fontSize: 12, color: '#666' }}>
        onTimeUpdate 最后触发：{lastTimeUpdate}s
        {errorText ? `；错误：${errorText}` : ''}
      </div>
    </div>
  );
}
