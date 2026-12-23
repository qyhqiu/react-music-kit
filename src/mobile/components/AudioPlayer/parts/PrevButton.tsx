import React from 'react';

import classNames from 'classnames';
import { usePlayerActions, usePlayerStore } from '../../../../hooks';
import { selectPlayList } from '../../../../selectors';
import { Icon } from '../../../../shared/components/Icons';

export const PrevButton: React.FC<{ className?: string }> = ({ className }) => {
  const { playPrev } = usePlayerActions();
  const playList = usePlayerStore(selectPlayList);
  const hasSongs = playList.length > 0;

  return (
    <div
      title="上一首"
      className={classNames('play-prev', className, {
        'no-list': !hasSongs,
      })}
      onClick={playPrev}
    >
      <Icon type="prev" />
    </div>
  );
};

PrevButton.displayName = 'AudioPlayer.PrevButton';
