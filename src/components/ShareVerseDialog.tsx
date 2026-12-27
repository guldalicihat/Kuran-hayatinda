import { useEffect, useRef, useState } from 'react'
import { CARD_FORMATS, createVerseCards, verseShareText, type CardFormat, type VerseCard, type VerseShareData } from '../lib/shareCard'

const formats: { id: CardFormat; label: string; description: string }[] = [
  { id:'story', label:'Durum / Hikâye', description:'9:16 · 1080 × 1920' },
  { id:'square', label:'Kare gönderi', description:'1:1 · 1080 × 1080' },
  { id:'wide', label:'Yatay', description:'1600 × 900' },
]
type Preview = VerseCard & { preview: string }
export default function ShareVerseDialog({ data, ready, onClose }: { data: VerseShareData; ready: boolean; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [format,setFormat]=useState<CardFormat>('story')
  const [cards,setCards]=useState<Preview[]>([])
  const [page,setPage]=useState(0)
  const [busy,setBusy]=useState(true)
  const [status,setStatus]=useState('')
  const [error,setError]=useState('')
  const [manual,setManual]=useState(false)
  const manualRef=useRef<HTMLTextAreaElement>(null)
  const text=verseShareText(data), fullText=text+'\n\n'+data.url
  useEffect(()=>{const d=dialog.current;if(d&&!d.open)d.showModal();return()=>{if(d?.open)d.close()}},[])
  useEffect(()=>{
    let cancelled=false
    const urls:string[]=[]
    setPage(0);setCards([]);setError('');setStatus('');setBusy(true)
    if(!ready)return()=>{cancelled=true}
    createVerseCards(data,format).then(result=>{
      if(cancelled)return
      const previews=result.map(card=>{const preview=URL.createObjectURL(card.blob);urls.push(preview);return{...card,preview}})
      setCards(previews);setBusy(false)
    }).catch(()=>{if(!cancelled){setError('Görsel bu cihazda hazırlanamadı. Metin ve bağlantıyı yine paylaşabilirsiniz.');setBusy(false)}})
    return()=>{cancelled=true;urls.forEach(URL.revokeObjectURL)}
  },[format,ready,data.arabic,data.transliteration,data.meal,data.status,data.surah,data.ayahNumber,data.surahNumber,data.url])
  const card=cards[page]
  const asFile=(c:Preview)=>new File([c.blob],c.filename,{type:'image/png'})
  function download() {
    if(!card)return
    const a=document.createElement('a');a.href=card.preview;a.download=card.filename;a.rel='noopener';document.body.append(a);a.click();a.remove()
    setStatus('Görsel indiriliyor. Telefonunuzda WhatsApp Durum bölümünden seçebilirsiniz.')
  }
  async function shareFiles(all=false) {
    if(!card)return
    setStatus('')
    try{
      if(typeof navigator.share!=='function'||typeof navigator.canShare!=='function')throw new Error('unsupported')
      const files=(all?cards:[card]).map(asFile)
      const shareData={files,title:data.surah+' '+data.ayahNumber+' — Kur’an Hayatımda',text:data.url}
      if(navigator.canShare(shareData))await navigator.share(shareData)
      else if(navigator.canShare({files}))await navigator.share({files})
      else throw new Error('unsupported')
    }catch(e){
      if(e instanceof DOMException&&e.name==='AbortError')return
      setStatus('Bu tarayıcı görselin doğrudan paylaşımını desteklemiyor. Görseli indirip WhatsApp Durum’da seçin. Bağlantıyı ayrıca paylaşabilirsiniz.')
    }
  }
  async function copyText() {
    setStatus('')
    try{await navigator.clipboard.writeText(fullText);setStatus('Metin ve ayet bağlantısı kopyalandı.')}
    catch{setManual(true);setStatus('Otomatik kopyalama mümkün değil. Aşağıdaki metni seçip kopyalayın.');setTimeout(()=>{manualRef.current?.focus();manualRef.current?.select()},60)}
  }
  async function shareText() {
    if(!ready)return
    setStatus('')
    if(typeof navigator.share==='function'){
      try{await navigator.share({title:data.surah+' '+data.ayahNumber+' — Kur’an Hayatımda',text,url:data.url});return}
      catch(e){if(e instanceof DOMException&&e.name==='AbortError')return}
    }
    await copyText()
  }
  function close(){onClose()}
  const spec=CARD_FORMATS[format]
  return (
    <dialog ref={dialog} className="kh-share-dialog" aria-labelledby="share-heading" onCancel={e=>{e.preventDefault();close()}} onClick={e=>{if(e.target===dialog.current)close()}}>
      <div className="kh-share-head"><div><p className="kh-share-kicker">AYETİ PAYLAŞ</p><h2 id="share-heading">{data.surah} {data.ayahNumber}</h2></div><button type="button" className="kh-share-close tap" onClick={close} aria-label="Paylaşımı kapat">×</button></div>
      <div className="kh-share-layout">
        <div className="kh-share-preview-area">
          <div className="kh-share-preview" style={{aspectRatio:spec.width+'/'+spec.height}}>
            {card?<img src={card.preview} alt={data.surah+' '+data.ayahNumber+' ayet kartı, sayfa '+(page+1)+' / '+cards.length} data-testid="verse-card-preview" />: <p role="status">{busy?(ready?'Görsel hazırlanıyor…':'Ayetin meali yükleniyor…'):error}</p>}
          </div>
          {cards.length>1&&<div className="kh-share-pager"><button className="kh-share-secondary tap" disabled={page===0} onClick={()=>setPage(p=>p-1)} aria-label="Önceki görsel">‹</button><span data-testid="verse-card-page">{page+1} / {cards.length} görsel</span><button className="kh-share-secondary tap" disabled={page===cards.length-1} onClick={()=>setPage(p=>p+1)} aria-label="Sonraki görsel">›</button></div>}
        </div>
        <div className="kh-share-controls">
          <p className="kh-share-subtitle">Nur yeşili ayet kartını WhatsApp Durum, hikâye veya gönderi olarak paylaş.</p>
          <div className="kh-share-formats" role="group" aria-label="Görsel biçimi">
            {formats.map(f=><button key={f.id} className={'kh-share-format tap'+(f.id===format?' selected':'')} aria-pressed={f.id===format} onClick={()=>setFormat(f.id)} data-testid={'share-format-'+f.id}><strong>{f.label}</strong><small>{f.description}</small></button>)}
          </div>
          {cards.length>1&&<p className="kh-share-note">Uzun ayet, metin kaybı olmadan {cards.length} numaralı görsele ayrıldı. Tümünü paylaşabilir ya da tek tek indirebilirsiniz.</p>}
          <button className="kh-share-primary tap" disabled={!card} onClick={()=>shareFiles(false)} data-testid="share-image">Görseli paylaş</button>
          {cards.length>1&&<button className="kh-share-secondary tap" onClick={()=>shareFiles(true)} data-testid="share-all-images">Tüm {cards.length} görseli paylaş</button>}
          <button className="kh-share-secondary tap" disabled={!card} onClick={download} data-testid="download-image">Görseli indir</button>
          <div className="kh-share-text-actions">
            <button className="kh-share-secondary tap" disabled={!ready} onClick={shareText} data-testid="share-text">Metin ve bağlantıyı paylaş</button>
            <button className="kh-share-secondary tap" disabled={!ready} onClick={copyText} data-testid="copy-text">Metni kopyala</button>
          </div>
          <p className="kh-share-note">Görsel paylaşımı desteklenmezse PNG dosyasını indirip WhatsApp Durum’a ekleyin. Ayet bağlantısı ayrıca paylaşılabilir.</p>
          {status&&<p className="kh-share-status" role="status">{status}</p>}
          {error&&<p className="kh-share-status" role="alert">{error}</p>}
          {manual&&<textarea className="kh-share-manual" ref={manualRef} readOnly value={fullText} aria-label="Kopyalanabilir ayet metni ve bağlantısı" />}
          {card&&<details className="kh-share-accessible"><summary>Bu karttaki kaynak metin</summary>{card.sections.map((s,i)=><p key={i} data-share-section={s.kind} dir={s.kind==='arabic'?'rtl':'ltr'} lang={s.kind==='arabic'?'ar':'tr'}>{s.text}</p>)}<p className="muted">{data.surah} {data.surahNumber}:{data.ayahNumber}{data.meal&&data.status==='taslak'?' · Taslak meal':''}</p></details>}
        </div>
      </div>
    </dialog>
  )
}
