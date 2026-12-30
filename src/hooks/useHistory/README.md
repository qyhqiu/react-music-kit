---
title: useHistory 播放历史
order: 2
nav:
  title: Hooks
  order: 2
group:
  title: 业务层
  order: 2
mobile: false
---

# useHistory 播放历史

## 何时使用

`useHistory` 是**播放历史 / 最近播放**业务 Hook，封装了「流水记录、去重视图、按账号隔离、持久化」的完整生命周期：

- 需要**播放历史流水**（每次达标播放一条）或**最近播放**（按歌曲去重的视图）时使用；
- **接播放器事件入库**：`useAudioPlayer` 的 `'played'` 事件（默认达标阈值 min(30s, 时长×30%)，可经 `behaviors.history` 配置）触发后调用 `addRecord` 即可；
- **账号隔离**：实例按 `namespace + storageKey`（一般 namespace 传 userId、key 按账号拼）隔离——同一账号下不同 storageKey 为相互独立的历史数据；切换账号自动清理旧实例（flush + 取消订阅）并按新 key 重新 hydrate，不串数据；登出传 `namespace: null`；
- **Kit无关持久化**：kit 不内置 localStorage 等平台存储，由业务注入 `HistoryStorage` 适配（Web localStorage / 小程序 wx / RN AsyncStorage），不传则纯内存；
- **不暴露 store**：业务统一通过本 Hook 的返回值读写，底层 store 实例 / 持久化生命周期为内部实现。

## 代码演示

### 基础用法(localStorage)（含账号切换 / 登出 / 接播放器事件 / 恢复队列）

<code src="./demo/basic.tsx"></code>

### IndexedDB 存储

`storage` 注入 IndexedDB 适配即可（容量大、hydrate / 写回异步完成），其余用法与基础用法一致：

<code src="./demo/indexeddb.tsx"></code>

## API

### 入参（`UseHistoryOptions`）

| 属性             | 类型             | 默认值                                | 说明                                                                                                                                                                       |
| ---------------- | ---------------- | ------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `namespace`      | `string \| null` | **必填**                              | 账号命名空间（一般直接传 userId）；切换后旧实例自动卸载、新实例按新 storageKey 重新 hydrate；传 `null`（未登录）返回空数据 + noop 操作                                     |
| `storage`        | `HistoryStorage` | -                                     | 平台存储适配：直接读写 `PlayHistoryRecord[]`，序列化由适配器负责（结构化平台直接存对象，字符串型平台适配器内 JSON）；不传则纯内存。⚠️ 需模块级稳定引用，勿在组件内内联创建 |
| `storageKey`     | `string`         | `music-kit:play-history:${namespace}` | 持久化 key，业务按账号拼：`app:history:${userId}`；实例按 `namespace + storageKey` 隔离，同一账号下不同 key 相互独立                                                       |
| `debounceMs`     | `number`         | `500`                                 | 写回持久化的 debounce（ms）                                                                                                                                                |
| `maxRecords`     | `number`         | `1000`                                | 流水最大条数（超出截断）                                                                                                                                                   |
| `dedupeWindowMs` | `number`         | `30000`                               | 同歌幂等窗口（ms）：窗口内同一首歌只累加 `playedMs`，不产生新流水                                                                                                          |
| `recentLimit`    | `number`         | `100`                                 | `recentList` 返回条数                                                                                                                                                      |

### 返回值（`UseHistoryReturn`）

| 字段                 | 类型                  | 说明                                                                                                                           |
| -------------------- | --------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `records`            | `PlayHistoryRecord[]` | 完整播放流水（新 → 旧）                                                                                                        |
| `recentList`         | `RecentPlayItem[]`    | 最近播放视图（按 songId 去重，含累计次数 `playCount` 与累计有效时长 `totalPlayedMs`）                                          |
| `addRecord(input)`   | `(input) => void`     | 增加一条流水：`{ song, playedAt?, playedMs?, thresholdMs?, context? }`（一般接 `'played'` 事件，`thresholdMs` 供统计口径审计） |
| `removeRecord(id)`   | `(recordId) => void`  | 按 `recordId` 删除一条流水                                                                                                     |
| `removeSong(songId)` | `(songId) => void`    | 删除某首歌的全部流水                                                                                                           |
| `clear()`            | `() => void`          | 清空历史（登出场景调用；随持久化写回空数组）                                                                                   |

