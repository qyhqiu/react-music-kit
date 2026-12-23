import { useState } from 'react';
import { AudioVisualizer } from 'react-music-kit';
import { useAudio } from 'react-music-kit/hooks';

export default () => {
  const [error, setError] = useState<string | null>(null);
  const { audioEl, playing, togglePlay } = useAudio({
    src: 'https://storage.360buyimg.com/jdcdkh/SMB/VCG231024564.wav',
    crossOrigin: 'anonymous',
  });

  return (
    <div>
      <div style={{ width: 300, height: 120 }}>
        <AudioVisualizer
          mediaEl={audioEl}
          mode="bars"
          onError={(reason) => setError(reason)}
        />
      </div>
      {error ? (
        <p style={{ color: '#ff4d4f', marginTop: 8 }}>
          频谱初始化失败：{error}
        </p>
      ) : (
        <p style={{ color: '#888', marginTop: 8 }}>
          正常播放时不显示错误提示；初始化失败时画布不渲染并显示上方原因
        </p>
      )}
      <button type="button" onClick={togglePlay} style={{ marginTop: 8 }}>
        {playing ? '暂停' : '播放'}
      </button>
    </div>
  );
};
