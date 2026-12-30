import { useMedia } from 'react-music-kit/hooks';

const AUDIO_SRC = 'https://storage.360buyimg.com/jdcdkh/SMB/VCG231024564.wav';

export default () => {
  const {
    playing,
    currentTime,
    duration,
    buffering,
    isReady,
    togglePlay,
    seek,
    pauseImmediate,
  } = useMedia({
    mediaType: 'audio',
    src: AUDIO_SRC,
    crossOrigin: 'anonymous',
    enableFade: true,
    fadeInDuration: 600,
    fadeOutDuration: 400,
    switchFadeOutDuration: 100,
  });

  return (
    <div>
      <button onClick={togglePlay}>
        {playing ? '暂停（淡出）' : '播放（淡入）'}
      </button>

      <button onClick={pauseImmediate} style={{ marginLeft: 8 }}>
        立即暂停（不淡出）
      </button>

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
        {!isReady && '（加载中…）'}
      </span>
    </div>
  );
};