### 类型定义

```ts
export interface HistoryStorage {
  // 结构化存取：直接读写 PlayHistoryRecord[]，kit 不做任何 JSON 序列化
  getItem: (
    key: string,
  ) => PlayHistoryRecord[] | null | Promise<PlayHistoryRecord[] | null>;
  setItem: (key: string, value: PlayHistoryRecord[]) => void | Promise<void>;
  removeItem: (key: string) => void | Promise<void>;
}

export interface PlayHistoryRecord {
  recordId: string; // `${songId}-${playedAt}`，同一首歌多次播放为多条
  song: SongItem; // 历史快照
  playedAt: number; // 达标播放完成时间（ms 时间戳）
  playedMs?: number; // 本次累计有效播放时长（ms）
  thresholdMs?: number; // 本次达标阈值（ms），供统计口径审计
  context?: {
    playlistId?: string; // 来源歌单
    queueSongIds?: number[]; // 当时队列的歌曲 id 序列（恢复队列用，见「说明」）
  };
}

export interface RecentPlayItem {
  song: SongItem;
  lastPlayedAt: number;
  playCount: number;
  totalPlayedMs: number; // 累计有效播放时长（ms），当前保留窗口内求和
}
```

## 平台存储适配

kit 不内置任何平台存储，`storage` 由业务按运行平台注入。`HistoryStorage` **直接读写 `PlayHistoryRecord[]`（结构化数据），序列化由业务适配器负责**：IndexedDB / 小程序 wx 等原生支持结构化数据的存储直接存对象数组（DevTools 可展开查看）；localStorage / AsyncStorage 等字符串型存储由适配器自行 JSON 序列化。三个方法均支持**同步或 `Promise` 异步返回**（hydrate 异步完成）：

```ts
// Web：localStorage（字符串型存储，JSON 序列化在适配器内完成）
const webStorage: HistoryStorage = {
  getItem: (key) => {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as PlayHistoryRecord[];
    } catch {
      return null; // 损坏数据按无历史处理
    }
  },
  setItem: (key, value) => localStorage.setItem(key, JSON.stringify(value)),
  removeItem: (key) => localStorage.removeItem(key),
};

// 小程序：wx（原生支持结构化存储，直接存对象，无需 JSON）
const wxStorage: HistoryStorage = {
  getItem: (key) => wx.getStorageSync(key) ?? null,
  setItem: (key, value) => wx.setStorageSync(key, value),
  removeItem: (key) => wx.removeStorageSync(key),
};

// RN：AsyncStorage（字符串型存储，JSON 序列化在适配器内完成）
const rnStorage: HistoryStorage = {
  async getItem(key) {
    const raw = await AsyncStorage.getItem(key);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as PlayHistoryRecord[];
    } catch {
      return null;
    }
  },
  setItem: (key, value) => AsyncStorage.setItem(key, JSON.stringify(value)),
  removeItem: (key) => AsyncStorage.removeItem(key),
};

// Web：IndexedDB（原生支持结构化数据：直接存 PlayHistoryRecord[] 对象数组，
// DevTools 可展开查看，无需 JSON；容量远大于 localStorage，适合大数据量历史；
// 也可用 idb-keyval 库替代下面的手写实现）
const DB_NAME = 'app:history-db';
const STORE_NAME = 'kv';

function openHistoryDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(STORE_NAME)) {
        req.result.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function idbRequest<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

const idbStorage: HistoryStorage = {
  async getItem(key) {
    const db = await openHistoryDb();
    try {
      const value = (await idbRequest(
        db.transaction(STORE_NAME, 'readonly').objectStore(STORE_NAME).get(key),
      )) as PlayHistoryRecord[] | undefined;
      return value ?? null;
    } finally {
      db.close();
    }
  },
  async setItem(key, value) {
    const db = await openHistoryDb();
    try {
      await idbRequest(
        db
          .transaction(STORE_NAME, 'readwrite')
          .objectStore(STORE_NAME)
          .put(value, key),
      );
    } finally {
      db.close();
    }
  },
  async removeItem(key) {
    const db = await openHistoryDb();
    try {
      await idbRequest(
        db
          .transaction(STORE_NAME, 'readwrite')
          .objectStore(STORE_NAME)
          .delete(key),
      );
    } finally {
      db.close();
    }
  },
};

// Web：IndexedDB（idb-keyval 库，免手写事务 / 连接管理，推荐直接使用：
// npm install idb-keyval；import 需置于文件顶部）
import { del, get, set } from 'idb-keyval';

const idbKeyvalStorage: HistoryStorage = {
  getItem: (key) =>
    get<PlayHistoryRecord[]>(key).then((value) => value ?? null),
  setItem: (key, value) => set(key, value), // 直接存对象数组
  removeItem: (key) => del(key),
};
```

