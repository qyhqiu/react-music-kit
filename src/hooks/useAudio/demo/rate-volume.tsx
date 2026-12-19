import { useAudio } from 'react-music-kit/hooks';

const AUDIO_SRC = 'https://storage.360buyimg.com/jdcdkh/SMB/VCG231024564.wav';

export default () => {
  const {
    playing,
    volume,
    muted,
    playbackRate,
    preservesPitch,
    togglePlay,
    setVolume,
    toggleMute,
    setPlaybackRate,
    setPreservesPitch,
  } = useAudio({
    src: AUDIO_SRC,
    volume: 0.8,
    playbackRate: 1,
  });

  return (
    <div>
      <button onClick={togglePlay}>{playing ? '暂停' : '播放'}</button>
      <button onClick={() => setPlaybackRate(0.5)}>0.5x</button>
      <button onClick={() => setPlaybackRate(1)}>1x</button>
      <button onClick={() => setPlaybackRate(1.5)}>1.5x</button>
      <button onClick={() => setPlaybackRate(2)}>2x</button>
      <button onClick={toggleMute}>{muted ? '取消静音' : '静音'}</button>
      <input
        type="range"
        min={0}
        max={1}
        step={0.01}
        value={volume}
        onChange={(e) => setVolume(Number(e.target.value))}
      />
      <label>
        <input
          type="checkbox"
          checked={preservesPitch}
          onChange={(e) => setPreservesPitch(e.target.checked)}
        />
        保持音调
      </label>
      <span>
        当前倍速：{playbackRate}x，音量：{Math.round(volume * 100)}%
      </span>
    </div>
  );
};
