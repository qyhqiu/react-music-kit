import { useEffect } from 'react';

import type { PhysicalState } from '../../../store/physical/types';

type Deps = {
  audio: {
    audioEl: HTMLAudioElement | null;
    buffering: boolean;
    buffered: { start: number; end: number }[];
    ended: boolean;
    isLive: boolean;
    seeking: boolean;
    muted: boolean;
    preservesPitch: boolean;
    playbackRate: number;
  } | null;
  batchUpdate: (payload: Partial<PhysicalState>) => void;
};

export function useFullPhysicalSync({ audio, batchUpdate }: Deps) {
  useEffect(() => {
    if (!audio) return;
    batchUpdate({
      audioEl: audio.audioEl,
      buffering: audio.buffering,
      buffered: audio.buffered,
      ended: audio.ended,
      isLive: audio.isLive,
      seeking: audio.seeking,
      muted: audio.muted,
      preservesPitch: audio.preservesPitch,
      playbackRate: audio.playbackRate,
    });
  }, [
    audio?.audioEl,
    audio?.buffering,
    audio?.buffered,
    audio?.ended,
    audio?.isLive,
    audio?.seeking,
    audio?.muted,
    audio?.preservesPitch,
    audio?.playbackRate,
    batchUpdate,
  ]);
}
