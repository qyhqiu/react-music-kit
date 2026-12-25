import { useState } from 'react';
import type { PlayUrlService, SongItem } from 'react-music-kit';
import { useAudioPlayer } from 'react-music-kit/hooks';

const AUDIO_SRC = 'https://storage.360buyimg.com/jdcdkh/SMB/VCG231024564.wav';

const service: PlayUrlService = async () => AUDIO_SRC;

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

const AUDIO_ID = 'events-demo';

function formatEvent(event: { type: string; [key: string]: unknown }): string {
  switch (event.type) {
    case 'play':
    case 'pause':
    case 'ended':
      return `${event.type} · ${(event.song as SongItem | null)?.name ?? '-'}`;
    case 'seek':
      return `seek · ${event.time}s · ${(event.song as SongItem | null)?.name ?? '-'}`;
    case 'error':
      return `error · ${event.code} · ${event.message}`;
    case 'songChange':
      return `songChange · ${
        (event.prevSong as SongItem | null)?.name ?? '-'
      } → ${(event.song as SongItem | null)?.name ?? '-'}`;
    case 'modeChange':
      return `modeChange · ${(event.prevMode as { title?: string })?.title ?? '-'} → ${
        (event.mode as { title?: string })?.title ?? '-'
      }`;
    case 'media':
      return `media · ${(event.event as { type: string })?.type}`;
    default:
      return event.type;
  }
}

export default function Demo() {
  const [events, setEvents] = useState<string[]>([]);

  const push = (event: { type: string; [key: string]: unknown }) =>
    setEvents((prev) => [formatEvent(event), ...prev].slice(0, 12));

  const { onTogglePlay, playNext, playPrev, onSeek, onSwitchPlayMode } =
    useAudioPlayer({
      service,
      defaultPlayList,
      audioId: AUDIO_ID,
      // 统一业务事件：埋点 / 统计 / 业务联动（如 analytics.track）
      onEvent: (event) => push(event),
      // 或者直接使用快捷回调（内部同样会触发 onEvent）
      onPlay: (song) => push({ type: 'play(shortcut)', song }),
      onPause: (song) => push({ type: 'pause(shortcut)', song }),
      onEnded: (song) => push({ type: 'ended(shortcut)', song }),
      onSeek: (time, song) => push({ type: 'seek(shortcut)', time, song }),
      onSongChange: (song, prevSong) =>
        push({ type: 'songChange(shortcut)', song, prevSong }),
      onModeChange: (mode, prevMode) =>
        push({ type: 'modeChange(shortcut)', mode, prevMode }),
    });

  return (
    <div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        <button onClick={playPrev}>上一首</button>
        <button onClick={onTogglePlay}>播放 / 暂停</button>
        <button onClick={playNext}>下一首</button>
        <button onClick={() => onSeek(30)}>跳到 30s</button>
        <button onClick={onSwitchPlayMode}>切换模式</button>
      </div>
      <ul style={{ marginTop: 12, fontSize: 12, color: '#666' }}>
        {events.length
          ? events.map((item, index) => <li key={index}>{item}</li>)
          : '暂无事件，试试上面的按钮'}
      </ul>
    </div>
  );
}
