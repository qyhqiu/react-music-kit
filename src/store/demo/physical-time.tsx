import type { SongItem } from 'react-music-kit';
import {
  useAudioPlayer,
  usePlaybackTimeStore,
  usePlayerPhysicalStore,
  usePlayerStore,
} from 'react-music-kit/hooks';
import {
  selectBufferedPercent,
  selectCurrentSong,
  selectDuration,
  selectPlaybackTimeSeconds,
  selectPlaying,
} from 'react-music-kit/selectors';

const AUDIO_URL = 'https://storage.360buyimg.com/jdcdkh/SMB/VCG231024564.wav';

const fetchPlayUrl = async (_song: SongItem) => AUDIO_URL;

const SONG: SongItem = {
  id: 449818741,
  name: '光年之外',
  duration: 235505,
  album: { id: 35093341, name: '光年之外' },
  artist: { id: 7763, name: 'G.E.M.邓紫棋' },
};

const AUDIO_ID = 'store-demo-live';

const defaultPlayList: SongItem[] = [SONG];

export default function Demo() {
  // 挂载播放器：负责加载歌曲并把物理态 / 高频时间写回各 store
  const { onTogglePlay } = useAudioPlayer({
    audioId: AUDIO_ID,
    service: fetchPlayUrl,
    defaultPlayList,
    crossOrigin: 'anonymous',
  });

  // 意图态 / 音量：player store
  const currentSong = usePlayerStore(selectCurrentSong, AUDIO_ID);
  // 物理态：physical store（非持久化）
  const playing = usePlayerPhysicalStore(selectPlaying, AUDIO_ID);
  const duration = usePlayerPhysicalStore(selectDuration, AUDIO_ID);
  const bufferedPercent = usePlayerPhysicalStore(
    selectBufferedPercent,
    AUDIO_ID,
  );
  // 高精度时间：time store（非持久化）
  const currentTime = usePlaybackTimeStore(selectPlaybackTimeSeconds, AUDIO_ID);

  return (
    <div>
      <p>{currentSong?.name ?? '暂无歌曲'}</p>
      <p>
        {playing ? '播放中' : '已暂停'} · {currentTime.toFixed(2)}s /{' '}
        {duration.toFixed(1)}s
      </p>
      <p>已缓冲 {bufferedPercent.toFixed(0)}%</p>
      <button onClick={onTogglePlay}>{playing ? '暂停' : '播放'}</button>
    </div>
  );
}