## 说明

- **接入播放器**：在 `useAudioPlayer` 的 `onEvent` 里判断 `event.type === 'played'` 后调用 `addRecord`；达标阈值由 `useAudioPlayer` 的 `behaviors.history` 配置（`minPlayMs` / `minPlayRatio`，默认 30s / 0.3，二者取较小值），历史层不重复判定；入库时建议把 `event.thresholdMs` 与当时的队列一并记入（`queueSongIds` 取 `playList.map((s) => s.id)`）；
- **恢复队列（点击历史回放）**：`queueSongIds` 只是 id 引用，解析回 `SongItem[]` 依赖业务数据（歌曲缓存 / service），kit 不内置；恢复时配合 `usePlayerActions(audioId)` 重建队列并定位：`addSongsAndPlay(queue)` 后 `switchToPlaylistSong(record.song)`（基础用法 demo 的「恢复」按钮即完整接线示例）；
- **序列化由业务适配器负责**：kit 直接读写 `PlayHistoryRecord[]`，不做 JSON 处理；IndexedDB / wx 直接存对象数组（DevTools 可展开查看），localStorage / AsyncStorage 由适配器自行 JSON 序列化 + 损坏数据兜底；
- **`storage` / `storageKey` 需保持稳定**：适配对象放模块级定义；实例按 `namespace + storageKey` 隔离——同一标识的多个组件共享同一实例（数据互通，属预期行为），不同 storageKey 相互独立（即使同账号）。建议业务把 key 派生规则收敛到一个函数（如 `historyKey = (userId) => \`app:history:${userId}\``）统一调用；同一标识若传入不同的 storage 适配器，持久化以首个挂载者的 storage 为准，dev 环境会告警提示；
- **异步 storage 的 hydrate**：IndexedDB / AsyncStorage 的 hydrate 异步完成，完成前的新写入不会被覆盖（以存储为底合并，内存新记录优先）；刷新 / 重进页面数据经 storage 恢复，与账号 key 一一对应，不会串号；
- **统计口径**：`recentList` 的 `playCount` / `totalPlayedMs` 是**当前保留流水窗口内**（受 `maxRecords` 截断）的聚合，历史窗口 ≠ 全生命周期；需要全量统计（如年度报告、榜单）时由业务侧把流水上报后端 / 自建聚合，历史层只保证窗口内口径一致；
- **存储失败静默兜底**：storage 不可用（隐私模式 / 配额满 / 读取异常）时读写失败静默忽略，历史仅内存生效，不影响播放主流程；
- **登出流程**：`clear()` 清空（可选）+ 传 `namespace: null`（自动卸载实例并 flush 落盘）；也可直接卸载使用本 Hook 的组件。
