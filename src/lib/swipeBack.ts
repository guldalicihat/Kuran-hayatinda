import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { useHandleBack } from '../components/Header'

/** Controlled rightward edge swipe. Ignore form controls, multi-touch and predominantly vertical motion.
 * The handler uses the same cooldown and route logic as the existing header back button. */
export function useSwipeBack() {
  const loc = useLocation()
  const parts = loc.pathname.split('/').filter(Boolean)
  const direct = (loc.state as { direktGiris?: boolean } | null)?.direktGiris === true
  const canGoBack = loc.key !== 'default' && !direct
  const fallback = parts[0] === 'sure' && parts.length === 3 ? `/sure/${parts[1]}` : '/'
  const back = useHandleBack(canGoBack ? '' : fallback, !canGoBack && parts.length === 3 ? { a: Number(parts[2]) } : undefined)
  useEffect(() => {
    if (loc.pathname === '/') return
    let start: { x: number; y: number } | null = null
    const onStart = (e: TouchEvent) => {
      const t = e.touches[0], element = e.target as HTMLElement | null
      if (e.touches.length !== 1 || !t || t.clientX > 25 || element?.closest('button,input,select,textarea,[contenteditable]')) { start = null; return }
      start = { x: t.clientX, y: t.clientY }
      // Prevent iOS's competing native history gesture only on blank edge content, not on controls.
      if (!element?.closest('a') && e.cancelable) e.preventDefault()
    }
    const onMove = (e: TouchEvent) => {
      const t = e.touches[0]
      if (!start || e.touches.length !== 1 || !t) return
      const dx = t.clientX - start.x, dy = t.clientY - start.y
      if (Math.abs(dy) > 25 && Math.abs(dy) > Math.abs(dx) * 1.2) { start = null; return }
      if (dx > 15 && Math.abs(dy) < dx && e.cancelable) e.preventDefault()
    }
    const onEnd = (e: TouchEvent) => {
      const t = e.changedTouches[0]
      if (!start || !t) { start = null; return }
      const dx = t.clientX - start.x, dy = t.clientY - start.y
      start = null
      if (dx >= 75 && Math.abs(dy) < dx * 0.65) { if (e.cancelable) e.preventDefault(); back() }
    }
    const cancel = () => { start = null }
    window.addEventListener('touchstart', onStart, { passive: false })
    window.addEventListener('touchmove', onMove, { passive: false })
    window.addEventListener('touchend', onEnd, { passive: false })
    window.addEventListener('touchcancel', cancel)
    return () => {
      window.removeEventListener('touchstart', onStart)
      window.removeEventListener('touchmove', onMove)
      window.removeEventListener('touchend', onEnd)
      window.removeEventListener('touchcancel', cancel)
    }
  }, [loc.pathname, loc.key, back])
}
