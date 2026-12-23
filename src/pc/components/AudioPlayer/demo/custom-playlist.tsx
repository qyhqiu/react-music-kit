import { AudioPlayer } from 'react-music-kit';

const service = () =>
  Promise.resolve('https://storage.360buyimg.com/jdcdkh/SMB/VCG231024564.wav');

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
    artist: {
      name: '蔡依林',
      id: 7219,
    },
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

export default function Demo() {
  return (
    <AudioPlayer
      service={service}
      defaultPlayList={defaultPlayList}
      audioId="custom-playlist-player"
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <AudioPlayer.PrevButton />
        <AudioPlayer.PlayButton />
        <AudioPlayer.NextButton />
        <AudioPlayer.PlayListControl>
          <AudioPlayer.PlayList
            showHeader={false}
            renderItem={({
              item,
              index,
              isCurrent,
              onTogglePlay,
              switchToPlaylistSong,
              removeFromPlaylist,
            }) => (
              <div
                data-song-id={item.id}
                onClick={() =>
                  isCurrent ? onTogglePlay() : switchToPlaylistSong(item)
                }
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '6px 8px',
                  cursor: 'pointer',
                }}
              >
                <span>{index + 1}</span>
                <span>{item.name}</span>
                {isCurrent && <span>播放中</span>}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    removeFromPlaylist(item.id);
                  }}
                >
                  删除
                </button>
              </div>
            )}
          />
        </AudioPlayer.PlayListControl>
        <AudioPlayer.PlaybackRateControl />
        <AudioPlayer.VolumeControl />
      </div>
    </AudioPlayer>
  );
}
