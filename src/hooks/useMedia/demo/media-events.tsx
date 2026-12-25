import { useState } from 'react';
import { useMedia } from 'react-music-kit/hooks';

const AUDIO_SRC = 'https://storage.360buyimg.com/jdcdkh/SMB/VCG231024564.wav';

const EVENT_LABELS: Record<string, string> = {
  play: '播放开始',
  pause: '已暂停',
  ended: '播放结束',
  waiting: '缓冲等待中',
  playing: '缓冲完成恢复播放',
  seeking: '开始拖拽',
  seeked: '拖拽结束',
  canplay: '已就绪可播放',
  emptied: '源被清空',
  durationchange: '时长变化',
  volumechange: '音量变化',
  ratechange: '倍速变化',
  srcchange: '音源切换',
  error: '播放错误',
};

export default function Demo() {
  const [events, setEvents] = useState<string[]>([]);
  const [srcIndex, setSrcIndex] = useState(0);

  // 用不同 URL（#hash 区分）演示 srcchange 事件，资源相同不影响播放
  const SOURCES = [`${AUDIO_SRC}#v1`, `${AUDIO_SRC}#v2`];

  const { playing, currentTime, duration, togglePlay, seek, setSrc } = useMedia(
    {
      mediaType: 'audio',
      src: SOURCES[srcIndex],
      // 底层媒体事件：16 种媒体事件统一回调（切源 / 拖拽 / 错误等全部可监听）
      onMediaEvent: (event) => {
        let detail = '';

        switch (event.type) {
          case 'seeked':
            detail = `（${event.currentTime.toFixed(1)}s）`;
            break;
          case 'durationchange':
            detail = `（${event.duration.toFixed(1)}s${event.isLive ? '，直播' : ''}）`;
            break;
          case 'volumechange':
            detail = `（音量 ${event.volume}${event.muted ? '，已静音' : ''}）`;
            break;
          case 'ratechange':
            detail = `（${event.playbackRate}x）`;
            break;
          case 'srcchange':
            detail = `（${event.prevSrc || '空'} → ${event.src}）`;
            break;
          case 'error':
            detail = `（${event.code}）`;
            break;
          default:
            detail = '';
            break;
        }

        setEvents((prev) =>
          [`${EVENT_LABELS[event.type] ?? event.type}${detail}`, ...prev].slice(
            0,
            12,
          ),
        );
      },
    },
  );

  return (
    <div>
      <p>
        {playing ? '播放中' : '已暂停'} · {currentTime.toFixed(1)}s /{' '}
        {duration.toFixed(1)}s
      </p>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        <button onClick={togglePlay}>播放 / 暂停</button>
        <button onClick={() => seek(Math.max(0, currentTime - 10))}>
          后退 10s
        </button>
        <button onClick={() => seek(Math.min(duration, currentTime + 10))}>
          前进 10s
        </button>
        <button
          onClick={() => {
            const next = (srcIndex + 1) % SOURCES.length;
            setSrcIndex(next);
            setSrc(SOURCES[next], true);
          }}
        >
          切源（触发 srcchange）
        </button>
      </div>
      <ul style={{ marginTop: 12, fontSize: 12, color: '#666' }}>
        {events.length
          ? events.map((item, index) => <li key={index}>{item}</li>)
          : '暂无事件，试试上面的按钮'}
      </ul>
    </div>
  );
}
