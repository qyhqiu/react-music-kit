import React from 'react';

import classNames from 'classnames';
import { usePlayerActions, usePlayerStore } from '../../../hooks';
import { selectPlayList } from '../../../selectors';
import { Icon } from '../../Icon';

export const PrevButton: React.FC<{ className?: string }> = ({ className }) => {
  const { playPrev } = usePlayerActions();
  const playList = usePlayerStore(selectPlayList);
  const hasSongs = playList.length > 0;

  return (
    <div
      title="上一首"
      className={classNames('play_prev', className, {
        no_list: !hasSongs,
      })}
      onClick={playPrev}
    >
      <Icon type="prev" />
    </div>
  );
};

PrevButton.displayName = 'AudioPlayer.PrevButton';
