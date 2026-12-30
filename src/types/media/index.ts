// ⚠️ 公开出口：只导出业务可用类型。
// 内部类型（FadeController / EqController 等控制器接口）不在此导出——
// kit 内部代码经直接文件路径（如 ./media-fade）引用。
export * from './media-actions';
export * from './media-basic';
export * from './media-config';
// media-eq：常量与业务配置公开，EqController（内部控制器）不导出
export { EQ_BAND_COUNT, EQ_FREQUENCIES, EQ_PRESETS } from './media-eq';
export type { EqPresetName, MediaEqBand, MediaEqConfig } from './media-eq';
export * from './media-events';
// media-fade：曲线与业务配置公开，FadeController（内部控制器）不导出
export type { FadeCurve, MediaFadeConfig } from './media-fade';
export * from './media-player';
export * from './media-state';
