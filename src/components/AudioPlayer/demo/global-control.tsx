import { AudioPlayer } from 'react-music-kit';
import {
  usePlayerActions,
  usePlayerPhysicalStore,
} from 'react-music-kit/hooks';
import { selectPlaying } from 'react-music-kit/selectors';

const service = () =>
  Promise.resolve('https://storage.360buyimg.com/jdcdkh/SMB/VCG231024564.wav');

const defaultPlayList = [
  {
    id: 28978321,
    name: '逆流成河',
    duration: 125162,
    album: {
      id: 2970123,
      name: '来生',
      picUrl:
        'https://p3.music.126.net/mPie1IP6gYPnRmNYs-DkxA==/6623458046185325.jpg',
    },
    artist: {
      name: '金南玲',
      id: 8281,
    },
  },
];

function GlobalControls() {
  // 显式指定实例 id，可在 AudioPlayer 组件树外调用
  const { onTogglePlay, playNext, playPrev } = usePlayerActions(
    'global-control-player',
  );
  const playing = usePlayerPhysicalStore(
    selectPlaying,
    'global-control-player',
  );

  return (
    <div>
      <button onClick={playPrev}>上一首</button>
      <button onClick={onTogglePlay}>{playing ? '暂停' : '播放'}</button>
      <button onClick={playNext}>下一首</button>
    </div>
  );
}

export default function Demo() {
  return (
    <>
      <AudioPlayer
        service={service}
        defaultPlayList={defaultPlayList}
        audioId="global-control-player"
      />
      <GlobalControls />
    </>
  );
}
