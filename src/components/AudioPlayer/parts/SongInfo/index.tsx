import React from 'react';

import classNames from 'classnames';

import { usePlayerStore } from '../../../../hooks';
import { selectCurrentSong } from '../../../../selectors';

import './style.less';

export const SongInfo: React.FC<{ className?: string }> = ({ className }) => {
  const currentSong = usePlayerStore(selectCurrentSong);

  return (
    <div className={classNames('audio-song_info', className)}>
      {currentSong ? (
        <div>
          <span className="song_name" title={currentSong?.name}>
            {currentSong?.name}
          </span>
          <span className="artist" title={currentSong?.artist?.name}>
            &nbsp;{'-'}&nbsp;
            {currentSong?.artist?.name}
          </span>
        </div>
      ) : (
        <div>音乐-陪着我·不要停</div>
      )}
    </div>
  );
};

SongInfo.displayName = 'AudioPlayer.SongInfo';
