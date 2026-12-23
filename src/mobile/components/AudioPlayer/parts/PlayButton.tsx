import React from 'react';

import classNames from 'classnames';
import { Icon } from '../../../../shared/components/Icons';

import {
  usePlayerActions,
  usePlayerPhysicalStore,
  usePlayerStore,
} from '../../../../hooks';
import {
  selectIsPlaying,
  selectIsReady,
  selectPlaying,
  selectPlayList,
} from '../../../../selectors';

export const PlayButton: React.FC<{ className?: string }> = ({ className }) => {
  const physicalPlaying = usePlayerPhysicalStore(selectPlaying);
  const isPlaying = usePlayerStore(selectIsPlaying);
  const playList = usePlayerStore(selectPlayList);
  const { onTogglePlay } = usePlayerActions();

  const isReady = usePlayerPhysicalStore(selectIsReady);

  const hasSongs = playList.length > 0;

  // 意图是播放，且（音频已就绪 或 已经在物理播放），才显示“暂停”图标。
  // 这样切歌瞬间（isReady 变 false），图标会自动变成“播放”。
  const playing = isPlaying && (isReady || physicalPlaying);

  return (
    <div
      title={playing ? '暂停' : '播放'}
      className={classNames('play-toggle', className, {
        'no-list': !hasSongs,
      })}
      onClick={onTogglePlay}
    >
      <Icon type="play-to-pause-outlined" active={playing} />
    </div>
  );
};

PlayButton.displayName = 'AudioPlayer.PlayButton';
