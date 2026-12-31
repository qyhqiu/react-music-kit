import { useEffect, useLayoutEffect, useRef } from 'react';

import { getController } from '../../../store/controller/core';

const useIsomorphicLayoutEffect =
  typeof window !== 'undefined' ? useLayoutEffect : useEffect;

export function useControllerRegister<T extends object>(
  audioId: string,
  methods: T,
  register: (id: string, c: T) => void,
  unregister: (id: string, c: T) => void,
) {
  // 初始值保证 layout effect 之前 proxy 读取也安全
  const methodsRef = useRef(methods);

  // 不再在 render body 写 ref，避免并发渲染/StrictMode 下产生可观察副作用
  // 用 layout effect 保证在浏览器绘制前、任何事件/effect 读取 proxy 前已更新为最新闭包
  useIsomorphicLayoutEffect(() => {
    methodsRef.current = methods;
  });

  // 注册放在 layout effect：layout 阶段先于所有 passive effect 执行，
  // 业务在挂载后的 useEffect 里调用 usePlayerActions(audioId) 的
  // 否则同层 effect 按组件树顺序执行，业务组件可能先于播放器拿到兜底 no-op
  //（SSR 下自动退化为 useEffect，服务端本就无控制器可注册）
  useIsomorphicLayoutEffect(() => {
    if (process.env.NODE_ENV !== 'production') {
      const existing = getController(audioId);
      if (existing) {
        console.warn(
          `[useAudioPlayer] audioId "${audioId}" 已存在注册的控制器，本次挂载将覆盖它。` +
            '同一 audioId 只应挂载一个播放器实例，请为不同实例使用不同的 audioId。',
        );
      }
    }

    const proxy = new Proxy({} as T, {
      get: (_, prop: string | symbol) => {
        return methodsRef.current[prop as keyof T];
      },
    });

    register(audioId, proxy);

    // 清理时带上本次注册的 proxy，供 unregister 做引用校验
    return () => unregister(audioId, proxy);
  }, [audioId, register, unregister]);
}
