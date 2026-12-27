import { NavLink, useLocation } from 'react-router-dom'

const tabs = [
  { to: '/', ad: 'Sureler', icon: <path d="M4 5.5C7 4 9.5 4 12 5.5c2.5-1.5 5-1.5 8 0v13c-3-1.5-5.5-1.5-8 0-2.5-1.5-5-1.5-8 0zM12 5.5v13" /> },
  { to: '/sor', ad: 'Sor', icon: <path d="M4 5h16v11H9l-5 4z M9 9h6 M9 12h4" /> },
  { to: '/favorilerim', ad: 'Favorilerim', icon: <path d="M12 20.5s-7.5-4.6-10-9.3C.5 8 2 4.5 5.5 4c2-.3 3.7.6 5 2.2C11.8 4.6 13.5 3.7 15.5 4c3.5.5 5 4 3.5 7.2-2.5 4.7-10 9.3-10 9.3z" strokeLinejoin="round" /> },
  { to: '/topluluk', ad: 'Topluluk', icon: <><circle cx="9" cy="8" r="3.2" /><circle cx="16.5" cy="9.5" r="2.6" /><path d="M3 19c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5M14.5 14.2c2.9.2 5.5 2 5.5 4.8" /></> },
  { to: '/ayarlar', ad: 'Ayarlar', icon: <path d="M12 8.5a3.5 3.5 0 100 7 3.5 3.5 0 000-7zM19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z" /> },
]

export default function TabBar() {
  const { pathname } = useLocation()
  const reading = pathname === "/" || pathname.startsWith("/sure/")
  return (
    <nav
      aria-label="Ana menü"
      data-no-swipe
      className="fixed bottom-0 left-0 right-0 z-30 bg-bar border-t hairline kh-bottom-nav"
      // iOS Safari'nin bilinen bir hatası: sabit (fixed) konumlu elemanlar,
      // kendi birleştirme (compositing) katmanına alınmazsa hızlı kaydırma
      // sırasında eski konumlarında "takılı" görünüp içerikle birlikte
      // sahte bir şekilde ikinci kez beliriyor. transform: translateZ(0)
      // elemanı kendi katmanına alıp bunu önlüyor.
      style={{ paddingBottom: 'env(safe-area-inset-bottom)', transform: 'translateZ(0)' }}
    >
      <div className="kh-nav-grid mx-auto max-w-[560px] md:max-w-[700px] lg:max-w-[860px] grid grid-cols-6 gap-0.5 px-1.5 py-1">
        <span className="kh-web-brand" aria-hidden="true"><img src={import.meta.env.BASE_URL+'icon.svg'} width={35} height={35} alt="" /><span>Kur’an Hayatımda</span></span>
        {tabs.flatMap((t,i) => {
          const item = <NavLink key={t.to} to={t.to} end={t.to === '/'} aria-label={t.ad} aria-current={t.to === "/" && reading ? "page" : undefined} className={({ isActive }) => `kh-navitem tap ${isActive || (t.to === "/" && reading) ? 'active' : 'muted'}`}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{t.icon}</svg>
            {t.ad === 'Favorilerim' ? 'Favoriler' : t.ad}
          </NavLink>
          return i===1 ? [item,<a key="kesif" href={import.meta.env.BASE_URL+'kesif/'} className="kh-navitem muted tap" aria-label="Keşif Motoru" data-testid="nav-kesif"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4M8 10.5h5M10.5 8v5"/></svg>Keşif</a>] : [item]
        })}
      </div>
    </nav>
  )
}
