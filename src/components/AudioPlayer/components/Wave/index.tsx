import React from 'react';
import './style.less';

interface WaveProps {
  active: boolean;
  size?: 'large' | 'middle' | 'small';
  color?: string;
}

type WaveSize = NonNullable<WaveProps['size']>;

const SIDE1_CLASS: Record<WaveSize, string> = {
  small: 'side1',
  middle: 'side1_middle',
  large: 'side1_large',
};

const SIDE2_CLASS: Record<WaveSize, string> = {
  small: 'side2',
  middle: 'side2_middle',
  large: 'side2_large',
};

const SIDE3_CLASS: Record<WaveSize, string> = {
  small: 'side3',
  middle: 'side3_middle',
  large: 'side3_large',
};

export default function Wave(props: WaveProps) {
  const { active, size = 'small', color = '#e61723' } = props;

  const barStyle: React.CSSProperties = { backgroundColor: color };
  const stateClass = active ? 'plaing_now' : 'pause';

  return (
    <span className="playing_wave">
      <span style={barStyle} className={`${SIDE1_CLASS[size]} ${stateClass}`} />
      <span style={barStyle} className={`${SIDE2_CLASS[size]} ${stateClass}`} />
      <span style={barStyle} className={`${SIDE3_CLASS[size]} ${stateClass}`} />
    </span>
  );
}
