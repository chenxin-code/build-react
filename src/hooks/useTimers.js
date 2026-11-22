import { useCallback, useEffect, useRef } from 'react'

/*
 * 组件卸载时自动清理的定时器，对应 build-vue3 的 src/hooks/useTimers.js。
 *
 * vue3 在组合式函数内部注册 onBeforeUnmount，页面只管用；
 * React 的对应物是 useEffect 的空依赖 cleanup，同样写在这个 hook 自己内部。
 */
export function useTimers() {
  const timeouts = useRef(new Set())
  const intervals = useRef(new Set())

  /** 延时执行，执行完自动从登记表里摘掉 */
  const later = useCallback((fn, ms) => {
    const id = setTimeout(() => {
      timeouts.current.delete(id)
      fn()
    }, ms)
    timeouts.current.add(id)
    return id
  }, [])

  /** 周期执行，需显式 stop；组件卸载时会自动清 */
  const every = useCallback((fn, ms) => {
    const id = setInterval(fn, ms)
    intervals.current.add(id)
    return id
  }, [])

  const stop = useCallback((id) => {
    if (intervals.current.delete(id)) {
      clearInterval(id)
    } else if (timeouts.current.delete(id)) {
      clearTimeout(id)
    }
  }, [])

  useEffect(
    () => () => {
      timeouts.current.forEach(clearTimeout)
      intervals.current.forEach(clearInterval)
      timeouts.current.clear()
      intervals.current.clear()
    },
    [],
  )

  return { later, every, stop }
}
