import { useEffect } from 'react'
import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import LandingHome from './pages/LandingHome'
import CeoPage from './pages/CeoPage'
import RegisterPage from './pages/RegisterPage'

function ScrollToTop() {
  const { pathname } = useLocation()

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  return null
}

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route path="/" element={<LandingHome />} />
        <Route path="/ceo" element={<CeoPage />} />
        <Route path="/register" element={<RegisterPage />} />
        {/* Fallback unknown paths to Home */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  )
}
