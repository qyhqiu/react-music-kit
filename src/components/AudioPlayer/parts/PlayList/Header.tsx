import React, { useEffect, useState } from 'react';

import classNames from 'classnames';
import { Icon } from '../../../Icon';
import type { PlayListHeaderProps } from './types';

export const PlayListHeader: React.FC<PlayListHeaderProps> = (props) => {
  const {
    isOpen,
    total,
    hasSongs,
    closable,
    showHeader,
    header,
    closePopover,
    onClear,
  } = props;

  // ✅ 状态下放到 Header 内部
  const [showConfirm, setShowConfirm] = useState(false);

  // 弹层关闭时重置确认框
  useEffect(() => {
    if (!isOpen) setShowConfirm(false);
  }, [isOpen]);

  if (!showHeader) return null;

  const defaultHeaderNode = (
    <div className="audio-playlist-header flex_c">
      <div>
        <span className="text">播放列表</span>
        <span className="num">(共{total}首)</span>
      </div>
      <div className={classNames('flex_c', { no_list: !hasSongs })}>
        <div
          className="clear_all"
          onClick={() => hasSongs && setShowConfirm(true)}
        >
          <Icon className="delete-icon" type="delete" />
          <span className="clear_btn">清空列表</span>
          {showConfirm && (
            <div className="confirm" onClick={(e) => e.stopPropagation()}>
              <div className="confirm_tit flex_c">
                <span>清空列表</span>
                <Icon onClick={() => setShowConfirm(false)} type="close" />
              </div>
              <p className="text">确认清空当前播放列表</p>
              <p>
                <span
                  className="sure"
                  onClick={() => {
                    onClear();
                    setShowConfirm(false);
                  }}
                >
                  清空
                </span>
              </p>
            </div>
          )}
        </div>

        {/* closable 控制关闭按钮 */}
        {closable && (
          <Icon className="close" onClick={closePopover} type="close" />
        )}
      </div>
    </div>
  );

  if (!header) return defaultHeaderNode;
  if (typeof header === 'function') return <>{header(defaultHeaderNode)}</>;
  return <>{header}</>;
};
