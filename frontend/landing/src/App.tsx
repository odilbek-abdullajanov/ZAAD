import { useEffect } from 'react'
import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import LandingHome from './pages/LandingHome'
import CeoPage from './pages/CeoPage'
import RegisterPage from './pages/RegisterPage'
import CheckReceiptPage from './pages/CheckReceiptPage'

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
        {/* Receipt Verification Routes */}
        <Route path="/check/:orderId" element={<CheckReceiptPage />} />
        <Route path="/check" element={<CheckReceiptPage />} />
        <Route path="/chek/:orderId" element={<CheckReceiptPage />} />
        <Route path="/chek" element={<CheckReceiptPage />} />
        <Route path="/qrcheck/:orderId" element={<CheckReceiptPage />} />
        <Route path="/qrcheck" element={<CheckReceiptPage />} />
        {/* Fallback unknown paths to Home */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  )
}
