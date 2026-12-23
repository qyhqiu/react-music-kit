import { Audio } from 'react-music-kit/mobile';

const AUDIO_SRC = 'https://storage.360buyimg.com/jdcdkh/SMB/VCG231024564.wav';

export default () => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
    {/* progress：播放按钮 + 进度条 + 时间  */}
    <p> progress：播放按钮 + 进度条 + 时间 </p>
    <Audio src={AUDIO_SRC} type="progress" />

    {/* icon：仅播放/暂停按钮 */}
    <p>icon：仅播放/暂停按钮 </p>
    <Audio src={AUDIO_SRC} type="icon" />
  </div>
);
