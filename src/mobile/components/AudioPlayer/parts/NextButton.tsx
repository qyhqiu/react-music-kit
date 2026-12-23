import React from 'react';

import classNames from 'classnames';

import { usePlayerActions, usePlayerStore } from '../../../../hooks';
import { selectPlayList } from '../../../../selectors';
import { Icon } from '../../../../shared/components/Icons';

export const NextButton: React.FC<{ className?: string }> = ({ className }) => {
  const { playNext } = usePlayerActions();
  const playList = usePlayerStore(selectPlayList);

  const hasSongs = playList.length > 0;

  return (
    <div
      title="下一首"
      className={classNames('play-next', className, {
        'no-list': !hasSongs,
      })}
      onClick={playNext}
    >
      <Icon type="next" />
    </div>
  );
};

NextButton.displayName = 'AudioPlayer.NextButton';
