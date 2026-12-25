import { useState } from 'react';
import { useMedia } from 'react-music-kit/hooks';

const AUDIO_SRC = 'https://storage.360buyimg.com/jdcdkh/SMB/VCG231024564.wav';

export default () => {
  const [error, setError] = useState('');

  const {
    currentTime,
    duration,
    buffering,
    volume,
    muted,
    playbackRate,
    play,
    pause,
    seek,
    setVolume,
    setPlaybackRate,
    toggleMute,
  } = useMedia({
    mediaType: 'audio',
    src: AUDIO_SRC,
    volume: 0.8,
    // 错误统一走 onMediaEvent 的 error 事件
    onMediaEvent: (event) => {
      if (event.type === 'error') {
        setError(`${event.code}: ${event.message}`);
      }
    },
    onTimeUpdate: (t) => console.log('进度', t),
  });

  return (
    <div>
      <button onClick={play}>播放</button>
      <button onClick={pause}>暂停</button>
      <button onClick={toggleMute}>{muted ? '取消静音' : '静音'}</button>
      {/* 倍速：内部钳制到 0.25 ~ 4 */}
      <button onClick={() => setPlaybackRate(playbackRate === 1 ? 1.5 : 1)}>
        x{playbackRate}
      </button>
      {/* 拖动进度条：seek 会钳制到可跳转范围 */}
      <input
        type="range"
        min={0}
        max={duration || 0}
        step={0.1}
        value={Math.min(currentTime, duration || 0)}
        onChange={(e) => seek(Number(e.target.value))}
      />
      <span>
        {currentTime.toFixed(1)} / {duration.toFixed(1)}s
        {buffering && '（缓冲中…）'}
      </span>
      <input
        type="range"
        min={0}
        max={1}
        step={0.01}
        value={volume}
        onChange={(e) => setVolume(Number(e.target.value))}
      />
      {error && <p>{error}</p>}
    </div>
  );
};
