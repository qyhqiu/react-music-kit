import React, { useCallback } from 'react';

import BScroll from '@better-scroll/core';
import MouseWheel from '@better-scroll/mouse-wheel';
import ScrollBar from '@better-scroll/scroll-bar';
import classNames from 'classnames';

import {
  usePlayerActions,
  usePlayerPhysicalStore,
  usePlayerStore,
} from '../../../../../hooks';
import { usePlaylistScroll } from '../../../../../shared/_internal/hooks/usePlaylistScroll';
import type { SongItem } from '../../../../../types';

import { EmptyState } from './EmptyState';
import { PlayListHeader } from './Header';
import { SongItem as SongListItem } from './SongItem';
import type { PlayListProps, SongListItemProps } from './types';

import './style.less';

BScroll.use(ScrollBar);
BScroll.use(MouseWheel);

export const PlayList: React.FC<PlayListProps> = (props) => {
  const {
    isOpen = true,
    audioId,
    closePopover = () => {},
    className = '',
    style = {},
    styles = {},
    closable = true,
    showHeader = true,
    header,
    height = 360,
    renderItem,
    renderIndex,
    renderCover,
    renderInfo,
    renderDuration,
    renderActions,
    emptyContent,
    onDiscover,
  } = props;

  const {
    onTogglePlay,
    removeFromPlaylist,
    clearPlaylist,
    switchToPlaylistSong,
  } = usePlayerActions(audioId);

  const playList = usePlayerStore((s) => s.playList, audioId);
  const currentPlayingSongId = usePlayerStore(
    (s) => s.currentPlayingSongId,
    audioId,
  );
  const isReady = usePlayerPhysicalStore((s) => s.isReady, audioId);
  const playing = usePlayerPhysicalStore((s) => s.playing, audioId);
  const buffering = usePlayerPhysicalStore((s) => s.buffering, audioId);
  const seeking = usePlayerPhysicalStore((s) => s.seeking, audioId);

  const { listRef } = usePlaylistScroll({
    isOpen,
    currentSongId: currentPlayingSongId,
    listLength: playList.length,
    bscrollOptions: {
      mouseWheel: true,
      scrollbar: {
        fade: true,
        interactive: true,
        scrollbarTrackClickable: true,
      },
    },
  });

  const handleSwitch = useCallback(
    (item: SongItem) => switchToPlaylistSong(item),
    [switchToPlaylistSong],
  );
  const handleRemove = useCallback(
    (id: SongItem['id']) => removeFromPlaylist(id),
    [removeFromPlaylist],
  );

  const hasSongs = playList.length > 0;
  const isVisualPlaying = playing && isReady && !(buffering && !seeking);

  return (
    <div
      className={classNames('music-kit-playlist', className)}
      style={{ ...style, ...styles?.root }}
    >
      <PlayListHeader
        isOpen={isOpen}
        total={playList.length}
        hasSongs={hasSongs}
        closable={closable}
        showHeader={showHeader}
        header={header}
        closePopover={closePopover}
        onClear={clearPlaylist}
      />

      <div
        className={classNames('music-kit-playlist-scroll', {
          'mt-20': showHeader,
        })}
        style={{
          maxHeight: height,
          ...styles?.content,
        }}
        ref={listRef}
      >
        {hasSongs ? (
          <div>
            {playList.map((item, idx) => {
              const isCurrent = item.id === currentPlayingSongId;
              const itemProps: SongListItemProps = {
                item,
                index: idx,
                isCurrent,
                waveActive: isCurrent && isVisualPlaying,
                onTogglePlay,
                switchToPlaylistSong: handleSwitch,
                removeFromPlaylist: handleRemove,
              };

              if (renderItem) {
                return (
                  <React.Fragment key={item.id}>
                    {renderItem(itemProps)}
                  </React.Fragment>
                );
              }

              return (
                <SongListItem
                  key={item.id}
                  {...itemProps}
                  renderIndex={renderIndex}
                  renderCover={renderCover}
                  renderInfo={renderInfo}
                  renderDuration={renderDuration}
                  renderActions={renderActions}
                />
              );
            })}
          </div>
        ) : emptyContent ? (
          emptyContent
        ) : (
          <EmptyState onDiscover={onDiscover} />
        )}
      </div>
    </div>
  );
};

export * from './types';

PlayList.displayName = 'AudioPlayer.PlayList';
