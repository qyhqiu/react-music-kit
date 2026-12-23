import { Toast } from 'antd-mobile';
import classNames from 'classnames';

import { playModeMap } from '../../../../constants/playMode';
import { selectPlayMode } from '../../../../selectors';
import { Icon } from '../../../../shared/components/Icons';

import { usePlayerActions, usePlayerStore } from '../../../../hooks';

export const ModeButton = ({
  className,
  showTips = false,
}: {
  className?: string;
  /** 切换模式后弹出 Toast 提示当前模式名称（默认 false） */
  showTips?: boolean;
}) => {
  const { onSwitchPlayMode } = usePlayerActions();

  const playMode = usePlayerStore(selectPlayMode);
  const current = playModeMap[playMode];

  const handleSwitch = () => {
    const next = onSwitchPlayMode();
    if (showTips) {
      Toast.show({ content: `已切换为「${playModeMap[next].title}」` });
    }
  };

  return (
    <Icon
      className={classNames(className)}
      type={current.icon}
      onClick={handleSwitch}
    />
  );
};

ModeButton.displayName = 'AudioPlayer.ModeButton';
