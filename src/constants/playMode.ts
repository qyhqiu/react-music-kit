/** 播放模式配置：点击播放模式图标按顺序循环切换 */
export const PLAYMODES = [
  { key: 'single', title: '单曲循环', icon: 'single' },
  { key: 'loop', title: '循环播放', icon: 'loop' },
  { key: 'order', title: '顺序播放', icon: 'order' },
  { key: 'random', title: '随机播放', icon: 'random' },
] as const;

/** 播放模式类型，从 PLAYMODES 推导 */
export type PlayMode = (typeof PLAYMODES)[number]['key'];

/** 单个播放模式配置类型 */
export type PlayModeConfig = (typeof PLAYMODES)[number];

/** 播放模式 key 列表（保持 PLAYMODES 顺序） */
export const playModeKeys: PlayMode[] = PLAYMODES.map((mode) => mode.key);

/** 播放模式查找表：按 key O(1) 取 title / icon */
export const playModeMap: Record<PlayMode, PlayModeConfig> = Object.fromEntries(
  PLAYMODES.map((mode) => [mode.key, mode]),
) as Record<PlayMode, PlayModeConfig>;

/** 获取下一个播放模式（按 PLAYMODES 顺序循环） */
export function getNextPlayMode(mode: PlayMode): PlayMode {
  const index = playModeKeys.indexOf(mode);
  const safeIndex = index < 0 ? 0 : index;
  return playModeKeys[(safeIndex + 1) % playModeKeys.length];
}
