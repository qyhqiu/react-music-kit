import { Audio } from 'react-music-kit/mobile';

export default () => (
  <Audio
    src="https://storage.360buyimg.com/jdcdkh/SMB/VCG231024564.wav"
    type="none"
  >
    <Audio.PlayButton />
    <Audio.ProgressBar />
    <Audio.TimeDisplay />
  </Audio>
);
