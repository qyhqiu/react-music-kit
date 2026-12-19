import { useState } from 'react';
import { AudioPlayer, AudioVisualizer } from 'react-music-kit';
import { usePlayerPhysicalStore } from 'react-music-kit/hooks';
import { selectAudioEl } from 'react-music-kit/selectors';

const AUDIO_SRC = 'https://storage.360buyimg.com/jdcdkh/SMB/VCG231024564.wav';

const service = () => Promise.resolve(AUDIO_SRC);

const defaultPlayList = [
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

const MODES = [
  'bars',
  'barWave',
  'vertLines',
  'lightning',
  'doubleLine',
  'doubleBars',
  'waves',
] as const;

type Mode = (typeof MODES)[number];

const AUDIO_ID = 'visualizer-demo';

export default function Demo() {
  const [mode, setMode] = useState<Mode>('bars');
  // 从物理 store 取真实的 audio 元素； AudioPlayer 需开启 crossOrigin 才能做频谱分析
  const audioEl = usePlayerPhysicalStore(selectAudioEl, AUDIO_ID);

  return (
    <div>
      <AudioPlayer
        audioId={AUDIO_ID}
        service={service}
        defaultPlayList={defaultPlayList}
        crossOrigin="anonymous"
      />
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 8,
          margin: '12px 0 8px',
        }}
      >
        {MODES.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setMode(item)}
            style={{ fontWeight: mode === item ? 600 : 400 }}
          >
            {item}
          </button>
        ))}
      </div>
      <div style={{ width: '100%', height: 160, background: '#0b1020' }}>
        <AudioVisualizer mediaEl={audioEl} mode={mode} />
      </div>
    </div>
  );
}
