import classNames from 'classnames';

import { Icon } from '../../../../shared/components/Icons';

export default function ({ className }: { className?: string }) {
  return (
    <Icon
      type="zhibo-live"
      className={classNames('music-kit-audio-live-icon live-icon', className)}
    />
  );
}
