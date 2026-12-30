/** 标准 10 段图形均衡器频点（Hz，ISO 1 倍频程：31Hz ~ 16kHz），预设展开 / 业务 UI 展示用 */
export const EQ_FREQUENCIES = [
  31, 62, 125, 250, 500, 1000, 2000, 4000, 8000, 16000,
] as const;

export const EQ_BAND_COUNT = EQ_FREQUENCIES.length;

/** 均衡器预设名 */
export type EqPresetName =
  'rock' | 'pop' | 'classical' | 'jazz' | 'vocal' | 'bassBoost';

/** 内置预设（标准 10 段增益表，dB，对应 EQ_FREQUENCIES） */
export const EQ_PRESETS: Record<EqPresetName, readonly number[]> = {
  rock: [5, 3, -1, -2, 0, 1, 3, 4, 4, 4],
  pop: [-1, 0, 2, 4, 3, 0, -1, -1, 0, 0],
  classical: [3, 2, 1, 0, 0, 0, -1, -1, 1, 2],
  jazz: [2, 1, 0, 1, -1, -1, 0, 1, 2, 2],
  vocal: [-2, -2, -1, 1, 3, 3, 2, 1, 0, -1],
  bassBoost: [6, 5, 3, 1, 0, 0, 0, 0, 0, 0],
};

/** 任意频段（参数式）：peaking 滤波，业务可自由搭 5/6/10 段图形均衡器 */
export interface MediaEqBand {
  /** 中心频率（Hz），如 1000 */
  frequency: number;
  /** 增益（dB），建议 ±12（自动截断） */
  gain: number;
  /** Q 值（可选，默认 1.1） */
  q?: number;
}

/**
 * 均衡器配置。
 * 三种形态按优先级取一：`bands`（任意频段）> `preset`（内置预设）> 三段快捷
 * （bassGain / midGain / trebleGain）。
 */
export interface MediaEqConfig {
  /**
   * 是否启用均衡器，默认 false。
   * 启用时在共享 Web Audio 链路插入滤波链（source → EQ → gain → destination）；
   * 未启用不建图、原生直通。
   * ⚠️ 依赖 Web Audio：跨域音频需 CORS（同淡入淡出），不满足时静默降级为直通。
   */
  enabled?: boolean;
  /** 低音快捷增益（dB，lowshelf @100Hz），默认 0；仅在三段快捷形态生效 */
  bassGain?: number;
  /** 中音快捷增益（dB，peaking @1kHz），默认 0；仅在三段快捷形态生效 */
  midGain?: number;
  /** 高音快捷增益（dB，highshelf @10kHz），默认 0；仅在三段快捷形态生效 */
  trebleGain?: number;
  /** 任意频段（参数式）：优先于 preset 与三段快捷 */
  bands?: MediaEqBand[];
  /** 预设名（内置摇滚/流行/古典/爵士/人声/重低音，见 `EQ_PRESETS`），展开为标准 10 段 peaking */
  preset?: EqPresetName;
}

/** 底层均衡器控制器（内部使用） */
export interface EqController {
  bindElement: (el: HTMLMediaElement | null) => void;
  updateConfig: (config: {
    enabled: boolean;
    bands: {
      type: 'peaking' | 'lowshelf' | 'highshelf';
      frequency: number;
      gain: number;
      q?: number;
    }[];
  }) => void;
  destroy: () => void;
  isEnabled: () => boolean;
}
