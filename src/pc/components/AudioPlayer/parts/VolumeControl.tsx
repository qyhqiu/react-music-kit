import React from 'react';

import {
  usePlayerActions,
  usePlayerPhysicalStore,
  usePlayerStore,
} from '../../../../hooks';
import { selectMuted, selectVolume } from '../../../../selectors';
import { VolumeControl as BaseVolumeControl } from '../../../../shared/_internal/pc/VolumeControl';
import { MuteButton } from './MuteButton';

export interface VolumeControlProps {
  className?: string;
  orientation?: 'horizontal' | 'vertical';
}

export const VolumeControl: React.FC<VolumeControlProps> = ({
  className,
  orientation = 'horizontal',
}) => {
  const muted = usePlayerPhysicalStore(selectMuted);
  const volume = usePlayerStore(selectVolume);
  const { onVolumeChange } = usePlayerActions();

  return (
    <BaseVolumeControl
      volume={volume}
      muted={muted}
      onChange={onVolumeChange}
      orientation={orientation}
      className={className}
      muteButton={<MuteButton />}
    />
  );
};

VolumeControl.displayName = 'AudioPlayer.VolumeControl';
