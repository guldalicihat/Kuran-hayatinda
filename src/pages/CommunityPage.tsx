import Header from '../components/Header'
import { BAGLANTILAR } from '../lib/baglantilar'
import { usePageMeta } from '../lib/seo'

export default function CommunityPage() {
  usePageMeta('Topluluk', "Kur’an Hayatımda topluluğuna Telegram kanalımızdan katılın.")
  return (
    <div className="safe-bottom kh-community-page">
      <Header title="Topluluk" />
      <section className="kh-community-intro px-4 pt-5 flex flex-col items-center text-center" aria-label="Kur’an Hayatımda topluluğu">
        <img src={`${import.meta.env.BASE_URL}icon.svg`} width={72} height={72} className="rounded-[22px] mb-3" alt="" />
        <h1 className="text-[24px] font-semibold tracking-tight mb-1.5">Kur’an Hayatımda topluluğu</h1>
        <p className="text-[15px] muted max-w-[360px] leading-snug mb-5">Telegram kanalımız üzerinden topluluğumuza katılabilirsiniz.</p>
        <a href={BAGLANTILAR.telegramKanal} target="_blank" rel="noopener noreferrer" data-testid="kanala-katil"
          className="flex items-center justify-center gap-2 w-full max-w-[460px] rounded-2xl py-4 text-[17px] font-semibold tap"
          style={{ background: 'var(--accent)', color: 'var(--on-accent)', boxShadow: '0 6px 18px rgba(33,104,79,.22)' }}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M22 2 11 13M22 2 15 22 11 13 2 9 22 2Z"/></svg>
          Topluluğumuza katıl
        </a>
      </section>
    </div>
  )
}
