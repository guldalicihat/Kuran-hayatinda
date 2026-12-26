import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { useInstallPrompt } from '../lib/installPrompt'

function locationOrigin() { return window.location.origin }

export default function InstallBanner() {
  const { canInstall, installed, isIOS, isAndroid, promptInstall } = useInstallPrompt()
  const location = useLocation()
  const [expanded, setExpanded] = useState(() => new URLSearchParams(location.search).has('ekle'))
  const [message, setMessage] = useState('')
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    if (expanded && dialog.current && !dialog.current.open) dialog.current.showModal()
  }, [expanded, installed])
  if (installed) return null

  const install = async () => {
    setExpanded(true)
    if (!canInstall) return
    const outcome = await promptInstall()
    if (outcome === 'accepted') setMessage('Tarayıcının ekleme işlemini tamamlamasını bekle. Uygulama simgesi ana ekranına gelebilir.')
    else if (outcome === 'dismissed') setMessage('Ekleme iptal edildi. İstediğin zaman aşağıdaki adımlarla yeniden deneyebilirsin.')
    else setMessage('Tarayıcı ekleme penceresini açamadı. Aşağıdaki adımları kullanabilirsin.')
  }

  return (
    <section data-testid="install-banner" className="kh-card mx-3 mt-3 mb-2 p-3" aria-label="Ana ekrana ekle">
      <div className="flex items-center gap-3">
        <img src={import.meta.env.BASE_URL+'icon-192.png'} alt="" width="44" height="44" className="rounded-[13px] shrink-0" />
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-[15px] leading-tight">Telefonuna uygulama gibi ekle</p>
          <p className="muted text-[12px] mt-1 leading-tight">Ücretsiz · App Store / Google Play gerekmez</p>
        </div>
        <button data-testid="install-open" onClick={install} aria-expanded={expanded} aria-haspopup="dialog" aria-controls="install-guide" className="bg-accent text-white text-[13px] font-semibold px-3 py-2.5 rounded-xl tap shrink-0">
          Ana ekrana ekle
        </button>
      </div>
      {expanded && (
        <dialog ref={dialog} id="install-guide" aria-labelledby="install-title" onCancel={() => setExpanded(false)} onClose={() => setExpanded(false)} className="kh-card fixed m-auto p-5 w-[calc(100%-28px)] max-w-[440px] max-h-[85dvh] overflow-y-auto text-[var(--text)] backdrop:bg-black/55">
          <div className="flex justify-between items-center gap-2 mb-2">
            <h2 id="install-title" className="font-semibold text-[18px]">Telefonuna uygulama gibi ekle</h2>
            <button aria-label="Ekleme kılavuzunu kapat" className="muted text-[20px] px-2 tap" onClick={() => setExpanded(false)}>×</button>
          </div>
          {message && <p role="status" className="muted text-sm mb-2">{message}</p>}
          {isIOS ? (
            <ol className="list-decimal ml-5 space-y-2 text-[14px] leading-snug">
              <li><b>Safari’de aç.</b> ChatGPT içindeysen sağ alttaki pusula simgesine dokun veya bağlantıyı Safari’ye yapıştır.</li>
              <li><b>Paylaş</b> simgesine (kare ve yukarı ok) dokun. Gerekirse önce Safari’nin sayfa menüsünü aç.</li>
              <li><b>Ana Ekrana Ekle</b> seçeneğini bul. “Web Uygulaması Olarak Aç” seçeneği görünürse açık bırak.</li>
              <li><b>Ekle</b>ye dokun. Kur’an Hayatımda simgesini ana ekranında kullanabilirsin.</li>
            </ol>
          ) : isAndroid ? (
            <ol className="list-decimal ml-5 space-y-2 text-[14px] leading-snug">
              <li>Sayfayı <b>Chrome</b> ile aç.</li>
              <li>Sağ üstteki <b>⋮</b> menüsüne dokun.</li>
              <li><b>Ana ekrana ekle</b> veya <b>Uygulamayı yükle</b> seçeneğini seç ve onayla.</li>
            </ol>
          ) : (
            <div className="text-[14px] leading-snug space-y-2">
              <p><b>iPhone:</b> Safari → Paylaş → Ana Ekrana Ekle → Ekle.</p>
              <p><b>Android:</b> Chrome → ⋮ → Ana ekrana ekle veya Uygulamayı yükle.</p>
              <p><b>Bilgisayar:</b> Chrome/Edge’de adres çubuğundaki yükleme simgesi veya tarayıcı menüsündeki uygulama yükleme seçeneği.</p>
            </div>
          )}
          <div className="mt-3 rounded-lg p-3" style={{background:"var(--accent-soft)"}}><p className="text-[13px] font-semibold">Safari’de açılacak adres</p><input aria-label="Site adresi" className="w-full text-[14px] bg-transparent mt-1" readOnly value={new URL(import.meta.env.BASE_URL, locationOrigin()).href} onFocus={e => e.currentTarget.select()} /><button type="button" className="accent text-sm font-semibold mt-1" onClick={async () => {try {await navigator.clipboard.writeText(new URL(import.meta.env.BASE_URL, locationOrigin()).href);setMessage("Bağlantı kopyalandı. Safari’nin adres çubuğuna yapıştırabilirsin.")} catch {setMessage("Yukarıdaki adrese basılı tutup kopyalayabilirsin.")}}}>Bağlantıyı kopyala</button></div>
          <p className="muted text-[12px] mt-3">Mağaza indirmesi yok. Sayfa, tarayıcının izin verdiği ölçüde uygulama gibi açılır. Ekleme işlemini cihazında sen onaylarsın.</p>
          <button onClick={() => setExpanded(false)} className="bg-accent text-white rounded-xl px-4 py-3 w-full font-semibold mt-3">Anladım</button>
        </dialog>
      )}
    </section>
  )
}
