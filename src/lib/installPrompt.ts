import { useSyncExternalStore } from 'react'
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}
export type InstallOutcome = 'accepted' | 'dismissed' | 'unavailable' | 'error'
function isStandalone(): boolean {
  if (typeof window === 'undefined') return false
  return window.matchMedia('(display-mode: standalone)').matches
    || (window.navigator as Navigator & { standalone?: boolean }).standalone === true
}
function isIOS(): boolean {
  if (typeof navigator === 'undefined') return false
  const ua = navigator.userAgent
  return /iphone|ipad|ipod/i.test(ua) || (ua.includes('Mac') && navigator.maxTouchPoints > 1)
}
function isAndroid(): boolean {
  return typeof navigator !== 'undefined' && /android/i.test(navigator.userAgent)
}
let deferred: BeforeInstallPromptEvent | null = null
let installedEvent = false
let snapshot = { canInstall: false, installed: isStandalone(), isIOS: isIOS(), isAndroid: isAndroid() }
const listeners = new Set<() => void>()
const refresh = () => {
  snapshot = { canInstall: !!deferred, installed: installedEvent || isStandalone(), isIOS: isIOS(), isAndroid: isAndroid() }
  listeners.forEach(fn => fn())
}
if (typeof window !== 'undefined') {
  // Capture once at module load, even while a visitor is on a different SPA route.
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferred = e as BeforeInstallPromptEvent; refresh() })
  window.addEventListener('appinstalled', () => { installedEvent = true; deferred = null; refresh() })
  window.matchMedia('(display-mode: standalone)').addEventListener?.('change', refresh)
  window.addEventListener('pageshow', refresh)
}
const subscribe = (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn) } }
const getSnapshot = () => snapshot
export function useInstallPrompt() {
  const state = useSyncExternalStore(subscribe, getSnapshot, getSnapshot)
  const promptInstall = async (): Promise<InstallOutcome> => {
    const prompt = deferred
    if (!prompt) return 'unavailable'
    // A captured event is consumable once; clear it before awaiting the dialog.
    deferred = null; refresh()
    try { await prompt.prompt(); return (await prompt.userChoice).outcome } catch { return 'error' }
  }
  return { ...state, promptInstall }
}
