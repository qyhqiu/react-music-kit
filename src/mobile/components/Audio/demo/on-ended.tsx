import { useState } from 'react';
import { Audio } from 'react-music-kit/mobile';

export default function Demo() {
  const [endedCount, setEndedCount] = useState(0);

  return (
    <div>
      <Audio
        src="https://storage.360buyimg.com/jdcdkh/SMB/VCG231024564.wav"
        // 播放完成时触发：单曲场景可做自动切歌、播放完成埋点等
        onMediaEvent={(event) => {
          if (event.type === 'ended') {
            setEndedCount((count) => count + 1);
          }
          console.log('event--', event);
        }}
      />
      <p>播放完成次数：{endedCount}</p>
    </div>
  );
}
