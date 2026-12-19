import { useAudio } from 'react-music-kit/hooks';

const AUDIO_SRC = 'https://storage.360buyimg.com/jdcdkh/SMB/VCG231024564.wav';

export default () => {
  const { playing, audioEl, isReady, togglePlay } = useAudio({
    src: AUDIO_SRC,
    h5: true,
  });

  return (
    <div>
      <p>
        h5 模式：通过 <code>document.createElement('audio')</code> 创建并挂载到
        body，当前 audioEl：{audioEl ? '已创建' : '创建中…'}
      </p>
      <button onClick={togglePlay}>{playing ? '暂停' : '播放'}</button>
      <span>{isReady ? '已就绪' : '加载中…'}</span>
    </div>
  );
};
