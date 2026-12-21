import React from 'react';
import { MuteButton } from '../parts/MuteButton';
import { PlayButton } from '../parts/PlayButton';
import { ProgressBar } from '../parts/ProgressBar';
import { TimeDisplay } from '../parts/TimeDisplay';

export const AudioProgressPreset: React.FC = () => (
  <div
    className="music-kit-audio-progress-preset"
    style={{ display: 'flex', alignItems: 'center', gap: 12 }}
  >
    <PlayButton />
    <ProgressBar />
    <TimeDisplay />
    <MuteButton />
  </div>
);
