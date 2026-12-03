import { useEffect } from 'react'
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
} from 'react-router-dom'
import { Shell } from './components/Shell'
import { ThemeSync } from './components/ThemeSync'
import { Toaster } from './components/Toaster'
import { Dashboard } from './pages/Dashboard'
import { HistoryPage } from './pages/History'
import { LogPage } from './pages/Log'
import { SettingsPage } from './pages/Settings'

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

export default function App() {
  return (
    <BrowserRouter>
      <ThemeSync />
      <ScrollToTop />
      <Shell>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/log" element={<LogPage />} />
          <Route path="/history" element={<HistoryPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Shell>
      <Toaster />
    </BrowserRouter>
  )
}
