import { useLayoutEffect } from 'react'
import type { ReactNode, MouseEvent } from 'react'
import { Link, useLocation, useNavigationType } from 'react-router-dom'

type Item = { id: string; to?: string; href?: string; label: string; short: string; icon: ReactNode }
const base = import.meta.env.BASE_URL
const items: Item[] = [
  { id: 'sureler', to: '/', label: 'Sureler', short: 'Sureler', icon: <path d="M4 5.5C7 4 9.5 4 12 5.5c2.5-1.5 5-1.5 8 0v13c-3-1.5-5.5-1.5-8 0-2.5-1.5-5-1.5-8 0zM12 5.5v13" /> },
  { id: 'sor', to: '/sor', label: 'Sor', short: 'Sor', icon: <path d="M4 5h16v11H9l-5 4z M9 9h6 M9 12h4" /> },
  { id: 'kesif', href: base+'kesif/', label: 'Keşif Motoru', short: 'Keşif', icon: <><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4M8 10.5h5M10.5 8v5"/></> },
  { id: 'ogren', href: base+'kesif/#learn=connections', label: 'Öğrenme Merkezi', short: 'Öğren', icon: <><path d="m2.5 9 9.5-5 9.5 5-9.5 5-9.5-5ZM6 11v5c3 3 9 3 12 0v-5M21.5 9v6"/></> },
  { id: 'esma', to: '/esma', label: 'Esmâ, Dua ve Zikir', short: 'Esmâ', icon: <><path d="M12 2.8 14.6 9.4 21.2 12l-6.6 2.6-2.6 6.6-2.6-6.6L2.8 12l6.6-2.6L12 2.8Z"/><path d="M19 3v4M17 5h4"/></> },
  { id: 'favoriler', to: '/favorilerim', label: 'Favorilerim', short: 'Favoriler', icon: <path d="M12 20.5s-7.5-4.6-10-9.3C.5 8 2 4.5 5.5 4c2-.3 3.7.6 5 2.2C11.8 4.6 13.5 3.7 15.5 4c3.5.5 5 4 3.5 7.2-2.5 4.7-10 9.3-10 9.3z" /> },
  { id: 'ayarlar', to: '/ayarlar', label: 'Ayarlar', short: 'Ayarlar', icon: <path d="M12 8.5a3.5 3.5 0 100 7 3.5 3.5 0 000-7zM19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z" /> },
]

export default function TabBar() {
  const location = useLocation()
  const { pathname } = location
  const navigationType = useNavigationType()
  useLayoutEffect(() => {
    const state = location.state as { navTop?: boolean } | null
    let crossTop = false
    try {
      const raw = sessionStorage.getItem('kh:nav-top-reader')
      if (raw) {
        const mark = JSON.parse(raw)
        crossTop = mark.path === pathname && Date.now() - mark.at >= 0 && Date.now() - mark.at < 60000
        // The home list consumes its own mark only after its data is ready.
        if (!crossTop || pathname !== '/') sessionStorage.removeItem('kh:nav-top-reader')
      }
    } catch { /* optional cross-document marker */ }
    if (crossTop || (state?.navTop && navigationType !== 'POP')) window.scrollTo({ top: 0, behavior: 'auto' })
  }, [location.key, location.state, navigationType, pathname])
  const menuClick = (item: Item, event: MouseEvent<HTMLAnchorElement>) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    if (item.to && pathname === item.to) {
      // A re-tap scrolls the existing screen, without reinitializing its form or selected subtab.
      event.preventDefault()
      window.scrollTo({ top: 0, behavior: 'auto' })
      return
    }
    if (item.href) {
      try { sessionStorage.setItem('kh:nav-top-static', String(Date.now())) } catch { /* optional marker */ }
    }
  }
  return (
    <nav aria-label="Ana menü" data-no-swipe
      className="fixed bottom-0 left-0 right-0 z-30 bg-bar border-t hairline kh-bottom-nav"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)', transform: 'translateZ(0)' }}>
      <div className="kh-nav-grid mx-auto">
        <span className="kh-web-brand" aria-hidden="true"><img src={base+'icon.svg'} width={35} height={35} alt="" /><span>Kur’an Hayatımda</span></span>
        {items.map(item => {
          const active = !!item.to && (item.to === '/' ? pathname === '/' || pathname.startsWith('/sure/') : pathname === item.to || pathname.startsWith(item.to+'/'))
          const props = { className: 'kh-navitem tap '+(active?'active':'muted'), 'aria-label': item.label, 'aria-current': active?'page' as const:undefined, 'data-testid': 'nav-'+item.id }
          const content = <><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{item.icon}</svg><span>{item.short}</span></>
          return item.href ? <a key={item.id} href={item.href} {...props} onClick={e => menuClick(item, e)}>{content}</a> : <Link key={item.id} to={item.to!} state={{ navTop: true }} {...props} onClick={e => menuClick(item, e)}>{content}</Link>
        })}
      </div>
    </nav>
  )
}
