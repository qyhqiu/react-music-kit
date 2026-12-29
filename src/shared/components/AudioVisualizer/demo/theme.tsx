import { useState } from 'react';
import { AudioVisualizer } from 'react-music-kit';
import { useAudio } from 'react-music-kit/hooks';

const THEMES = [
  { name: '默认霓虹', primary: '#00f2fe', accent: '#a855f7' },
  { name: '极光绿', primary: '#4ade80', accent: '#0ea5e9' },
  { name: '炽焰', primary: '#fbbf24', accent: '#ef4444' },
  { name: '莫奈紫', primary: '#a78bfa', accent: '#f472b6' },
] as const;

const FPS_OPTIONS = [0, 60, 30, 15, 5];

export default () => {
  const [themeIdx, setThemeIdx] = useState(0);
  const [fps, setFps] = useState(0);
  const [hiddenWhenPaused, setHiddenWhenPaused] = useState(false);

  const { audioEl, playing, togglePlay } = useAudio({
    src: 'https://storage.360buyimg.com/jdcdkh/SMB/VCG231024564.wav',
    crossOrigin: 'anonymous',
  });

  return (
    <div>
      <div
        style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}
      >
        <button type="button" onClick={togglePlay}>
          {playing ? '暂停' : '播放'}
        </button>
        <span style={{ fontSize: 12, color: '#666' }}>主题：</span>
        {THEMES.map((t, i) => (
          <button
            key={t.name}
            type="button"
            onClick={() => setThemeIdx(i)}
            style={{ fontWeight: themeIdx === i ? 600 : 400 }}
          >
            {t.name}
          </button>
        ))}
        <span style={{ fontSize: 12, color: '#666' }}>帧率上限：</span>
        {FPS_OPTIONS.map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFps(f)}
            style={{ fontWeight: fps === f ? 600 : 400 }}
          >
            {f === 0 ? '不限' : f}
          </button>
        ))}
        <button type="button" onClick={() => setHiddenWhenPaused((v) => !v)}>
          暂停隐藏：{hiddenWhenPaused ? '开' : '关'}
        </button>
      </div>
      <div style={{ width: '100%', height: 240 }}>
        <AudioVisualizer
          mediaEl={audioEl}
          mode="waves"
          theme={{
            primary: THEMES[themeIdx].primary,
            accent: THEMES[themeIdx].accent,
          }}
          fps={fps}
          hiddenWhenPaused={hiddenWhenPaused}
        />
      </div>
    </div>
  );
};
