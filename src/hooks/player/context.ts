import React from 'react';

export interface AudioPlayerContextValue {
  audioId?: string;
}

export const AudioPlayerContext =
  React.createContext<AudioPlayerContextValue | null>(null);
