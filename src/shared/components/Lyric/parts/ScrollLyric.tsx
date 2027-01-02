import classNames from 'classnames';

import '../../../../styles/variables.less';
import { formatSeconds } from '../../../../utils/format';
import { useLyricScroll } from '../../../_internal/hooks/useLyricScroll';
import { Icon } from '../../Icons';

import type { ScrollLyricProps } from '../types';
import { LineLyricLine } from './LineLyricLine';
import { WordLyricLine } from './WordLyricLine';

export function ScrollLyric({
  list,
  wordTiming,
  currentTimeMs = 0,
  className = '',
  style,
  scrollStartLine = 0,
  offsetY = true,
  offsetMs = 0,
  manualScroll = false,
  onSeek,
  bscrollOptions,
}: ScrollLyricProps) {
  const {
    scrollRef,
    lyricLineRef,
    currentLineNum,
    previewLineNum,
    previewTop,
    manualEnabled,
    showTime,
    showPlayButton,
    seekToPreview,
  } = useLyricScroll({
    lines: list,
    currentTimeMs,
    scrollStartLine,
    offsetY,
    offsetMs,
    manualScroll,
    onSeek,
    bscrollOptions,
  });

  const previewItem = previewLineNum >= 0 ? list[previewLineNum] : null;
  const barVisible = manualEnabled && !!previewItem && previewTop !== null;
  const adjustedTimeMs = currentTimeMs - offsetMs;

  return (
    <div
      className={classNames('music-kit-lyric-container', className, {
        'manual-enabled': manualEnabled,
      })}
      style={style}
    >
      <div className="music-kit-lyric-scroll" ref={scrollRef}>
        <div className="lyric-scroll-content">
          <div ref={lyricLineRef} className="lyric-list-inner">
            {list.map((item, idx) => {
              const active = idx === currentLineNum;

              return wordTiming ? (
                <WordLyricLine
                  key={`${idx}-${item.startTime}`}
                  item={item}
                  active={active}
                  currentTime={active ? adjustedTimeMs : 0}
                />
              ) : (
                <LineLyricLine
                  key={`${idx}-${item.startTime}`}
                  item={item}
                  active={active}
                />
              );
            })}
          </div>
        </div>
      </div>

      {barVisible && previewTop !== null && previewItem && (
        <div className="lyric-seek-bar" style={{ top: previewTop }}>
          {showTime && (
            <span className="lyric-seek-time">
              {formatSeconds(((previewItem.startTime ?? 0) + offsetMs) / 1000)}
            </span>
          )}

          {showPlayButton && (
            <Icon
              aria-label="播放到此行"
              type="play-circle"
              className="lyric-seek-play"
              onClick={seekToPreview}
            />
          )}
        </div>
      )}
    </div>
  );
}
