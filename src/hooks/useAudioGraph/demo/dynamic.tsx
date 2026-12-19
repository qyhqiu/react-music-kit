import { useRef, useState } from 'react';
import { useAudio, useAudioGraph } from 'react-music-kit/hooks';

const AUDIO_URL = 'https://storage.360buyimg.com/jdcdkh/SMB/VCG231024564.wav';

const FFT_OPTIONS = [64, 128, 256, 512];

export default () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [fftSize, setFftSize] = useState(256);
  const [smoothing, setSmoothing] = useState(0.8);

  const { audioEl, playing, togglePlay } = useAudio({
    src: AUDIO_URL,
    crossOrigin: 'anonymous',
  });

  const { error } = useAudioGraph(audioEl, {
    fftSize,
    smoothing,
    minDecibels: -85,
    maxDecibels: -25,
    enableWaveform: false,
    onFrame: (f) => {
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
        ctx.fillStyle = 'hsl(190, 100%, 60%)';
        ctx.fillRect(i * barW, h - v * h, Math.max(1, barW - 1), v * h);
      }
    },
  });

  return (
    <div>
      <div
        style={{
          display: 'flex',
          gap: 12,
          alignItems: 'center',
          marginBottom: 8,
        }}
      >
        <button onClick={togglePlay}>{playing ? '暂停' : '播放'}</button>
        <label>
          fftSize：
          <select
            value={fftSize}
            onChange={(e) => setFftSize(Number(e.target.value))}
          >
            {FFT_OPTIONS.map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
        </label>
        <label>
          smoothing：{smoothing.toFixed(2)}
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={smoothing}
            onChange={(e) => setSmoothing(Number(e.target.value))}
          />
        </label>
      </div>
      {error ? (
        <p>{error}</p>
      ) : (
        <canvas ref={canvasRef} width={480} height={120} />
      )}
    </div>
  );
};
