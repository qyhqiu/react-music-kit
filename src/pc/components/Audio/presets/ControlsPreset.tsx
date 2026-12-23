import React from 'react';
import { PlaybackRateControl } from '../parts/PlaybackRateControl';
import { PlayButton } from '../parts/PlayButton';
import { ProgressBar } from '../parts/ProgressBar';
import { TimeDisplay } from '../parts/TimeDisplay';
import { VolumeControl } from '../parts/VolumeControl';

export const AudioControlsPreset: React.FC = () => (
  <div
    className="music-kit-audio-controls-preset"
    style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}
  >
    <PlayButton />
    <ProgressBar />
    <TimeDisplay />
    <VolumeControl />
    <PlaybackRateControl />
  </div>
);
