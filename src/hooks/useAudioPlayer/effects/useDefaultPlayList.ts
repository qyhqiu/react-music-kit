import { useEffect } from 'react';

import { getOrCreatePlayerStore } from '../../../store/player/core';
import type { SongItem } from '../../../types';

export function useDefaultPlayList(
  defaultPlayList: SongItem[] = [],
  audioId?: string,
) {
  const { addToPlaylist } = getOrCreatePlayerStore(audioId).getState();

  useEffect(() => {
    if (!defaultPlayList.length) return;

    // addToPlaylist 内部会自动处理空列表和无效 currentPlayingSongId 的情况
    addToPlaylist(defaultPlayList);
  }, [defaultPlayList, addToPlaylist]);
}
