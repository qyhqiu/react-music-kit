// 共享 Web Audio 图的再导出（与 fadeController 共用同一 source / gain 链路，
// 保证「同一元素只能创建一次 MediaElementSource」与「source → destination 终身保持」）
export {
  getAudioContext,
  getOrCreateSource,
  hasWebAudioGraph,
  isWebAudioAllowed,
  isWebAudioSupported,
} from '../../utils/webAudioGraph';

export function normalizeFft(v: number) {
  const allowed = [32, 64, 128, 256, 512, 1024, 2048, 4096, 8192, 16384, 32768];
  return allowed.includes(v) ? v : 256;
}
