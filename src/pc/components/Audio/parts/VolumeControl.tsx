import React from 'react';

import { VolumeControl as BaseVolumeControl } from '../../../../shared/_internal/pc/VolumeControl';
import { useAudioContext } from '../context';
import { MuteButton } from './MuteButton';

export interface VolumeControlProps {
  className?: string;
  orientation?: 'horizontal' | 'vertical';
}

export const VolumeControl: React.FC<VolumeControlProps> = ({
  className,
  orientation = 'horizontal',
}) => {
  const { volume, setVolume, muted } = useAudioContext();

  return (
    <BaseVolumeControl
      volume={volume}
      muted={muted}
      onChange={setVolume}
      orientation={orientation}
      className={className}
      muteButton={<MuteButton />}
    />
  );
};

VolumeControl.displayName = 'Audio.VolumeControl';
