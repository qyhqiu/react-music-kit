import { useEffect, useRef } from 'react';

/** 组件是否仍挂载，用于异步回调守卫，防卸载后 setState 泄漏 */
export function useMountedRef() {
  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);
  return mountedRef;
}
