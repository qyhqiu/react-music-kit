import React from 'react';

import classNames from 'classnames';

import Loading from '../../../../../shared/_internal/pc/Loading';

import {
  selectBuffering,
  selectCurrentSong,
  selectIsReady,
  selectSeeking,
} from '../../../../../selectors';

import { EMPTY_COVER } from '../../../../../constants';
import { usePlayerPhysicalStore, usePlayerStore } from '../../../../../hooks';

import './style.less';

export const AlbumCover = ({
  className,
  children,
}: {
  className?: string;
  children?: React.ReactNode;
}) => {
  const currentSong = usePlayerStore(selectCurrentSong);
  const isReady = usePlayerPhysicalStore(selectIsReady);
  const buffering = usePlayerPhysicalStore(selectBuffering);
  const seeking = usePlayerPhysicalStore(selectSeeking);

  // 过滤掉拖拽（seeking）时的 buffering，防止进度条拖动引起封面闪动
  const isLoading = !!currentSong && (!isReady || (buffering && !seeking));

  return (
    <div className={classNames('music-kit-album-cover-wrapper', className)}>
      <img
        src={currentSong?.album?.picUrl || EMPTY_COVER}
        alt=""
        className="album-img"
      />

      {isLoading ? (
        <Loading color="#fff" background="rgba(0, 0, 0, 0.25)" />
      ) : (
        children && <div className="album-img-overlay">{children}</div>
      )}
    </div>
  );
};

AlbumCover.displayName = 'AudioPlayer.AlbumCover';
