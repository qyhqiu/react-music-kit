import { useState } from 'react';
import type { EqPresetName, SongItem } from 'react-music-kit';
import { useAudioPlayer } from 'react-music-kit/hooks';

const AUDIO_URL = 'https://storage.360buyimg.com/jdcdkh/SMB/VCG231024564.wav';

const defaultPlayList: SongItem[] = [
  {
    id: 36270426,
    name: '来自天堂的魔鬼',
    duration: 245493,
    album: { id: 3189002, name: '新的心跳' },
    artist: { id: 7763, name: 'G.E.M.邓紫棋' },
  },
  {
    id: 449818741,
    name: '光年之外',
    duration: 235505,
    album: { id: 35093341, name: '光年之外' },
    artist: { id: 7763, name: 'G.E.M.邓紫棋' },
  },
];

const fetchPlayUrl = async () => AUDIO_URL;

// 内置预设（rock / pop / classical / jazz / vocal / bassBoost）
const PRESETS: { name: EqPresetName; label: string }[] = [
  { name: 'rock', label: '摇滚' },
  { name: 'pop', label: '流行' },
  { name: 'classical', label: '古典' },
  { name: 'jazz', label: '爵士' },
  { name: 'vocal', label: '人声' },
  { name: 'bassBoost', label: '重低音' },
];

export default () => {
  const [enabled, setEnabled] = useState(true);
  const [preset, setPreset] = useState<EqPresetName | undefined>();
  // 三段快捷（dB）：仅在 preset 与 bands 均为空时生效
  const [bass, setBass] = useState(0);
  const [mid, setMid] = useState(0);
  const [treble, setTreble] = useState(0);
  // 任意频段（参数式）：优先级最高，配置即覆盖三段快捷与预设
  const [bandsEnabled, setBandsEnabled] = useState(false);

  // 参数式 5 段：62 / 250 / 1k / 4k / 16k
  const CUSTOM_BANDS = [
    { frequency: 62, gain: 4, q: 1.1 },
    { frequency: 250, gain: 1.5, q: 1 },
    { frequency: 1000, gain: -2, q: 1 },
    { frequency: 4000, gain: 3, q: 1 },
    { frequency: 16000, gain: 5, q: 1.2 },
  ];

  const {
    playing,
    currentSong,
    playNext,
    onTogglePlay,
  } = useAudioPlayer({
    service: fetchPlayUrl,
    defaultPlayList,
    audioId: 'eq-demo',
    // 频谱 / EQ 依赖 Web Audio：跨域音频需 CORS
    crossOrigin: 'anonymous',
    behaviors: {
      // 配置随 UI 状态实时生效（增益平滑过渡无爆音）
      eq: {
        enabled,
        bassGain: bass,
        midGain: mid,
        trebleGain: treble,
        preset,
        bands: bandsEnabled ? CUSTOM_BANDS : undefined,
      },
    },
  });

  return (
    <div style={{ fontSize: 12, color: '#666' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        <button type="button" onClick={onTogglePlay}>
          {playing ? '暂停' : '播放'}
        </button>
        <button type="button" onClick={playNext}>
          下一首
        </button>
        <span>当前：{currentSong?.name ?? '未播放'}</span>
      </div>

      <div style={{ marginTop: 12, display: 'flex', alignItems: 'center', gap: 16 }}>
        <label style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          <input
            type="checkbox"
            checked={enabled}
            onChange={(e) => setEnabled(e.target.checked)}
          />
          启用 EQ
        </label>
        <label style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          <input
            type="checkbox"
            checked={bandsEnabled}
            onChange={(e) => {
              setBandsEnabled(e.target.checked);
              // bands 优先于 preset 与三段快捷
              if (e.target.checked) setPreset(undefined);
            }}
          />
          参数式 5 段（优先）
        </label>
      </div>

      <div style={{ marginTop: 12 }}>
        <div>三段快捷（dB，preset / bands 均为空时生效）</div>
        <div style={{ display: 'flex', gap: 16, marginTop: 4 }}>
          {[
            { label: '低音', value: bass, set: setBass },
            { label: '中音', value: mid, set: setMid },
            { label: '高音', value: treble, set: setTreble },
          ].map(({ label, value, set }) => (
            <label key={label} style={{ display: 'flex', gap: 4 }}>
              <span>{label} {value}dB</span>
              <input
                type="range"
                min={-12}
                max={12}
                step={1}
                value={value}
                onChange={(e) => {
                  set(Number(e.target.value));
                  setPreset(undefined);
                }}
              />
            </label>
          ))}
        </div>
      </div>

      <div style={{ marginTop: 12 }}>
        <div>内置预设（展开为标准 10 段 peaking）</div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 4 }}>
          {PRESETS.map((p) => (
            <button
              key={p.name}
              type="button"
              onClick={() => setPreset(p.name)}
              style={{
                padding: '4px 12px',
                border: `1px solid ${preset === p.name ? '#1677ff' : '#d9d9d9'}`,
                borderRadius: 4,
                background: preset === p.name ? '#e6f4ff' : '#fff',
                cursor: 'pointer',
              }}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <div style={{ marginTop: 12, color: '#999' }}>
        ⚠️ EQ 基于 Web Audio（source → EQ 滤波链 → gain → 输出）：
        跨域音频需设置 <code>crossOrigin</code> 为 <code>anonymous</code> + 服务端 CORS（本 demo 已配置），
        不满足时静默降级为原生直通。配置优先级：参数式 bands ＞ 预设 preset ＞ 三段快捷。
      </div>
    </div>
  );
};
