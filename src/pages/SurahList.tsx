import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigationType } from 'react-router-dom'
import { BAGLANTILAR } from '../lib/baglantilar'
import Header from '../components/Header'
import FilterInput from '../components/FilterInput'
import Segmented from '../components/Segmented'
import InstallBanner from '../components/InstallBanner'
import { loadChapters } from '../lib/data'
import type { Chapter } from '../lib/types'
import { useSettings } from '../lib/settings'
import { useLastRead } from '../lib/store'
import { throttle } from '../lib/throttle'

function norm(s: string) { return s.toLocaleLowerCase('tr').replace(/[âîû']/g, c => ({ 'â': 'a', 'î': 'i', 'û': 'u', "'": '' }[c] ?? c)) }

const SCROLL_KEY = 'kh:sure-list-scroll'
function readScrollY(): number {
  try { return Number(localStorage.getItem(SCROLL_KEY)) || 0 } catch { return 0 }
}
function writeScrollY(y: number) {
  try { localStorage.setItem(SCROLL_KEY, String(y)) } catch { /* yoksay */ }
}

export default function SurahList() {
  const location=useLocation()
  const navigationType=useNavigationType()
  const [chapters, setChapters] = useState<Chapter[]>([])
  const [q, setQ] = useState('')
  const { s, set } = useSettings()
  const { last } = useLastRead()
  const restored = useRef(false)
  useEffect(() => { loadChapters().then(setChapters) }, [])
  // navigatingAtRef: bkz. SurahPage'deki aynı desen.
  const navigatingAtRef = useRef(0)
  useEffect(() => {
    const onScroll = throttle(() => {
      if (Date.now() - navigatingAtRef.current < 400) return
      writeScrollY(window.scrollY)
    }, 150)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  const onClickCapture = () => {
    navigatingAtRef.current = Date.now()
    writeScrollY(window.scrollY)
  }
  useEffect(() => {
    if (!restored.current && chapters.length > 0) {
      restored.current = true
      let crossTop=false
      try {
        const raw=sessionStorage.getItem('kh:nav-top-reader')
        if(raw){const mark=JSON.parse(raw);crossTop=mark.path==='/' && Date.now()-mark.at>=0 && Date.now()-mark.at<60000;sessionStorage.removeItem('kh:nav-top-reader')}
      } catch { /* optional cross-document marker */ }
      const viaMenu=(location.state as {navTop?:boolean}|null)?.navTop && navigationType!=='POP'
      if(viaMenu||crossTop){writeScrollY(0);window.scrollTo(0,0)}else window.scrollTo(0,readScrollY())
    }
  }, [chapters, location.state, navigationType])
  const list = useMemo(() => {
    const f = chapters.filter(c => !q || norm(c.ad).includes(norm(q)) || norm(c.anlam).includes(norm(q)) || String(c.n) === q.trim())
    return s.sort === 'nuzul' ? [...f].sort((a, b) => a.nuzul - b.nuzul) : f
  }, [chapters, q, s.sort])
  const sections = s.sort === 'nuzul'
    ? [{ ad: 'Mekki', items: list.filter(c => c.tip === 'mekki') }, { ad: 'Medeni', items: list.filter(c => c.tip === 'medeni') }]
    : [{ ad: '', items: list }]
  const lastCh = last ? chapters.find(c => c.n === last.s) : undefined
  return (
    <div className="safe-bottom kh-home-page" onClickCapture={onClickCapture}>
      <Header title="Kur’an Hayatımda" right={<Link to="/ayarlar" className="accent text-[17px] tap px-1" aria-label="Yazı ayarları">Aa</Link>} />
      {!q && <InstallBanner />}
      {!q && <section className="kh-hero mx-3 mt-3 mb-2 p-4" aria-label="Kur’an Hayatımda giriş">
        <div className="hero-kicker">KUR’AN’I OKU · ANLA · KEŞFET</div><h2 className="text-[27px] font-bold leading-tight mt-1 mb-1">Kur’an hayatına dokunsun.</h2>
        <p className="text-[14px] leading-relaxed" style={{color:'#e0ede4'}}>114 sure, 6.236 ayet. Kök temelli meal, anlam ve yaşamla bağlantılar.</p>
        <a href={BAGLANTILAR.telegramKanal} target="_blank" rel="noopener noreferrer" className="kh-home-community tap" data-testid="home-community">
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M22 2 11 13M22 2 15 22 11 13 2 9 22 2Z"/></svg>
          <span>Topluluğumuza katıl</span><svg className="kh-community-external" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 17 17 7M7 7h10v10"/></svg>
        </a>
      </section>}
      <FilterInput value={q} onChange={setQ} placeholder="Sure adı, anlamı veya numarası" />
      <div className="flex items-center justify-between px-4 pt-2"><h2 className="font-semibold text-[18px]">Sureler</h2><span className="muted text-[13px]">{list.length} sure</span></div>
      <div className="flex justify-center mb-2">
        <Segmented value={s.sort} options={[{ v: 'mushaf', ad: 'Sure No' }, { v: 'nuzul', ad: 'İniş' }]} onChange={sort => set({ sort })} />
      </div>
      {lastCh && !q && (
        <Link to={`/sure/${last!.s}/${last!.a}`} state={{ direktGiris: true }} className="mx-4 mb-2 flex items-center justify-between rounded-xl px-4 py-3 tap" style={{ background: 'var(--accent-soft)' }}>
          <span><span className="muted text-xs block">Kaldığın yer</span><span className="font-medium">{lastCh.ad} {last!.a}</span></span>
          <span className="accent">›</span>
        </Link>
      )}
      {sections.map(sec => (
        <section key={sec.ad}>
          {sec.ad && <h2 className="sticky top-12 z-10 bg-bar px-4 py-1 text-[15px] font-medium border-y hairline">{sec.ad}</h2>}
          <ul className="kh-list">
            {sec.items.map(c => (
              <li key={c.n} className="border-b last:border-b-0 hairline">
                <Link to={`/sure/${c.n}`} className="kh-sure-row tap">
                  <span className="kh-number shrink-0 text-[17px]">
                    {s.sort === 'nuzul' ? <>{c.nuzul} <span className="muted text-[15px]">({c.n})</span></> : c.n}
                  </span>
                  <span className="flex-1 min-w-0 flex items-center">
                    <span className="flex-1 min-w-0">
                      <span className="block text-[17px] font-semibold truncate">{c.ad}</span>
                      <span className="block muted text-[14px] truncate">{c.anlam}</span>
                    </span>
                    <span className="muted text-[13px] tabular-nums whitespace-nowrap">{c.ayet} ayet</span>
                    <span className="muted ml-2">›</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
      {chapters.length === 0 && <p className="p-6 text-center muted">Yükleniyor…</p>}{chapters.length > 0 && list.length === 0 && <div className="kh-card mx-3 p-5 text-center"><p className="font-semibold">Sure bulunamadı</p><p className="muted text-sm">Sure adı veya numarasıyla tekrar deneyin.</p><button className="accent mt-3 tap" onClick={() => setQ('')}>Aramayı temizle</button></div>}
    </div>
  )
}
