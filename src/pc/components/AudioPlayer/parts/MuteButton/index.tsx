import React from 'react';

import { Icon } from '../../../../../shared/components/Icons';

import {
  usePlayerActions,
  usePlayerPhysicalStore,
  usePlayerStore,
} from '../../../../../hooks';
import { selectMuted, selectVolume } from '../../../../../selectors';

export const MuteButton: React.FC<{ className?: string }> = ({ className }) => {
  const { onToggleMute } = usePlayerActions();

  const muted = usePlayerPhysicalStore(selectMuted);
  const volume = usePlayerStore(selectVolume);

  // 统一判断当前是否处于静音态
  const isMuted = muted || volume <= 0;

  return (
    <Icon
      className={className}
      type={isMuted ? 'volume-mute' : 'volume'}
      onClick={onToggleMute}
    />
  );
};

MuteButton.displayName = 'AudioPlayer.MuteButton';
