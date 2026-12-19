import { useAudio, useAudioGraph } from 'react-music-kit/hooks';

const AUDIO_URL = 'https://storage.360buyimg.com/jdcdkh/SMB/VCG231024564.wav';

export default () => {
  const { audioEl, playing, togglePlay } = useAudio({
    src: AUDIO_URL,
    crossOrigin: 'anonymous',
  });

  const { frame, error, contextState, resume } = useAudioGraph(audioEl, {
    // 不传 onFrame 时，每 100ms 才 setState 一次
    stateUpdateInterval: 100,
  });

  if (error) return <div>{error}</div>;

  return (
    <div>
      <button
        onClick={() => {
          // resume 必须在用户手势中调用，用于绕过自动播放策略
          resume();
          togglePlay();
        }}
      >
        {playing ? '暂停' : '播放'}
      </button>
      <p>音频上下文：{contextState}</p>
      <div style={{ width: 320, height: 8, background: '#eee', marginTop: 8 }}>
        <div
          style={{
            width: `${frame.level * 100}%`,
            height: 8,
            background: '#4fd1ff',
          }}
        />
      </div>
      <p>
        音量 {frame.level.toFixed(2)} / 峰值 {frame.peak.toFixed(2)}
      </p>
      <p>
        低音 {frame.bass.toFixed(2)} · 中音 {frame.mid.toFixed(2)} · 高音{' '}
        {frame.treble.toFixed(2)}
      </p>
    </div>
  );
};
