import { memo } from 'react';

import classNames from 'classnames';
import { EMPTY_COVER } from '../../../../utils/const';
import { formatSeconds } from '../../../../utils/format';
import { Icon } from '../../../Icon';

import Wave from '../../components/Wave';
import type { PlayListProps, SongListItemProps } from './types';

const notImplemented = (feature: string) => {
  if (process.env.NODE_ENV !== 'production') {
    console.warn(`[TODO] ${feature} 暂未实现，待开发`);
  }
};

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
      className={classNames('playlist-item list_item', 'flex_c', {
        'is-active': isCurrent,
      })}
      onClick={() => (isCurrent ? onTogglePlay() : switchToPlaylistSong(item))}
    >
      {/* 1. 序号/波浪区 */}
      {renderIndex ? (
        renderIndex(props)
      ) : (
        <div className="list_idx">
          {isCurrent ? (
            <Wave active={waveActive} />
          ) : (
            <span className="idx_num">{index + 1}</span>
          )}
        </div>
      )}

      {/* 2. 封面区 */}
      {renderCover ? (
        renderCover(props)
      ) : (
        <div className="song_play_cover">
          <img
            src={item?.album?.picUrl || EMPTY_COVER}
            alt=""
            className="song_img album_cover"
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
          <div className="song_name">{item?.name}</div>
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
        <div className="song_opts flex_c" onClick={(e) => e.stopPropagation()}>
          <Icon
            title="添加歌曲"
            className="icon icon_add_"
            onClick={() => notImplemented('添加歌曲')}
            type="add"
          />
          <Icon
            title="收藏歌曲"
            className="icon icon_heart"
            onClick={() => notImplemented('收藏歌曲')}
            type="like"
          />
          <Icon
            title="下载歌曲"
            className="icon icon_download"
            onClick={() => notImplemented('下载歌曲')}
            type="download"
          />
          <Icon
            title="删除歌曲"
            className="icon icon_trash"
            onClick={() => removeFromPlaylist(item.id)}
            type="delete"
          />
        </div>
      )}
    </div>
  );
});
