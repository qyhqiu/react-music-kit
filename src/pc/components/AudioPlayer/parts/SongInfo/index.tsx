import React from 'react';

import classNames from 'classnames';

import { usePlayerStore } from '../../../../../hooks';
import { selectCurrentSong } from '../../../../../selectors';

import './style.less';

export const SongInfo: React.FC<{ className?: string }> = ({ className }) => {
  const currentSong = usePlayerStore(selectCurrentSong);

  return (
    <div className={classNames('music-kit-song-info-wrapper', className)}>
      {currentSong ? (
        <>
          <div className="song-name" title={currentSong?.name}>
            {currentSong?.name}
          </div>
          <div className="artist" title={currentSong?.artist?.name}>
            &nbsp;{'-'}&nbsp;
            {currentSong?.artist?.name}
          </div>
        </>
      ) : (
        <div>音乐-陪着我·不要停</div>
      )}
    </div>
  );
};

SongInfo.displayName = 'AudioPlayer.SongInfo';
