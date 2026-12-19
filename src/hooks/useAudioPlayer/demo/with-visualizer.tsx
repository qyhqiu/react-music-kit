import type { SongItem } from 'react-music-kit';
import { AudioVisualizer } from 'react-music-kit';
import { useAudioPlayer } from 'react-music-kit/hooks';

const AUDIO_URL = 'https://storage.360buyimg.com/jdcdkh/SMB/VCG231024564.wav';

const fetchPlayUrl = async (_song: SongItem) => AUDIO_URL;

const SONG: SongItem = {
  id: 449818741,
  name: '光年之外',
  duration: 235505,
  album: { id: 35093341, name: '光年之外' },
  artist: { id: 7763, name: 'G.E.M.邓紫棋' },
};

const defaultPlayList: SongItem[] = [SONG];

export default () => {
  const { audioEl, currentSong, playing, onTogglePlay } = useAudioPlayer({
    audioId: 'demo-visualizer',
    service: fetchPlayUrl,
    defaultPlayList,
    crossOrigin: 'anonymous',
  });

  return (
    <div>
      <p>{currentSong?.name}</p>
      <button onClick={onTogglePlay}>{playing ? '暂停' : '播放'}</button>
      <div style={{ width: 320, height: 100, marginTop: 12 }}>
        <AudioVisualizer mediaEl={audioEl} mode="bars" />
      </div>
    </div>
  );
};
