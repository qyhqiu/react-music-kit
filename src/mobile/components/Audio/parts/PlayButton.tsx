import React from 'react';

import classNames from 'classnames';
import { Icon } from '../../../../shared/components/Icons';
import { useAudioContext } from '../context';

export const PlayButton: React.FC<{ className?: string }> = ({ className }) => {
  const { playing, isReady, isLive, togglePlay } = useAudioContext();

  const disabled = !isReady && !isLive;

  return (
    <Icon
      type="play-to-pause-outlined"
      className={classNames(className, {
        'music-kit-mobile-audio-play': playing,
        'music-kit-mobile-audio-pause': !playing,
        disabled,
      })}
      active={playing}
      onClick={togglePlay}
    />
  );
};
PlayButton.displayName = 'Audio.PlayButton';
