import { Navigate, Route, Routes } from 'react-router-dom'
import TabBar from './components/TabBar'
import SurahList from './pages/SurahList'
import SurahPage from './pages/SurahPage'
import AyahPage from './pages/AyahPage'
import CommunityPage from './pages/CommunityPage'
import AskPage from './pages/AskPage'
import FavoritesPage from './pages/FavoritesPage'
import SettingsPage from './pages/SettingsPage'
import EsmaPage from './pages/EsmaPage'
import { useSwipeBack } from './lib/swipeBack'

export default function App() {
  useSwipeBack()
  return (
    <>
      <div className="min-h-screen flex">
        <div className="flex-1 min-w-0 flex justify-center">
          <div className="kh-app-shell w-full min-w-0 max-w-[560px] md:max-w-[700px] lg:max-w-[860px] relative">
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
              <Route path="/esma" element={<EsmaPage />} />
            </Routes>
            </div>
            <TabBar />
          </div>
        </div>
      </div>
    </>
  )
}
