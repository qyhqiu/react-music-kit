import React from 'react';

import { Modal } from 'antd-mobile';

import classNames from 'classnames';
import { Icon } from '../../../../../shared/components/Icons';
import type { PlayListHeaderProps } from './types';

export const PlayListHeader: React.FC<PlayListHeaderProps> = (props) => {
  const { total, hasSongs, showHeader, header, onClear } = props;

  if (!showHeader) return null;

  const defaultHeaderNode = (
    <div className="music-kit-mobile-playlist-header flex-c">
      <div>
        <span className="text">播放列表</span>
        <span className="num">(共{total}首)</span>
      </div>
      <div className={classNames('flex-c', { 'no-list': !hasSongs })}>
        <div
          className="clear-all"
          onClick={() => {
            if (!hasSongs) return;

            const handler = Modal.show({
              closeOnMaskClick: true,
              bodyClassName: 'play-list-delete-confirm-modal',
              content: (
                <div>
                  <div className="confirm-tit flex-c">
                    <span>清空列表</span>
                    <Icon onClick={() => handler.close()} type="close" />
                  </div>
                  <p className="text">确认清空当前播放列表</p>

                  <div
                    className="sure"
                    onClick={() => {
                      onClear();
                      handler.close();
                    }}
                  >
                    清空
                  </div>
                </div>
              ),
            });
          }}
        >
          <Icon className="delete-icon" type="delete" />
          <span className="clear-btn">清空列表</span>
        </div>
      </div>
    </div>
  );

  if (!header) return defaultHeaderNode;
  if (typeof header === 'function') return <>{header(defaultHeaderNode)}</>;
  return <>{header}</>;
};
