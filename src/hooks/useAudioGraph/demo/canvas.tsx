import { useRef } from 'react';
import { useAudio, useAudioGraph } from 'react-music-kit/hooks';

const AUDIO_URL = 'https://storage.360buyimg.com/jdcdkh/SMB/VCG231024564.wav';

export default () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const { audioEl, playing, togglePlay } = useAudio({
    src: AUDIO_URL,
    crossOrigin: 'anonymous',
  });

  const { error, isActive } = useAudioGraph(audioEl, {
    fftSize: 256,
    smoothing: 0.8,
    minInterval: 0,
    pauseWhenPaused: true,
    enableWaveform: false, // 只用频率数据时关掉波形采样，减少计算
    minDecibels: -85,
    maxDecibels: -25,
    onFrame: (f) => {
      // 传入 onFrame 后内部不再 setState，零 React 重渲染
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const { width: w, height: h } = canvas;
      ctx.clearRect(0, 0, w, h);
      const n = f.frequency.length;
      const barW = w / n;
      for (let i = 0; i < n; i++) {
        const v = f.frequency[i] / 255;
        ctx.fillStyle = `hsl(${190 + i * 0.8}, 100%, 60%)`;
        ctx.fillRect(i * barW, h - v * h, Math.max(1, barW - 1), v * h);
      }
    },
  });

  return (
    <div>
      <button onClick={togglePlay}>{playing ? '暂停' : '播放'}</button>
      <span style={{ marginLeft: 8 }}>分析中：{isActive ? '是' : '否'}</span>
      {error ? (
        <p>{error}</p>
      ) : (
        <canvas
          ref={canvasRef}
          width={480}
          height={120}
          style={{ display: 'block', marginTop: 12 }}
        />
      )}
    </div>
  );
};
