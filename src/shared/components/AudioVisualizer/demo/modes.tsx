import { useState } from 'react';
import { AudioVisualizer } from 'react-music-kit';
import { useAudio } from 'react-music-kit/hooks';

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

export default () => {
  const [mode, setMode] = useState<Mode>('bars');
  const { audioEl, playing, togglePlay } = useAudio({
    src: 'https://storage.360buyimg.com/jdcdkh/SMB/VCG231024564.wav',
    crossOrigin: 'anonymous',
  });

  return (
    <div>
      <div
        style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}
      >
        {MODES.map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setMode(m)}
            style={{ fontWeight: mode === m ? 600 : 400 }}
          >
            {m}
          </button>
        ))}
        <button type="button" onClick={togglePlay}>
          {playing ? '暂停' : '播放'}
        </button>
      </div>
      <div style={{ width: 300, height: 120 }}>
        <AudioVisualizer mediaEl={audioEl} mode={mode} />
      </div>
      <p style={{ marginTop: 8 }}>当前模式：{mode}</p>
    </div>
  );
};
