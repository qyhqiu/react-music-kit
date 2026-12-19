import { useState } from 'react';
import { AudioVisualizer } from 'react-music-kit';
import { useAudio } from 'react-music-kit/hooks';

const AUDIO_URL = 'https://storage.360buyimg.com/jdcdkh/SMB/VCG231024564.wav';

export default () => {
  const [error, setError] = useState<string | null>(null);

  const { audioEl, playing, togglePlay } = useAudio({
    src: AUDIO_URL,
    crossOrigin: 'anonymous',
  });

  return (
    <div>
      <button onClick={togglePlay}>{playing ? '暂停' : '播放'}</button>
      {error && <p>{error}</p>}
      <div style={{ width: 360, height: 120, marginTop: 12 }}>
        <AudioVisualizer mediaEl={audioEl} mode="waves" onError={setError} />
      </div>
    </div>
  );
};
