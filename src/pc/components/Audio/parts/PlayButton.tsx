import React from 'react';

import classNames from 'classnames';
import { Icon } from '../../../../shared/components/Icons';
import { useAudioContext } from '../context';

export const PlayButton: React.FC<{ className?: string }> = ({ className }) => {
  const { playing, isReady, isLive, togglePlay } = useAudioContext();

  const disabled = !isReady && !isLive;

  return (
    <Icon
      type={playing ? 'pause-circle' : 'play-circle'}
      className={classNames(className, {
        'music-kit-audio-play': playing,
        'music-kit-audio-pause': !playing,
        disabled,
      })}

      onClick={togglePlay}
    />
  );
};
PlayButton.displayName = 'Audio.PlayButton';
