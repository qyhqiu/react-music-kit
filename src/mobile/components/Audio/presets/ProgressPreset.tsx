import React from 'react';
import { PlayButton } from '../parts/PlayButton';
import { ProgressBar } from '../parts/ProgressBar';
import { TimeDisplay } from '../parts/TimeDisplay';

export const AudioProgressPreset: React.FC = () => (
  <div
    className="music-kit-mobile-audio-progress-preset"
    style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      gap: 12,
    }}
  >
    <div>
      <ProgressBar />
      <div style={{ marginTop: 12 }}>
        <TimeDisplay split>
          <TimeDisplay.CurrentTime />
          <TimeDisplay.Duration />
        </TimeDisplay>
      </div>
    </div>
    <PlayButton />
  </div>
);
