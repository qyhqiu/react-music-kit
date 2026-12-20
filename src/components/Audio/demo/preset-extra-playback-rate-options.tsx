import { Audio } from 'react-music-kit';

export default () => (
  <Audio
    src="https://storage.360buyimg.com/jdcdkh/SMB/VCG231024564.wav"
    type="progress"
  >
    <Audio.PlaybackRateControl
      options={[
        {
          label: '1倍',
          value: 1,
        },
        {
          label: '1.5倍',
          value: 1.5,
        },
      ]}
    />
  </Audio>
);
