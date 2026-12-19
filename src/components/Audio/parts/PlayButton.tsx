import React from 'react';

import classNames from 'classnames';
import { Icon } from '../../Icon';
import { useAudioContext } from '../context';

export const PlayButton: React.FC<{ className?: string }> = ({ className }) => {
  const { playing, isReady, isLive, togglePlay } = useAudioContext();

  const disabled = !isReady && !isLive;

  return (
    <Icon
      type={playing ? 'pause-circle' : 'play-circle'}
      className={classNames('audio-play play', className, {
        disabled,
      })}

      onClick={togglePlay}
    />
  );
};
PlayButton.displayName = 'Audio.PlayButton';
