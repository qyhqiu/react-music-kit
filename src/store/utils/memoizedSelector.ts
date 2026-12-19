/**
 * 派生 selector 缓存包装：
 * 物理态高频写回（buffered / buffering…）会让所有订阅者的 selector 反复执行，
 * 派生计算（如全列表 find）以输入引用为键缓存——输入引用不变时直接返回缓存结果，
 * 避免每次 store 变化都做 O(n) 重算。
 *
 * 安全性：缓存键是输入值的引用相等，跨 store 实例共享同一模块缓存也正确
 * （输入引用相同 ⇒ 计算结果必然相同）。
 */
export function memoizedSelector<S, T extends unknown[], R>(
  pick: (state: S) => T,
  compute: (...inputs: T) => R,
): (state: S) => R {
  let cachedInputs: T | null = null;
  let cachedResult: R;
  return (state: S) => {
    const inputs = pick(state);
    if (
      cachedInputs &&
      inputs.length === cachedInputs.length &&
      inputs.every((value, index) => Object.is(value, cachedInputs![index]))
    ) {
      return cachedResult;
    }
    cachedInputs = inputs;
    cachedResult = compute(...inputs);
    return cachedResult;
  };
}
