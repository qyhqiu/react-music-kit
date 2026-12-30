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

const fetchPlayUrl = async (_song: SongItem) => AUDIO_URL;

export default () => {
  const {
    playing,
    currentSong,
    currentTime,
    duration,
    playMode,
    onTogglePlay,
    playPrev,
    playNext,
    onSwitchPlayMode,
    onPause,
  } = useAudioPlayer({
    audioId: 'demo-fade',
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
    },
  });

  return (
    <div>
      <p>
        {currentSong?.name ?? '暂无歌曲'}（{playing ? '播放中' : '已暂停'}）
      </p>
      <p>
        {currentTime.toFixed(1)}s / {duration.toFixed(1)}s · 模式：{playMode}
      </p>
      <button onClick={playPrev}>上一首（淡出切歌）</button>
      <button onClick={onTogglePlay}>
        {playing ? '暂停（淡出）' : '播放（淡入）'}
      </button>
      <button onClick={playNext}>下一首（淡出切歌）</button>
      <button onClick={onPause} disabled={!playing}>
        单独暂停（淡出）
      </button>
      <button onClick={onSwitchPlayMode}>切换模式</button>
    </div>
  );
};
