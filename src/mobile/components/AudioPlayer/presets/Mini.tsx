import { ProgressBar, SafeArea } from 'antd-mobile';
import { AlbumCover } from '../parts/AlbumCover';
import { PlayButton } from '../parts/PlayButton';
import { PlayListControl } from '../parts/PlayListControl';
import { SongInfo } from '../parts/SongInfo';

import classNames from 'classnames';
import {
  usePlaybackTimeStore,
  usePlayerPhysicalStore,
} from '../../../../hooks';
import {
  selectDuration,
  selectPlaybackTimeSeconds,
} from '../../../../selectors';

export default function Mini() {
  const currentTime = usePlaybackTimeStore(selectPlaybackTimeSeconds);
  const duration = usePlayerPhysicalStore(selectDuration);

  const progress = duration
    ? Math.min(100, Math.max(0, (currentTime / duration) * 100))
    : 0;

  return (
    <div className="music-kit-mobile-audio-player-preset-container">
      <div className="mini-preset-container">
        <div className="flex-c left">
          <AlbumCover />
        </div>

        <div className="flex-c middle">
          <SongInfo />
        </div>

        <div className="flex-c right">
          <PlayButton />
          <PlayListControl />
        </div>
      </div>
      <ProgressBar
        percent={progress}
        className={classNames('mini-process-bar')}
        style={{
          '--fill-color': 'var(--music-kit-slider-track, #c71721)',
          '--track-width': '3px',
        }}
      />
      <SafeArea position="bottom" />
    </div>
  );
}
