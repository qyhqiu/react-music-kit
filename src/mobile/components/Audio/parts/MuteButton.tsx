import React from 'react';

import { Icon } from '../../../../shared/components/Icons';
import { useAudioContext } from '../context';

export const MuteButton: React.FC<{ className?: string }> = ({ className }) => {
  const { muted, volume, toggleMute } = useAudioContext();

  // 统一判断当前是否处于静音态
  const isMuted = muted || volume <= 0;

  return (
    <Icon
      className={className}
      type={isMuted ? 'volume-mute' : 'volume'}
      onClick={toggleMute}
    />
  );
};
MuteButton.displayName = 'Audio.MuteButton';
