import { useEffect, useRef } from 'react';
import { useMedia } from 'react-music-kit/hooks';

const VIDEO_SRC = 'https://storage.360buyimg.com/nutui/video/video_NutUI.mp4';

export default () => {
  const containerRef = useRef<HTMLDivElement>(null);

  const { mediaEl, playing, currentTime, duration, togglePlay, seek } =
    useMedia({
      mediaType: 'video',
      src: VIDEO_SRC,
      container: containerRef,
    });

  // video 元素尺寸由业务样式控制，这里让它铺满容器
  useEffect(() => {
    if (!mediaEl) return;
    mediaEl.style.width = '100%';
    mediaEl.style.height = '100%';
    mediaEl.style.display = 'block';
  }, [mediaEl]);

  return (
    <div>
      <div
        ref={containerRef}
        style={{ width: 480, height: 270, background: '#000' }}
      />
      <div>
        <button onClick={togglePlay}>{playing ? '暂停' : '播放'}</button>
        <input
          type="range"
          min={0}
          max={duration || 0}
          step={0.1}
          value={Math.min(currentTime, duration || 0)}
          onChange={(e) => seek(Number(e.target.value))}
        />
        <span>
          {currentTime.toFixed(1)} / {duration.toFixed(1)}s
        </span>
      </div>
    </div>
  );
};
