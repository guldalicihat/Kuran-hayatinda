import { Navigate, Route, Routes } from 'react-router-dom'
import TabBar from './components/TabBar'
import AdRail, { AD_BANNER_WIDTH } from './components/AdRail'
import SurahList from './pages/SurahList'
import SurahPage from './pages/SurahPage'
import AyahPage from './pages/AyahPage'
import CommunityPage from './pages/CommunityPage'
import AskPage from './pages/AskPage'
import FavoritesPage from './pages/FavoritesPage'
import SettingsPage from './pages/SettingsPage'
import { useSwipeBack } from './lib/swipeBack'

export default function App() {
  useSwipeBack()
  return (
    <>
      <AdRail />
      {/* xl'de sol ve sağ banner kadar boşluk ayrılır ki içerik onlarla
          çakışmadan, kalan alanda yeniden ortalansın (tesadüfi geniş ekran
          boşluğuna güvenmek yerine). */}
      <div className="min-h-screen flex">
        <div className="hidden xl:block shrink-0" style={{ width: AD_BANNER_WIDTH }} />
        <div className="flex-1 min-w-0 flex justify-center">
          <div className="w-full min-w-0 max-w-[560px] md:max-w-[700px] lg:max-w-[860px] relative">
            <div data-gesture-surface className="kh-route-surface">
            <Routes>
              <Route path="/" element={<SurahList />} />
              <Route path="/sure/:n" element={<SurahPage />} />
              <Route path="/sure/:n/:a" element={<AyahPage />} />
              <Route path="/ara" element={<Navigate to="/sor" replace />} />
              <Route path="/topluluk" element={<CommunityPage />} />
              <Route path="/sor" element={<AskPage />} />
              <Route path="/favorilerim" element={<FavoritesPage />} />
              <Route path="/ayarlar" element={<SettingsPage />} />
            </Routes>
            </div>
            <TabBar />
          </div>
        </div>
        <div className="hidden xl:block shrink-0" style={{ width: AD_BANNER_WIDTH }} />
      </div>
    </>
  )
}
