import classNames from 'classnames';

import { playModeMap } from '../../../constants/playMode';
import { selectPlayMode } from '../../../selectors';
import { Icon } from '../../Icon';

import { usePlayerActions, usePlayerStore } from '../../../hooks';

export const ModeButton = ({ className }: { className?: string }) => {
  const { onSwitchPlayMode } = usePlayerActions();

  const playMode = usePlayerStore(selectPlayMode);

  const current = playModeMap[playMode];

  return (
    <Icon
      title={current.title}
      className={classNames(className)}
      type={current.key}
      onClick={onSwitchPlayMode}
    />
  );
};

ModeButton.displayName = 'AudioPlayer.ModeButton';
