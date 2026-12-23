import { Audio } from 'react-music-kit';

const AUDIO_SRC = 'https://storage.360buyimg.com/jdcdkh/SMB/VCG231024564.wav';

export default () => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
    {/* progress：播放按钮 + 进度条 + 时间 + 静音 */}
    <Audio src={AUDIO_SRC} type="progress" />

    {/* controls：播放按钮 + 进度条 + 时间 + 音量 + 倍速 */}
    <Audio src={AUDIO_SRC} type="controls" volume={0.5} />

    {/* icon：仅播放/暂停按钮 */}
    <Audio src={AUDIO_SRC} type="icon" />
  </div>
);
