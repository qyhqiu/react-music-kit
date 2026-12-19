import React from 'react';

import { Icon } from '../../Icon';
import { useAudioContext } from '../context';

export const MuteButton: React.FC<{ className?: string }> = ({ className }) => {
  const { muted, volume, toggleMute } = useAudioContext();

  // 统一判断当前是否处于静音态
  const isMuted = muted || volume <= 0;

  return (
    <Icon
      title={isMuted ? '取消静音' : '静音'}
      className={className}
      type={isMuted ? 'volume-mute' : 'volume'}
      onClick={toggleMute}
    />
  );
};
MuteButton.displayName = 'Audio.MuteButton';
