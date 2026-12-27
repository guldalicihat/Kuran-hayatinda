import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import Header from '../components/Header'
import { esmaData } from '../lib/esma.generated'

type View = 'names' | 'prayers' | 'dhikr' | 'daily'
type Name = typeof esmaData.names[number]
type Verse = { ref: string; surah: string; arabic: string; meal: string; status: string }
const verses = esmaData.verses as Record<string, Verse>
const names = esmaData.names
const byId = new Map(names.map(n => [n.id, n]))
const TABS: {id: View; icon: string; title: string; subtitle: string}[] = [
  {id:'names',icon:'✧',title:'Esmâ keşfi',subtitle:'İsim, anlam, kaynak'},
  {id:'prayers',icon:'◇',title:'İhtiyaca göre dua',subtitle:'Hayatın her hâli'},
  {id:'dhikr',icon:'◎',title:'Zikir alanı',subtitle:'Anlamı anarak'},
  {id:'daily',icon:'☀',title:'Günün esmâsı',subtitle:'Her gün bir isim'},
]
const localDay = () => {const d=new Date();return {date:d.toLocaleDateString('tr-TR',{day:'numeric',month:'long',year:'numeric'}),index:Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000)}}
const COUNT_KEY='kh:esma-counts-v1'
const LAST_NAME_KEY='kh:esma-last-name-v1'
function readSelected(){try{const id=localStorage.getItem(LAST_NAME_KEY);if(id&&byId.has(id))return id}catch{}return 'rahman'}
function readCounts(): Record<string,number> {
  try {const raw=JSON.parse(localStorage.getItem(COUNT_KEY)||'{}');return Object.fromEntries(names.flatMap(n=>Number.isInteger(raw?.[n.id])&&raw[n.id]>=0&&raw[n.id]<=999999?[[n.id,raw[n.id]]]:[]))}
  catch{return {}}
}
const normalize=(v:string)=>v.normalize('NFD').replace(/\p{M}/gu,'').toLocaleLowerCase('tr-TR').replace(/ı/g,'i').replace(/ٱ/g,'ا').replace(/[’'\-]/g,'').replace(/\s+/g,' ').trim()
function VerseCard({refId,form,label}:{refId:string;form?:string;label?:string}){
  const v=verses[refId];if(!v)return null
  const [s,a]=refId.split(':')
  return <article className="esma-verse" data-testid="esma-verse" data-reference={refId}>
    <div className="esma-verse-head"><div><small>{label??'Kaynak ayet'}</small><strong>{v.surah} · {refId}</strong></div><Link className="esma-source-link tap" to={'/sure/'+s+'/'+a}>Ayeti aç ›</Link></div>
    {form&&<div className="esma-attestation"><span>Ayetteki ifade</span><b dir="rtl" lang="ar">{form}</b></div>}
    <p className="esma-arabic" lang="ar" dir="rtl">{v.arabic.split(' ').map((w,i)=><span key={i}>{w===form?<mark>{w}</mark>:w}{i<v.arabic.split(' ').length-1?' ':''}</span>)}</p>
    <div className="esma-meal"><small>{v.status==='incelendi'?'İncelenmiş meal':'Yapay zekâ destekli taslak meal'}</small><p>{v.meal}</p></div>
  </article>
}
function NameTitle({name}:{name:Name}) {
  return <><div className="esma-name-ar" lang="ar" dir="rtl">{name.arabic}</div><h2>{name.title}</h2><p className="esma-name-gloss">{name.gloss}</p></>
}
function Evidence({name}:{name:Name}) {return <div className="esma-source-list">{name.evidence.map(e=><VerseCard key={e.ref} refId={e.ref} form={e.form}/>)}</div>}
export default function EsmaPage(){
  const [params,setParams]=useSearchParams()
  const requested=params.get('tab')
  const view:View=TABS.some(t=>t.id===requested)?requested as View:'names'
  const [selected,setSelected]=useState(readSelected)
  const [theme,setTheme]=useState(esmaData.themes[0].id)
  const [filter,setFilter]=useState('')
  const [expanded,setExpanded]=useState(false)
  const [counts,setCounts]=useState(readCounts)
  const countsRef=useRef(counts)
  const [undo,setUndo]=useState<{id:string;count:number}|null>(null)
  const [storageOk,setStorageOk]=useState(true)
  const [day,setDay]=useState(localDay)
  const selectedName=byId.get(selected)??names[0]
  const selectedTheme=esmaData.themes.find(t=>t.id===theme)??esmaData.themes[0]
  const today=names[((day.index%names.length)+names.length)%names.length]
  const detail=useRef<HTMLElement>(null)
  const pageTop=useRef<HTMLDivElement>(null)
  const list=useMemo(()=>{const q=normalize(filter);return names.filter(n=>!q||normalize([n.title,n.arabic,n.gloss,...n.evidence.map(e=>e.form)].join(' ')).includes(q))},[filter])
  useEffect(()=>{window.scrollTo(0,0);const refresh=()=>setDay(localDay());window.addEventListener('focus',refresh);document.addEventListener('visibilitychange',refresh);const t=window.setInterval(refresh,60000);return()=>{window.removeEventListener('focus',refresh);document.removeEventListener('visibilitychange',refresh);window.clearInterval(t)}},[])
  const navigate=(v:View)=>{setParams(v==='names'?{}:{tab:v});window.requestAnimationFrame(()=>pageTop.current?.scrollIntoView({block:'start',behavior:'auto'}))}
  const selectName=(id:string)=>{setSelected(id);try{localStorage.setItem(LAST_NAME_KEY,id)}catch{}}
  const openName=(n:Name,v:View='names')=>{selectName(n.id);if(v==='names'){setExpanded(true);setFilter('');navigate(v);window.requestAnimationFrame(()=>detail.current?.scrollIntoView({block:'start',behavior:'auto'}))}else navigate(v)}
  const chooseCard=(n:Name)=>{setExpanded(true);selectName(n.id);window.requestAnimationFrame(()=>detail.current?.scrollIntoView({block:'start',behavior:'auto'}))}
  const count=counts[selected]??0
  function saveCount(id:string,n:number){const next={...countsRef.current,[id]:Math.min(999999,Math.max(0,n))};countsRef.current=next;setCounts(next);try{localStorage.setItem(COUNT_KEY,JSON.stringify(next));setStorageOk(true)}catch{setStorageOk(false)}}
  function changeCount(delta:number){setUndo(null);saveCount(selected,(countsRef.current[selected]??0)+delta)}
  function reset(){if(count===0)return;setUndo({id:selected,count});saveCount(selected,0)}
  function undoReset(){if(!undo)return;saveCount(undo.id,undo.count);setUndo(null)}
  return <div className="safe-bottom esma-page">
    <Header title="Esmâ · Dua · Zikir" back="/" backLabel="Ana sayfa"/>
    <div className="esma-content">
      <section className="esma-hero">
        <div className="esma-hero-kicker">KUR’AN’DAN · GÜZEL İSİMLER</div>
        <div className="esma-hero-ar" dir="rtl" lang="ar">ٱلْأَسْمَآءُ ٱلْحُسْنَىٰ</div>
        <h1>Allah’ın güzel isimleriyle dua edin.</h1>
        <p>İsimleri anlamları ve geçtiği ayetlerle keşfedin; okuyun, düşünün ve kendi duanızı kurun.</p>
        <details className="esma-principle"><summary>A‘râf 7:180 · Kaynak ayet</summary><VerseCard refId="7:180"/><div className="esma-source-links"><Link to="/sure/17/110">İsrâ 17:110</Link><Link to="/sure/20/8">Tâhâ 20:8</Link><Link to="/sure/13/28">Ra‘d 13:28 · Zikir</Link></div></details>
      </section>
      <div ref={pageTop} className="esma-tab-anchor" />
      <nav className="esma-nav" aria-label="Esmâ öğrenme araçları">
        {TABS.map(t=><button key={t.id} type="button" data-testid={'esma-tab-'+t.id} aria-pressed={view===t.id} className={view===t.id?'selected tap':'tap'} onClick={()=>navigate(t.id)}><span aria-hidden="true" className="esma-tab-icon">{t.icon}</span><span><strong>{t.title}</strong><small>{t.subtitle}</small></span></button>)}
      </nav>
      <p className="esma-info">Bu bölüm Kur’an’da Allah’a açıkça nispet edilen seçili isim ve nitelemelerin araştırma derlemesidir. Geleneksel 99 isim listesinin tamamı veya Kur’an’da kesin bir toplam sayı iddiası değildir. Türkçe anlamlar kısa açıklamalardır; bağlamı ayetten okuyun.</p>
      {view==='names'&&<section aria-label="Esmâ keşfi" className="esma-explore">
        <div className="esma-search-panel esma-panel"><h2>Güzel isimleri keşfet</h2><label htmlFor="esma-search">Türkçe veya Arapça ara</label><div className="esma-searchrow"><input id="esma-search" type="search" dir="auto" value={filter} onChange={e=>{setFilter(e.target.value);setExpanded(false)}} placeholder="Örn. Rahman, rızık, الرَّحْمَٰن" /><button type="button" className="esma-secondary tap" disabled={!filter} onClick={()=>{setFilter('');setExpanded(false)}}>Temizle</button></div><p className="muted esma-small" role="status">{list.length} kaynaklı kayıt</p></div>
        <section ref={detail} className={expanded?"esma-panel esma-detail expanded":"esma-panel esma-detail"} aria-label="Seçilen ismin kaynağı">
          <button type="button" className="esma-secondary esma-mobile-back tap" onClick={()=>{setExpanded(false);pageTop.current?.scrollIntoView({block:'start',behavior:'auto'})}}>‹ İsim listesine dön</button><div className="esma-name-top"><span className="esma-label">SEÇİLEN İSİM / NİTELEME</span><NameTitle name={selectedName}/><button type="button" className="esma-primary tap" data-testid="name-to-dhikr" onClick={()=>openName(selectedName,'dhikr')}>Zikir alanında an</button></div>
          <p className="esma-reflection"><strong>Düşünme önerisi</strong>{selectedName.reflection}</p><Evidence name={selectedName}/>
        </section>
        <div className="esma-panel esma-catalog"><h2>Kur’an’da geçen isim ve nitelemeler</h2>
          {list.length?<div className="esma-name-grid">{list.map(n=><button type="button" key={n.id} data-testid={'esma-name-'+n.id} aria-pressed={selected===n.id} className={selected===n.id?'selected esma-name-card tap':'esma-name-card tap'} onClick={()=>chooseCard(n)}><span lang="ar" dir="rtl" className="esma-card-ar">{n.arabic}</span><strong>{n.title}</strong><span>{n.gloss}</span><small>{n.evidence.map(e=>e.ref).join(' · ')}</small></button>)}</div>:<div className="esma-empty">Bu aramayla eşleşen isim bulunamadı. Daha kısa bir kelime deneyin.</div>}
        </div>
      </section>}
      {view==='prayers'&&<section className="esma-panel" aria-label="İhtiyaca göre dua">
        <h2>Hangi konuda dua etmek istersiniz?</h2><div className="esma-theme-grid">{esmaData.themes.map(t=><button type="button" key={t.id} data-testid={'esma-theme-'+t.id} className={theme===t.id?'selected tap':'tap'} aria-pressed={theme===t.id} onClick={()=>setTheme(t.id)}>{t.title}</button>)}</div>
        <div className="esma-theme-detail" key={theme}><h3>{selectedTheme.title}</h3><p>{selectedTheme.description}</p><p className="esma-label">ANLAMCA İLGİLİ İSİMLER</p><p className="muted esma-small">Bunlar konuya ilişkin okuma önerileridir; belirli sonuç vadeden formüller değildir.</p><div className="esma-related-names">{selectedTheme.names.map(id=>{const n=byId.get(id)!;return <button className="esma-related tap" type="button" key={id} onClick={()=>openName(n)}><b lang="ar" dir="rtl">{n.arabic}</b><strong>{n.title}</strong><small>{n.gloss}</small></button>})}</div>
        <h3>Kur’an’da dua geçen ayetler</h3><div className="esma-source-list">{selectedTheme.prayers.map(ref=><VerseCard key={ref} refId={ref} label="Dua geçen ayet"/>)}</div><h3>Konuyla bağlantılı ayetler</h3><div className="esma-source-list">{selectedTheme.related.map(ref=><VerseCard key={ref} refId={ref} label="Bağlantılı ayet"/>)}</div>
        <div className="esma-personal"><strong>Kendi sözlerinizle dua örneği</strong><p>{selectedTheme.example}</p><small>Bu Türkçe dua örneği ayet veya hadis alıntısı değildir; dilerseniz kendi sözlerinizle dua edin.</small></div></div>
      </section>}
      {view==='dhikr'&&<section className="esma-panel" aria-label="Kişisel zikir alanı">
        <h2>Zikir alanı</h2><p className="muted">Seçtiğiniz ismi anlamını düşünerek anın. Sayacı yalnızca dilerseniz kullanın; tekrar adedi dinî zorunluluk, üstünlük ölçüsü veya sonuç garantisi değildir.</p>
        <label htmlFor="dhikr-name">Anmak istediğiniz isim</label><select id="dhikr-name" value={selected} onChange={e=>{selectName(e.target.value);setUndo(null)}}>{names.map(n=><option key={n.id} value={n.id}>{n.title} · {n.gloss}</option>)}</select>
        <div className="esma-dhikr-card"><span className="esma-label">ANLAMIYLA AN</span><NameTitle name={selectedName}/><div className="esma-counter" aria-live="polite" aria-atomic="true"><span>Kişisel tekrar sayım</span><strong data-testid="dhikr-count">{count.toLocaleString('tr-TR')}</strong></div><button type="button" className="esma-increment tap" aria-label="Sayacı bir artır" data-testid="dhikr-plus" disabled={count===999999} onClick={()=>changeCount(1)}>+1 <span>Bir tekrar ekle</span></button><div className="esma-counter-actions"><button type="button" className="esma-secondary tap" aria-label="Sayacı bir azalt" disabled={!count} onClick={()=>changeCount(-1)}>−1</button><button type="button" className="esma-secondary tap" disabled={!count} onClick={reset}>Sıfırla</button>{undo?.id===selected&&<button type="button" className="esma-secondary tap" onClick={undoReset}>Geri al</button>}</div><small role="status">{storageOk?'Sayınız yalnız bu cihazda saklanır.':'Cihaz depolamasına yazılamadı; sayınız sayfa kapanınca kaybolabilir.'}</small></div><h3>İsmin geçtiği ayet</h3><Evidence name={selectedName}/><VerseCard refId="13:28" label="Allah'ı anmak hakkında"/>
      </section>}
      {view==='daily'&&<section className="esma-panel" aria-label="Günün esmâsı">
        <div className="esma-daily-head"><span className="esma-label">GÜNÜN ESMÂSI · {day.date}</span><NameTitle name={today}/><p className="esma-reflection"><strong>Bugün düşün</strong>{today.reflection}</p><div className="esma-two-actions"><button type="button" className="esma-primary tap" onClick={()=>openName(today,'dhikr')}>Bu ismi an</button><button type="button" className="esma-secondary tap" onClick={()=>openName(today)}>İsmi incele</button></div></div><Evidence name={today}/><p className="muted esma-small">Günlük seçim, düzenli öğrenmek için cihazınızın tarihine göre sırayla gösterilir; belirli bir günün ismine özel bir dinî hüküm değildir.</p>
      </section>}
    </div>
  </div>
}
