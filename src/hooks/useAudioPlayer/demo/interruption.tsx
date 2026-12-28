import { useState } from 'react';
import type { PlayUrlService, SongItem } from 'react-music-kit';
import { useAudioPlayer } from 'react-music-kit/hooks';

const AUDIO_SRC = 'https://storage.360buyimg.com/jdcdkh/SMB/VCG231024564.wav';

const service: PlayUrlService = async () => AUDIO_SRC;

const defaultPlayList: SongItem[] = [
  {
    id: 449818741,
    name: '光年之外',
    duration: 235505,
    album: { id: 35093341, name: '光年之外' },
    artist: { id: 7763, name: 'G.E.M.邓紫棋' },
  },
];

const AUDIO_ID = 'interruption-demo';

export default function Demo() {
  const [autoResume, setAutoResume] = useState(true);
  const [interrupted, setInterrupted] = useState(false);
  const [logs, setLogs] = useState<string[]>([]);

  const push = (text: string) => setLogs((prev) => [text, ...prev].slice(0, 8));

  const { onTogglePlay, playing } = useAudioPlayer({
    service,
    defaultPlayList,
    audioId: AUDIO_ID,
    // 业务行为开关统一挂在 behaviors 下（与底层媒体配置解耦）
    behaviors: {
      interruption: {
        // 系统音频打断处理：来电 / 其他应用占用音频时自动暂停并暂停意图
        enabled: true,
        // 打断结束后自动恢复播放（仅当打断前正在播放时尝试）
        resumeOnInterruptionEnd: autoResume,
        onStart: () => {
          setInterrupted(true);
          push('打断开始：已暂停并暂停播放意图');
        },
        onEnd: (resumed) => {
          setInterrupted(false);
          push(`打断结束：${resumed ? '已自动恢复播放' : '保持暂停'}`);
        },
      },
    },
  });

  return (
    <div>
      <p>
        当前状态：{interrupted ? '被打断中' : playing ? '播放中' : '已暂停'}
      </p>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        <button onClick={onTogglePlay}>播放 / 暂停</button>
        <label>
          <input
            type="checkbox"
            checked={autoResume}
            onChange={(e) => setAutoResume(e.target.checked)}
          />
          打断结束后自动恢复（resumeOnInterruptionEnd）
        </label>
      </div>
      <p style={{ marginTop: 12, fontSize: 12, color: '#666' }}>
        试试：手机锁屏 / 来电 / 打开另一个音频应用打断播放，回到页面后观察行为。
      </p>
      <ul style={{ fontSize: 12, color: '#666' }}>
        {logs.map((item, index) => (
          <li key={index}>{item}</li>
        ))}
      </ul>
    </div>
  );
}
