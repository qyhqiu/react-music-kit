import { useEffect, useRef } from 'react';

import { getOrCreatePlayerStore } from '../../../store/player/core';
import type { SongItem } from '../../../types';

export function useDefaultPlayList(
  defaultPlayList: SongItem[] = [],
  audioId?: string,
) {
  const lastProcessedRef = useRef<{
    list: SongItem[];
    audioId?: string;
  } | null>(null);

  useEffect(() => {
    if (!defaultPlayList.length) return;

    const last = lastProcessedRef.current;
    if (last && last.list === defaultPlayList && last.audioId === audioId) {
      return;
    }

    getOrCreatePlayerStore(audioId).getState().addToPlaylist(defaultPlayList);

    lastProcessedRef.current = { list: defaultPlayList, audioId };
  }, [defaultPlayList, audioId]);
}
