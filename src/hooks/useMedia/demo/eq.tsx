import { useState } from 'react';
import { EQ_FREQUENCIES, EQ_PRESETS, type EqPresetName } from 'react-music-kit';
import { useMedia } from 'react-music-kit/hooks';

const PRESET_NAMES = Object.keys(EQ_PRESETS) as EqPresetName[];

const PRESET_LABELS: Record<EqPresetName, string> = {
  rock: '摇滚',
  pop: '流行',
  classical: '古典',
  jazz: '爵士',
  vocal: '人声',
  bassBoost: '重低音',
};

const formatFreq = (hz: number) => (hz >= 1000 ? `${hz / 1000}k` : `${hz}`);

type EqMode = 'tone' | 'graphic';

export default () => {
  const [enabled, setEnabled] = useState(true);
  const [mode, setMode] = useState<EqMode>('tone');

  // 三段快捷形态
  const [bassGain, setBassGain] = useState(0);
  const [midGain, setMidGain] = useState(0);
  const [trebleGain, setTrebleGain] = useState(0);

  // 任意频段形态（10 段 bands）
  const [preset, setPreset] = useState<EqPresetName | null>(null);
  const [gains, setGains] = useState<number[]>(() =>
    EQ_FREQUENCIES.map(() => 0),
  );

  const applyPreset = (name: EqPresetName) => {
    setPreset(name);
    setGains([...EQ_PRESETS[name]]);
  };

  const setBand = (index: number, value: number) => {
    setPreset(null); // 手动调过任意频段即脱离预设
    setGains((prev) => prev.map((g, i) => (i === index ? value : g)));
  };

  const { playing, togglePlay } = useMedia<'audio'>({
    mediaType: 'audio',
    src: 'https://storage.360buyimg.com/jdcdkh/SMB/VCG231024564.wav',
    crossOrigin: 'anonymous',
    // 三段快捷形态（缺省）与任意频段形态（bands）二选一，
    // 同时传时 bands 优先——这里按模式切换
    eq:
      mode === 'tone'
        ? { enabled, bassGain, midGain, trebleGain }
        : {
            enabled,
            bands: EQ_FREQUENCIES.map((frequency, i) => ({
              frequency,
              gain: gains[i],
            })),
          },
  });

  const makeSlider = (
    label: string,
    value: number,
    onChange: (v: number) => void,
  ) => (
    <label
      style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 12 }}
    >
      <span style={{ width: 42 }}>{label}</span>
      <input
        type="range"
        min={-12}
        max={12}
        step={1}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
      <span style={{ width: 42, textAlign: 'right' }}>
        {value > 0 ? `+${value}` : value} dB
      </span>
    </label>
  );

  return (
    <div>
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 8,
          alignItems: 'center',
          marginBottom: 12,
        }}
      >
        <button type="button" onClick={togglePlay}>
          {playing ? '暂停' : '播放'}
        </button>
        <button type="button" onClick={() => setEnabled((v) => !v)}>
          {enabled ? '关闭均衡器' : '开启均衡器'}
        </button>
        <span style={{ fontSize: 12, color: '#666' }}>形态：</span>
        <button
          type="button"
          onClick={() => setMode('tone')}
          style={{ fontWeight: mode === 'tone' ? 600 : 400 }}
        >
          三段快捷
        </button>
        <button
          type="button"
          onClick={() => setMode('graphic')}
          style={{ fontWeight: mode === 'graphic' ? 600 : 400 }}
        >
          任意频段（10 段）
        </button>
        {mode === 'graphic' && (
          <>
            <span style={{ fontSize: 12, color: '#666' }}>预设：</span>
            {PRESET_NAMES.map((name) => (
              <button
                key={name}
                type="button"
                onClick={() => applyPreset(name)}
                style={{ fontWeight: preset === name ? 600 : 400 }}
              >
                {PRESET_LABELS[name]}
              </button>
            ))}
          </>
        )}
      </div>

      {mode === 'tone' ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {makeSlider('低音', bassGain, setBassGain)}
          {makeSlider('中音', midGain, setMidGain)}
          {makeSlider('高音', trebleGain, setTrebleGain)}
        </div>
      ) : (
        <div style={{ display: 'flex', gap: 12, alignItems: 'flex-end' }}>
          {EQ_FREQUENCIES.map((freq, i) => (
            <label
              key={freq}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 6,
                fontSize: 12,
              }}
            >
              <span>{gains[i] > 0 ? `+${gains[i]}` : gains[i]}</span>
              <input
                type="range"
                min={-12}
                max={12}
                step={1}
                value={gains[i]}
                onChange={(e) => setBand(i, Number(e.target.value))}
                style={{
                  writingMode: 'vertical-lr',
                  direction: 'rtl',
                  height: 140,
                }}
              />
              <span>{formatFreq(freq)}</span>
            </label>
          ))}
        </div>
      )}
    </div>
  );
};
