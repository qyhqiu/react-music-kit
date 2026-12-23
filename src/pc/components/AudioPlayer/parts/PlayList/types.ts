import React, { ReactNode } from 'react';
import { SongItem } from '../../../../../types';

export interface SongListItemProps {
  /** 当前歌曲数据 */
  item: SongItem;
  /** 歌曲在列表中的索引 */
  index: number;
  /** 是否为当前正在播放的歌曲 */
  isCurrent: boolean;
  /** 是否展示跳动的波形动画（通常是 isCurrent && 且真正处于播放状态时） */
  waveActive: boolean;
  /** 点击当前歌曲时的播放/暂停切换回调 */
  onTogglePlay: () => void;
  /** 点击非当前歌曲时，切换并播放该歌曲的回调 */
  switchToPlaylistSong: (item: SongItem) => void;
  /** 从播放列表移除该歌曲的回调 */
  removeFromPlaylist: (id: SongItem['id']) => void;
}

export interface PlayListProps {
  /**
   * 控制播放列表的开启/挂载状态。
   *
   * 💡 核心场景与生命周期说明：
   *
   * 1. **常驻场景（默认）**：作为侧边栏或页面内嵌列表时，无需传入，默认为 `true`。
   *    组件挂载后会自动初始化 BScroll 滚动实例，并持续监听容器尺寸。
   *
   * 2. **弹框场景（如 Popover / Drawer）**：由外层容器（如 PlayListControl）动态传入。
   *    打开时传入 `true`，触发 BScroll 实例化；关闭时传入 `false`，触发 BScroll 销毁并清理内存（`ResizeObserver` 解绑）。
   *
   * 3. **动态切换**：业务方可通过外部的受控状态切换该属性，用来控制列表的挂载与卸载。
   *
   * @default true
   */
  isOpen?: boolean;

  /**
   * 播放器实例 ID，用于多实例隔离。
   * 如果在 AudioPlayer 内部使用，会自动从 Context 获取；外部独立调用时需手动传入。
   */
  audioId?: string;

  /** 关闭弹窗/列表的回调（通常由外层 Popover 注入） */
  closePopover?: () => void;

  /** 外层容器的自定义类名 */
  className?: string;

  /**
   * 滚动容器的固定高度。
   * 内容超出此高度时会出现 BScroll 滚动条；内容不足时按实际内容高度展示。
   * @default 360
   */
  height?: number | string;
  /**
   * 根节点（audio-playlist）的行内样式
   */
  style?: React.CSSProperties;

  styles?: {
    /**
     * 根节点样式，优先级高于 style
     */
    root?: React.CSSProperties;
    /** 滚动内容区域 (audio-playlist-scroll) 的样式 */
    content?: React.CSSProperties;
  };

  /** 是否显示右上角的关闭按钮（仅针对内置的 Header，如果传入自定义 header 则不生效） @default true */
  closable?: boolean;

  /** 是否显示整个头部区域 @default true */
  showHeader?: boolean;

  /**
   * 自定义头部。支持传入 ReactNode 直接替换；
   * 或者传入函数 `(defaultHeader) => ReactNode`，在默认头部的基础上进行包装。
   */
  header?: ReactNode | ((defaultHeader: ReactNode) => ReactNode);

  /**
   * 全局替换列表项 (不推荐，除非你想完全重写整个 Item)
   * ⚠️ 使用此属性后，以下所有 `renderXxx` 细粒度插槽将失效。
   */
  renderItem?: (props: SongListItemProps) => ReactNode;

  // ================= 细粒度插槽 (优先级低于 renderItem) =================

  /** 自定义左侧状态区（序号 / 波浪动画 / 播放图标） */
  renderIndex?: (props: SongListItemProps) => ReactNode;

  /** 自定义封面区 */
  renderCover?: (props: SongListItemProps) => ReactNode;

  /** 自定义歌曲信息区（歌名、歌手，支持在里面加 VIP 标签等） */
  renderInfo?: (props: SongListItemProps) => ReactNode;

  /** 自定义右侧时长区 */
  renderDuration?: (props: SongListItemProps) => ReactNode;

  /** 自定义右侧操作按钮区（默认包含：添加、收藏、下载、删除） */
  renderActions?: (props: SongListItemProps) => ReactNode;

  /** 自定义空状态 UI。如果不传，会回退到内置的 EmptyState */
  emptyContent?: ReactNode;

  /** 点击空状态中的“去发现”文案时的回调（替代硬编码的 `<a>` 标签，适配 SPA 路由） */
  onDiscover?: () => void;
}

export interface PlayListHeaderProps {
  /** 同步自父级的 isOpen 状态（用于 Header 内部重置一些弹窗状态） */
  isOpen: boolean;
  /** 列表总数 */
  total: number;
  /** 列表中是否有歌曲 */
  hasSongs: boolean;
  /** 是否显示关闭按钮 */
  closable: boolean;
  /** 是否显示整个头部 */
  showHeader: boolean;
  /** 自定义头部透传 */
  header?: PlayListProps['header'];
  /** close Popover */
  closePopover: () => void;
  /** 清空列表 */
  onClear: () => void;
}
