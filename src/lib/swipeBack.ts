import { useEffect, useLayoutEffect, useRef } from 'react'
import { useLocation, useNavigate, useNavigationType } from 'react-router-dom'
import { useHandleBack } from '../components/Header'
import { animateNavigation, installGesture } from './gestureController.js'
import type { GestureAction } from './gestureController.js'

/** Edge-back plus explicit verse page turns, using the same finger-following engine as Keşif.
 * Never steal input/horizontal scroll gestures or jump into browser forward history. Verse page turns are explicit. */
export function useSwipeBack() {
  const loc = useLocation(), nav = useNavigate(), type = useNavigationType()
  const parts = loc.pathname.split('/').filter(Boolean)
  const direct = (loc.state as { direktGiris?: boolean } | null)?.direktGiris === true
  const canGoBack = loc.key !== 'default' && !direct
  const isVerse = parts[0] === 'sure' && parts.length === 3
  const fallback = isVerse ? `/sure/${parts[1]}` : '/'
  const back = useHandleBack(canGoBack ? '' : fallback, !canGoBack && isVerse ? { a: Number(parts[2]) } : undefined)
  const latest = useRef({ nav, back })
  latest.current = { nav, back }
  const previousKey = useRef<string | null>(null)
  const direction = useRef<number | null>(null)
  useLayoutEffect(() => {
    if (previousKey.current !== null && previousKey.current !== loc.key) {
      animateNavigation(document.querySelector<HTMLElement>('[data-gesture-surface]'), direction.current ?? (type === 'POP' ? -1 : 1))
    }
    previousKey.current = loc.key; direction.current = null
  }, [loc.key, type])
  useEffect(() => {
    const surface = () => document.querySelector<HTMLElement>('[data-gesture-surface]')
    const verseAction = (which: 'prev' | 'next'): GestureAction | null => {
      const to = document.querySelector<HTMLElement>(`[data-gesture-${which}]`)?.dataset.gestureTo
      return to ? { kind: which, to, label: which === 'next' ? 'Sonraki ayet' : 'Önceki ayet' } : null
    }
    return installGesture({
      surface,
      choose: ({ x, width, target }) => {
        if (x <= 28) return loc.pathname === '/' ? null : { positive: { kind: 'back', label: 'Geri' } }
        if (isVerse && (width <= 900 || x >= width - 28) && (!(target instanceof Element) || target === document.body || !!target.closest('[data-gesture-surface]'))) {
          return { positive: x >= width - 28 ? null : verseAction('prev'), negative: verseAction('next') }
        }
        return null
      },
      commit: (action, sign) => {
        direction.current = sign > 0 ? -1 : 1
        if (action.kind === 'back') latest.current.back()
        else if (action.to) latest.current.nav(action.to, { replace: true, state: canGoBack ? undefined : { direktGiris: true } })
      }
    })
  }, [loc.pathname, loc.key, isVerse, canGoBack])
}
