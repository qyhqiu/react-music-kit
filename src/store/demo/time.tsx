import type { SongItem } from 'react-music-kit';
import { useAudioPlayer, usePlaybackTimeStore } from 'react-music-kit/hooks';
import {
  selectPlaybackTimeMs,
  selectPlaybackTimeSeconds,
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

const AUDIO_ID = 'store-demo-time';

export default function Demo() {
  // 挂载播放器后，时间 store 由 rAF 持续写入当前播放进度
  const { onTogglePlay, onSeek } = useAudioPlayer({
    audioId: AUDIO_ID,
    service: fetchPlayUrl,
    defaultPlayList: [SONG],
  });

  const currentTimeMs = usePlaybackTimeStore(selectPlaybackTimeMs, AUDIO_ID);
  const currentTimeSeconds = usePlaybackTimeStore(
    selectPlaybackTimeSeconds,
    AUDIO_ID,
  );

  return (
    <div>
      <p>
        毫秒：{currentTimeMs} · 秒：{currentTimeSeconds.toFixed(2)}
      </p>
      <div style={{ display: 'flex', gap: 8 }}>
        <button onClick={onTogglePlay}>播放 / 暂停</button>
        <button onClick={() => onSeek(30)}>定位到 30s</button>
      </div>
    </div>
  );
}
