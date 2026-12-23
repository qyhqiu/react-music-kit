import { memo } from 'react';

import classNames from 'classnames';
import { EMPTY_COVER } from '../../../../../constants';
import { Icon, WavePlaying } from '../../../../../shared/components/Icons';
import { formatSeconds } from '../../../../../utils/format';

import type { PlayListProps, SongListItemProps } from './types';

type Props = SongListItemProps &
  Pick<
    PlayListProps,
    | 'renderIndex'
    | 'renderCover'
    | 'renderInfo'
    | 'renderDuration'
    | 'renderActions'
  >;

export const SongItem = memo(function SongListItem(props: Props) {
  const {
    item,
    index,
    isCurrent,
    waveActive,
    onTogglePlay,
    switchToPlaylistSong,
    removeFromPlaylist,
    renderIndex,
    renderCover,
    renderInfo,
    renderDuration,
    renderActions,
  } = props;

  return (
    <div
      data-song-id={item.id}
      className={classNames('playlist-item list-item', 'flex-c', {
        'active-cur': isCurrent,
      })}
      onClick={() => (isCurrent ? onTogglePlay() : switchToPlaylistSong(item))}
    >
      {/* 1. 序号/波浪区 */}
      {renderIndex ? (
        renderIndex(props)
      ) : (
        <div className="list-idx">
          {isCurrent ? (
            <WavePlaying
              active={waveActive}
              color="var(--music-kit-wave-background, #e61723)"
            />
          ) : (
            <span className="idx-num">{index + 1}</span>
          )}
        </div>
      )}

      {/* 2. 封面区 */}
      {renderCover ? (
        renderCover(props)
      ) : (
        <div className="song-play-cover">
          <img
            src={item?.album?.picUrl || EMPTY_COVER}
            alt=""
            className="song-img album-cover"
          />
          <div className="cover-mask"></div>
          <div className={waveActive ? 'cover-pause' : 'cover-play'}></div>
        </div>
      )}

      {/* 3. 歌曲信息区 */}
      {renderInfo ? (
        renderInfo(props)
      ) : (
        <div className="intros">
          <div className="song-name">{item?.name}</div>
          <div className="artist">{item?.artist?.name}</div>
        </div>
      )}

      {/* 4. 时长区 */}
      {renderDuration ? (
        renderDuration(props)
      ) : (
        <div className="time">
          {item.duration
            ? formatSeconds(item.duration / 1000, 'mm:ss')
            : '00:00'}
        </div>
      )}

      {/* 5. 操作区 (非常容易冲突，所以 stopPropagation) */}
      {renderActions ? (
        <div className="custom-actions" onClick={(e) => e.stopPropagation()}>
          {renderActions(props)}
        </div>
      ) : (
        <div className="song-opts flex-c" onClick={(e) => e.stopPropagation()}>
          <Icon onClick={() => removeFromPlaylist(item.id)} type="delete" />
        </div>
      )}
    </div>
  );
});
