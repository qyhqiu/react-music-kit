import type { SongItem } from 'react-music-kit';
import { useAudioPlayer } from 'react-music-kit/hooks';

const AUDIO_URL = 'https://storage.360buyimg.com/jdcdkh/SMB/VCG231024564.wav';

const defaultPlayList: SongItem[] = [
  {
    id: 36270426,
    name: '来自天堂的魔鬼',
    duration: 245493,
    album: {
      id: 3189002,
      name: '新的心跳',
      picUrl:
        'https://img2.kuwo.cn/star/albumcover/120/s4s25/23/3583322828.jpg',
    },
    artist: {
      id: 7763,
      name: 'G.E.M.邓紫棋',
      img1v1Url:
        'https://img1.kuwo.cn/star/artistheads/120/s3s5/17/2748149953.jpg',
    },
  },
  {
    id: 449818741,
    name: '光年之外',
    duration: 235505,
    album: {
      id: 35093341,
      name: '光年之外',
      picUrl:
        'https://img2.kuwo.cn/star/albumcover/120/s4s25/3/3256475937.jpg',
    },
    artist: {
      id: 7763,
      name: 'G.E.M.邓紫棋',
      img1v1Url:
        'https://img1.kuwo.cn/star/artistheads/120/s3s5/17/2748149953.jpg',
    },
  },
];

const fetchPlayUrl = async () => AUDIO_URL;

export default () => {
  const {
    playing,
    currentSong,
    playNext,
    onTogglePlay,
  } = useAudioPlayer({
    service: fetchPlayUrl,
    defaultPlayList,
    audioId: 'media-session-demo',
    behaviors: {
      mediaSession: {
        enabled: true,
        // 可选：自定义 artwork（优先于内置 URL 尺寸适配，抛错时回退内置）。
        // 本 demo 用内置逻辑演示，接入自定义时把下面的注释打开即可：
        // getArtwork: (song) => [
        //   {
        //     src: song?.album?.picUrl ?? '',
        //     sizes: '96x96',
        //     type: 'image/png',
        //   },
        // ],
      },
    },
  });

  // 页面内镜像 navigator.mediaSession 收到的内容：
  // 真实效果在锁屏 / 通知栏 / 耳机线控 / Chrome 媒体中心（标签页的播放控制图标）查看
  const playbackState = !currentSong ? 'none' : playing ? 'playing' : 'paused';
  const artwork = currentSong?.album?.picUrl;

  return (
    <div style={{ fontSize: 12, color: '#666' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        <button type="button" onClick={onTogglePlay}>
          {playing ? '暂停' : '播放'}
        </button>
        <button type="button" onClick={playNext}>
          下一首
        </button>
      </div>

      <div
        style={{
          marginTop: 12,
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          padding: 12,
          border: '1px solid #e5e6eb',
          borderRadius: 8,
          maxWidth: 420,
        }}
      >
        {artwork ? (
          <img
            src={artwork}
            alt="封面"
            style={{ width: 56, height: 56, borderRadius: 6 }}
          />
        ) : (
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: 6,
              background: '#f0f0f0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#bbb',
            }}
          >
            无封面
          </div>
        )}
        <div>
          <div style={{ fontWeight: 600, color: '#333' }}>
            {currentSong?.name ?? '未播放'}
          </div>
          <div>{currentSong?.artist?.name ?? '-'}</div>
          <div style={{ marginTop: 4 }}>
            系统播放状态：<b>{playbackState}</b>
            <span style={{ color: '#999' }}>（镜像 navigator.mediaSession.playbackState）</span>
          </div>
        </div>
      </div>

      <div style={{ marginTop: 12, color: '#999' }}>
        💡 MediaSession 的效果在<strong>页面之外</strong>：锁屏 / 通知栏 / 耳机线控 /
        Chrome 媒体中心（标签页上的播放控制图标会显示本页元数据与播放状态）。
        此处的卡片是对系统侧数据的镜像——切歌后看 Chrome 媒体中心即可验证：
        封面、歌名、歌手自动同步，媒体键 / 锁屏按钮可直接控制本播放器。
      </div>
    </div>
  );
};
