export type PreloadMode = 'none' | 'metadata' | 'auto';

/**
 * 统一 preload 解析规则：
 * - 即将自动播放（首次挂载 / 切歌续播 / autoPlay prop 为 true）时，
 *   把 "none" 提升为 "auto"，避免「禁用预加载 → canplay 不触发 → 自动播放静默失败」；
 * - 其余情况忠实返回用户传入值。
 *
 * 三处调用（Media 初始化 / usePropSync 动态同步 / switchSrc 切歌）必须共用此函数，
 * 否则规则会漂移，出现「初始化提升被 usePropSync 覆盖」之类的 bug。
 */
export function resolvePreload(
  preload: PreloadMode,
  autoPlay: boolean,
): PreloadMode {
  return autoPlay && preload === 'none' ? 'auto' : preload;
}
