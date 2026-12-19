import { AudioVisualizer } from 'react-music-kit';
import { useAudio } from 'react-music-kit/hooks';

export default () => {
  const { audioEl, playing, togglePlay } = useAudio({
    src: 'https://storage.360buyimg.com/jdcdkh/SMB/VCG231024564.wav',
    crossOrigin: 'anonymous', // 必须：频谱分析要求 CORS
  });

  return (
    <div>
      <div style={{ width: 300, height: 120 }}>
        <AudioVisualizer mediaEl={audioEl} mode="bars" />
      </div>
      <button type="button" onClick={togglePlay} style={{ marginTop: 8 }}>
        {playing ? '暂停' : '播放'}
      </button>
    </div>
  );
};
