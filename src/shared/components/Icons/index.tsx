import type { IconProps } from './types';

import Add from './Add';
import ArrowDown from './ArrowDown';
import ArrowLeft from './ArrowLeft';
import ArrowRight from './ArrowRight';
import ArrowUp from './ArrowUp';
import Close from './Close';
import Comment from './Comment';
import Delete from './Delete';
import Download from './Download';
import Dujia from './Dujia';
import Hq from './Hq';
import Like from './Like';
import LikeFill from './LikeFill';
import Locked from './Locked';
import Loop from './Loop';
import MusicList from './MusicList';
import Mv from './Mv';
import OrderList from './OrderList';
import PauseCircle from './PauseCircle';
import PauseOutlined from './PauseOutlined';
import PlayCircle from './PlayCircle';
import PlayOutlined from './PlayOutlined';
import Random from './Random';
import Single from './Single';
import SkipNext from './SkipNext';
import SkipPrev from './SkipPrev';
import Sq from './Sq';
import Unlocked from './Unlocked';
import Volume from './Volume';
import VolumeMute from './VolumeMute';
import Wusun from './Wusun';
import ZhiboLive from './ZhiboLive';

import Album from './Album';
import Clock from './Clock';
import Collect from './Collect';
import CollectFill from './CollectFill';
import CommentCount from './CommentCount';
import DeviceSwitch from './DeviceSwitch';
import Downloaded from './Downloaded';
import FavoriteStar from './FavoriteStar';
import FolderAdd from './FolderAdd';
import HeadphonesWave from './HeadphonesWave';
import History from './History';
import Info from './Info';
import Like2DisLike from './Like2DisLike';
import Lock2Unlocked from './Lock2Unlocked';
import Lyric from './Lyric';
import Lyric1 from './Lyric1';
import MusicWave from './MusicWave';
import New from './New';
import PauseSolid from './PauseSolid';
import Play2PauseCircle from './Play2PauseCircle';
import Play2PauseOutlined from './Play2PauseOutlined';
import Play2PauseSolid from './Play2PauseSolid';
import PlaySolid from './PlaySolid';
import Search from './Search';
import Setting from './Setting';
import Share from './Share';
import Singer from './Singer';
import Speedometer from './Speedometer';
import TvPlay from './TvPlay';
import Vip from './Vip';
import WavePlaying from './WavePlaying';

// 按需导出：业务可直接 import { PlayCircle } from 'react-music-kit/icons'
export {
  Add,
  Album,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Clock,
  Close,
  Collect,
  CollectFill,
  Comment,
  CommentCount,
  Delete,
  DeviceSwitch,
  Download,
  Downloaded,
  Dujia,
  FavoriteStar,
  FolderAdd,
  HeadphonesWave,
  History,
  Hq,
  Info,
  Like,
  Like2DisLike,
  LikeFill,
  Lock2Unlocked,
  Locked,
  Loop,
  Lyric,
  Lyric1,
  MusicList,
  MusicWave,
  Mv,
  New,
  OrderList,
  PauseCircle,
  PauseOutlined,
  PauseSolid,
  Play2PauseCircle,
  Play2PauseOutlined,
  Play2PauseSolid,
  PlayCircle,
  PlayOutlined,
  PlaySolid,
  Random,
  Search,
  Setting,
  Share,
  Singer,
  Single,
  SkipNext,
  SkipPrev,
  Speedometer,
  Sq,
  TvPlay,
  Unlocked,
  Volume,
  VolumeMute,
  WavePlaying,
  Wusun,
  ZhiboLive,
};

/**
 * 全部图标映射：key 为 `<Icon type>` 的取值，value 为对应 SVG 组件。
 * 新增图标时在对应分类中追加一条即可。
 */
export const IconMap = {
  // 播放控制
  'play-circle': PlayCircle,
  'pause-circle': PauseCircle,
  prev: SkipPrev,
  next: SkipNext,
  'pause-outlined': PauseOutlined,
  'play-outlined': PlayOutlined,
  'play-solid': PlaySolid,
  'pause-solid': PauseSolid,

  // 音量
  volume: Volume,
  'volume-mute': VolumeMute,

  // 播放模式
  single: Single,
  order: OrderList,
  random: Random,
  loop: Loop,

  // 列表 / 操作
  'music-list': MusicList,
  add: Add,
  like: Like,
  'like-fill': LikeFill,
  download: Download,
  delete: Delete,
  comment: Comment,
  close: Close,

  // 箭头
  'arrow-down': ArrowDown,
  'arrow-up': ArrowUp,
  'arrow-left': ArrowLeft,
  'arrow-right': ArrowRight,

  // 音质 / 状态角标
  'zhibo-live': ZhiboLive,
  dujia: Dujia,
  hq: Hq,
  sq: Sq,
  wusun: Wusun,
  mv: Mv,
  new: New,
  vip: Vip,

  // 锁定
  locked: Locked,
  unlocked: Unlocked,

  // 其他
  share: Share,
  history: History,
  lyric: Lyric,
  'lyric-1': Lyric1,
  search: Search,
  setting: Setting,
  album: Album,
  collect: Collect,
  'comment-count': CommentCount,
  'collect-fill': CollectFill,
  info: Info,
  'folder-add': FolderAdd,
  downloaded: Downloaded,
  'tv-play': TvPlay,
  'music-wave': MusicWave,
  'headphones-wave': HeadphonesWave,
  clock: Clock,
  'device-switch': DeviceSwitch,
  speedometer: Speedometer,
  singer: Singer,

  // 可操作
  'wave-playing': WavePlaying,
  'play-to-pause-outlined': Play2PauseOutlined,
  'play-to-pause-circle': Play2PauseCircle,
  'play-to-pause-solid': Play2PauseSolid,
  'lock-to-unlocked': Lock2Unlocked,
  'like-to-disLike': Like2DisLike,
  'favorite-star': FavoriteStar,
};

/** 图标类型：IconMap 的 key 联合类型 */
export type IconType = keyof typeof IconMap;

/** 动态图标入口 Props：type 必填，其余透传给具体图标组件 */
export interface DynamicIconProps extends IconProps {
  /**
   * 图标名称（IconMap 的 key，见 README 图标列表）。
   * 未知名称返回 null，并在开发环境输出告警。
   */
  type: string;
}

/**
 * 动态图标入口（type 来自数据 / 状态时使用）：
 *
 * ```tsx
 * <Icon type={playing ? 'pause-circle' : 'play-circle'} />
 * <Icon type={playMode} />
 * ```
 *
 * 需要静态引入时优先使用按需导出（如 `PlayCircle`），tree-shaking 更友好。
 */
export function Icon({ type, ...rest }: DynamicIconProps) {
  if (!type) return null;

  const Comp = IconMap[type as IconType];

  if (!Comp) {
    if (process.env.NODE_ENV !== 'production') {
      console.warn(`[Icon] 未知的图标类型："${type}"`);
    }
    return null;
  }

  return <Comp {...rest} />;
}

Icon.displayName = 'Icon';

export type { IconProps };

import '../../../styles/variables.less';
import './style.less';
