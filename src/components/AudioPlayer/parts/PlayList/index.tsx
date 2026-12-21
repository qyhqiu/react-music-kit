import React, { useCallback, useEffect, useRef } from 'react';

import BScroll from '@better-scroll/core';
import MouseWheel from '@better-scroll/mouse-wheel';
import ScrollBar from '@better-scroll/scroll-bar';
import classNames from 'classnames';

import {
  usePlayerActions,
  usePlayerPhysicalStore,
  usePlayerStore,
} from '../../../../hooks';
import type { SongItem } from '../../../../types';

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

  const bsRef = useRef<BScroll | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const roRef = useRef<ResizeObserver | null>(null);

  const handleSwitch = useCallback(
    (item: SongItem) => switchToPlaylistSong(item),
    [switchToPlaylistSong],
  );
  const handleRemove = useCallback(
    (id: SongItem['id']) => removeFromPlaylist(id),
    [removeFromPlaylist],
  );

  const scrollToCurrent = useCallback(
    (id: SongItem['id'] | null | undefined) => {
      const bs = bsRef.current;
      if (!bs || id == null) return;
      // 如果内容高度都没有超出容器，无需滚动
      if (bs.maxScrollY >= 0) return;

      const el = listRef.current?.querySelector<HTMLElement>(
        `[data-song-id="${CSS.escape(String(id))}"]`, // 使用 renderItem 时，根元素需要加 data-song-id={item.id}，否则切歌自动定位不会生效
      );
      if (!el) return;
      bs.scrollToElement(el, 300, 0, 0);
    },
    [],
  );

  // 初始化与销毁 (只依赖 isOpen)
  useEffect(() => {
    if (!isOpen || !listRef.current) return;

    const initBS = () => {
      if (!listRef.current) return;

      if (!bsRef.current) {
        bsRef.current = new BScroll(listRef.current, {
          mouseWheel: true,
          scrollY: true,
          click: true,
          probeType: 1,
          bounce: false,
          scrollbar: {
            fade: true,
            interactive: true,
            scrollbarTrackClickable: true,
          },
        });
      }
      bsRef.current.refresh();
      scrollToCurrent(currentPlayingSongId);
    };

    // 首次打开，用 setTimeout 给弹窗动画留一点点时间
    const timer = setTimeout(initBS, 50);

    // 监听容器尺寸变化。无论弹窗动画怎么变，只要高度定下来，立刻刷新
    roRef.current = new ResizeObserver(() => {
      if (bsRef.current) {
        bsRef.current.refresh();
      }
    });

    if (listRef.current) {
      roRef.current.observe(listRef.current);
    }

    return () => {
      clearTimeout(timer);
      if (roRef.current) {
        roRef.current.disconnect();
        roRef.current = null;
      }
      if (bsRef.current) {
        bsRef.current.destroy();
        bsRef.current = null;
      }
    };
  }, [isOpen]); // eslint-disable-line react-hooks/exhaustive-deps

  // 监听列表长度变化，数据增删后刷新高度
  useEffect(() => {
    if (!isOpen || !bsRef.current) return;

    const timer = setTimeout(() => {
      if (bsRef.current) {
        bsRef.current.refresh();
        // 如果删除后不够滚了，强制复位到顶部
        if (bsRef.current.maxScrollY >= 0 && bsRef.current.y !== 0) {
          bsRef.current.scrollTo(0, 0, 0);
        }
      }
    }, 0);

    return () => clearTimeout(timer);
  }, [isOpen, playList.length]);

  // 监听当前歌曲变化，触发滚动
  useEffect(() => {
    if (!isOpen || !bsRef.current) return;

    const timer = setTimeout(() => {
      scrollToCurrent(currentPlayingSongId);
    }, 100);

    return () => clearTimeout(timer);
  }, [currentPlayingSongId, isOpen, scrollToCurrent]);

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
