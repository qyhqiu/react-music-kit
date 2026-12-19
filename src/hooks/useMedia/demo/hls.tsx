import { useMedia } from 'react-music-kit/hooks';

const HLS_SRC =
  'https://stream.mux.com/v69RSHhFelSm4701snP22dYz2jICy4E4FUyk02rW4gxRM.m3u8';

export default () => {
  const {
    playing,
    buffering,
    isLive,
    isAtLiveEdge,
    canSeek,
    currentTime,
    seekable,
    togglePlay,
    seek,
    seekToLiveEdge,
  } = useMedia({
    mediaType: 'audio',
    src: HLS_SRC,
    crossOrigin: 'anonymous',
  });

  const rangeStart = seekable[0]?.start ?? 0;
  const rangeEnd = seekable[seekable.length - 1]?.end ?? 0;

  return (
    <div>
      <button onClick={togglePlay}>{playing ? '暂停' : '播放'}</button>
      <button onClick={() => seekToLiveEdge(true)} disabled={isAtLiveEdge}>
        回到直播边缘
      </button>
      <input
        type="range"
        min={rangeStart}
        max={rangeEnd || 0}
        step={0.1}
        value={Math.min(Math.max(currentTime, rangeStart), rangeEnd || 0)}
        disabled={!canSeek}
        onChange={(e) => seek(Number(e.target.value))}
      />
      <span>
        直播：{isLive ? '是' : '否'} | 位于直播边缘：
        {isAtLiveEdge ? '是' : '否'} | 可拖动(DVR)：{canSeek ? '是' : '否'} |
        进度：{currentTime.toFixed(1)}s{buffering && '（缓冲中…）'}
      </span>
    </div>
  );
};
