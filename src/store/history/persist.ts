import type { HistoryStoreApi } from './core';
import type { HistoryPersistOptions, PlayHistoryRecord } from './types';

/**
 * 合并持久化数据与内存中已写入的记录：
 * 以存储为底，内存记录优先（按 recordId 去重），保持新 → 旧。
 * 异步 storage（IndexedDB / AsyncStorage）下 hydrate 可能晚于首次 addRecord，
 * 直接覆盖会丢内存新写入；全量替换又会在 StrictMode 重挂载时重复回填。
 */
function mergeHistoryRecords(
  stored: PlayHistoryRecord[],
  current: PlayHistoryRecord[],
): PlayHistoryRecord[] {
  if (current.length === 0) return stored;

  const seen = new Set(current.map((r) => r.recordId));
  return [...current, ...stored.filter((r) => !seen.has(r.recordId))].sort(
    (a, b) => b.playedAt - a.playedAt,
  );
}

/**
 * 挂载持久化：hydrate + debounce 写回。
 * 返回 cleanup，卸载 / 登出 / 切换账号时调用：
 * - 取消订阅；
 * - flush debounce 窗口内尚未落盘的最后一次变更（不丢数据）。
 *
 * ⚠️ storage / storageKey 必传：kit 不内置任何平台存储，
 *   Web 传 localStorage / IndexedDB 适配，小程序传 wx，RN 传 AsyncStorage。
 *   storageKey 由业务按账号拼：`app:history:${userId}`。
 * ⚠️ 序列化由业务适配器负责：kit 直接读写 PlayHistoryRecord[]，
 *   字符串型存储（localStorage / AsyncStorage）的 JSON 处理在适配器内完成。
 */
export function attachHistoryPersistence(
  store: HistoryStoreApi,
  { storageKey, storage, debounceMs = 500 }: HistoryPersistOptions,
) {
  let timer: ReturnType<typeof setTimeout> | null = null;
  let hydrated = false;
  let disposed = false;

  // 写入失败（存储不可用 / 配额满）静默忽略：历史持久化不应阻塞播放主流程
  const write = () => {
    let result: void | Promise<void>;
    try {
      result = storage.setItem(storageKey, store.getState().records);
    } catch {
      return;
    }
    void Promise.resolve(result).catch(() => undefined);
  };

  // hydrate：先包一层 then，同步抛错（localStorage 被禁 / 隐私模式）也走 catch
  Promise.resolve()
    .then(() => storage.getItem(storageKey))
    .then((raw: unknown) => {
      if (disposed || !raw || !Array.isArray(raw)) return;
      store.setState({
        records: mergeHistoryRecords(
          raw as PlayHistoryRecord[],
          store.getState().records,
        ),
      });
    })
    .catch(() => {
      // 读取失败视为无历史，写回仍然可用
    })
    .then(() => {
      hydrated = true;
    });

  const unsub = store.subscribe((state, prev) => {
    if (disposed || !hydrated || state.records === prev.records) return;

    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      timer = null;
      write();
    }, debounceMs);
  });

  return () => {
    disposed = true;
    unsub();
    if (timer) {
      // flush：卸载 / 切账号前把窗口内最后一次变更落盘
      clearTimeout(timer);
      timer = null;
      write();
    }
  };
}
