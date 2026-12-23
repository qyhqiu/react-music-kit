import { AudioPlayer } from 'react-music-kit';
import type { SongListItemProps } from 'react-music-kit/pc/AudioPlayer';

const AUDIO_SRC = 'https://storage.360buyimg.com/jdcdkh/SMB/VCG231024564.wav';

const service = () => Promise.resolve(AUDIO_SRC);

const defaultPlayList = [
  {
    id: 209643,
    name: '日不落',
    duration: 228506,
    album: {
      id: 21325,
      name: '特务J',
      picUrl:
        'https://p3.music.126.net/Yu--DIhsQSoei6XQTrSUNA==/109951163200168756.jpg',
    },
    artist: { name: '蔡依林', id: 7219 },
  },
  {
    id: 144380,
    name: '天涯',
    duration: 328040,
    album: {
      id: 14428,
      name: '为爱走天涯',
      picUrl:
        'https://p4.music.126.net/gzY480I8iog5p0RnuYjV2Q==/109951165611278716.jpg',
    },
    artist: { name: '任贤齐', id: 4895 },
  },
];

function MyIndex({ index, isCurrent }: SongListItemProps) {
  return (
    <span style={{ width: 28, color: isCurrent ? '#1677ff' : '#999' }}>
      {index + 1}
    </span>
  );
}

function MyActions({
  item,
  removeFromPlaylist,
}: Pick<SongListItemProps, 'item' | 'removeFromPlaylist'>) {
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        removeFromPlaylist(item.id);
      }}
    >
      删除
    </button>
  );
}

export default function Demo() {
  return (
    <AudioPlayer
      audioId="playlist-slots-demo"
      service={service}
      defaultPlayList={defaultPlayList}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <AudioPlayer.PrevButton />
          <AudioPlayer.PlayButton />
          <AudioPlayer.NextButton />
          <AudioPlayer.ModeButton />
          <AudioPlayer.TimeDisplay />
          <AudioPlayer.VolumeControl orientation="vertical" />
        </div>
        <AudioPlayer.ProgressBar />
        <div style={{ width: 380 }}>
          <AudioPlayer.PlayList
            height={300}
            header={(defaultHeader) => (
              <div>
                {defaultHeader}
                <div style={{ fontSize: 12, color: '#999' }}>
                  自定义头部内容（函数式包装默认头部）
                </div>
              </div>
            )}
            renderIndex={(props) => <MyIndex {...props} />}
            renderCover={({ item }) => (
              <img
                src={item.album.picUrl}
                alt=""
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 4,
                  objectFit: 'cover',
                }}
              />
            )}
            renderInfo={({ item, isCurrent }) => (
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ color: isCurrent ? '#1677ff' : undefined }}>
                  {item.name}
                </div>
                <div style={{ fontSize: 12, color: '#999' }}>
                  {item.artist.name}
                </div>
              </div>
            )}
            renderDuration={({ item }) => (
              <span style={{ fontSize: 12, color: '#999' }}>
                {Math.floor(item.duration / 1000)}s
              </span>
            )}
            renderActions={({ item, removeFromPlaylist }) => (
              <MyActions item={item} removeFromPlaylist={removeFromPlaylist} />
            )}
            emptyContent={
              <p style={{ textAlign: 'center', color: '#999' }}>
                当前播放列表为空
              </p>
            }
            onDiscover={() => console.log('去发现音乐')}
          />
        </div>
      </div>
    </AudioPlayer>
  );
}
