import { useMemo } from 'react';

import { selectPlayMode } from '../../../selectors';
import { PLAYMODES } from '../../../utils/const';
import { Icon } from '../../Icon';

import classNames from 'classnames';
import { usePlayerActions, usePlayerStore } from '../../../hooks';

export const ModeButton = ({ className }: { className?: string }) => {
  const { onSwitchPlayMode } = usePlayerActions();

  const playMode = usePlayerStore(selectPlayMode);

  const currentMode = useMemo(
    () => PLAYMODES.find((m) => m.key === playMode) || PLAYMODES[0],
    [playMode],
  );

  return (
    <Icon
      title={currentMode.title}
      className={classNames(className)}
      type={currentMode.key}
      onClick={onSwitchPlayMode}
    />
  );
};

ModeButton.displayName = 'AudioPlayer.ModeButton';
