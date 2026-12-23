import {
  Audio,
  useAudioContext,
  useAudioSelector,
} from 'react-music-kit/pc/Audio';

const formatSeconds = (value: number) => {
  const total = Math.max(0, Math.floor(value || 0));
  const minutes = String(Math.floor(total / 60)).padStart(2, '0');
  const seconds = String(total % 60).padStart(2, '0');
  return `${minutes}:${seconds}`;
};

function MyCustomUI() {
  // 低频状态与操作从 Context 拿
  const { playing, duration, togglePlay, seek } = useAudioContext();
  // 高频状态（currentTime / buffered / seeking / buffering / seekable）用 useAudioSelector 精准订阅
  const currentTime = useAudioSelector((s) => s.currentTime);
  const buffered = useAudioSelector((s) => s.buffered);

  return (
    <div>
      <p>
        自定义 UI：{formatSeconds(currentTime)} / {formatSeconds(duration)}
      </p>
      <p>已缓冲区间：{buffered.length} 段</p>
      <button onClick={togglePlay}>{playing ? '暂停' : '播放'}</button>
      <button onClick={() => seek(Math.max(0, currentTime - 10))}>-10s</button>
      <button onClick={() => seek(Math.min(duration, currentTime + 10))}>
        +10s
      </button>
    </div>
  );
}

export default function Demo() {
  return (
    <Audio
      src="https://storage.360buyimg.com/jdcdkh/SMB/VCG231024564.wav"
      type="none"
    >
      <MyCustomUI />
    </Audio>
  );
}
