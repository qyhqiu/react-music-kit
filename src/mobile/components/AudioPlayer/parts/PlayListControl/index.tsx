import React, { cloneElement, isValidElement, useState } from 'react';

import { Popup } from 'antd-mobile';
import classNames from 'classnames';

import { Icon } from '../../../../../shared/components/Icons';

import { usePlayerStore } from '../../../../../hooks';
import { PlayList, type PlayListProps } from '../PlayList';

import './style.less';

interface PlayListButtonProps {
  className?: string;
  children?: React.ReactNode;
}

// 角标最大展示数，超出显示 "99+"
const MAX_BADGE_COUNT = 99;

export const PlayListControlRoot: React.FC<PlayListButtonProps> = ({
  className,
  children,
}) => {
  const [isOpen, setIsOpen] = useState(false);

  const count = usePlayerStore((s) => s.playList.length);

  const badgeText = count > MAX_BADGE_COUNT ? `${MAX_BADGE_COUNT}+` : count;

  // ✅ 核心逻辑：如果没传 children，默认渲染内置的 PlayList
  // 如果传了 children，则遍历并注入内部状态
  const contentToRender = children || <PlayList />;

  const injectedContent = React.Children.map(contentToRender, (child) => {
    if (isValidElement(child)) {
      // 将 isOpen 和 closePopover 注入到子组件 (即 PlayListControl.PlayList) 中
      return cloneElement(child as React.ReactElement<PlayListProps>, {
        isOpen,
        closePopover: () => setIsOpen(false),
      });
    }
    return child;
  });

  return (
    <>
      <span
        className={classNames('music-kit-mobile-play-list-control', className)}
        onClick={() => setIsOpen(true)}
      >
        {count > 0 && <span className="play-count">{badgeText}</span>}

        <Icon type="music-list" />
      </span>
      <Popup
        visible={isOpen}
        destroyOnClose
        closeOnMaskClick
        onClose={() => setIsOpen(false)}
        bodyStyle={{
          borderTopLeftRadius: '8px',
          borderTopRightRadius: '8px',
          minHeight: '40vh',
          background: 'var(--music-kit-bg, #fff)',
        }}
      >
        {injectedContent}
      </Popup>
    </>
  );
};

export const PlayListControl = Object.assign(PlayListControlRoot, {
  PlayList: PlayList,
});

PlayListControl.displayName = 'AudioPlayer.PlayListControl';
