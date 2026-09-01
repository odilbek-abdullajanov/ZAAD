import { useEffect, useState } from 'react'
import { Navigate, Outlet, Route, Routes, useParams } from 'react-router-dom'
import axios from 'axios'
import MenuPage from './pages/MenuPage'
import CartPage from './pages/CartPage'
import CheckoutPage from './pages/CheckoutPage'
import OrderStatusPage from './pages/OrderStatusPage'
import ReservationPage from './pages/ReservationPage'
import MyBookingsPage from './pages/MyBookingsPage'
import NotFoundPage from './pages/NotFoundPage'
import PreviewPage from './pages/PreviewPage'
import { useRestaurantTheme } from './lib/theme'
import { initTelegramApp } from './lib/telegram'

function RestaurantLayout() {
  const { rid } = useParams<{ rid: string }>()
  useRestaurantTheme(rid)

  useEffect(() => {
    initTelegramApp()
  }, [])

  return <Outlet />
}

function RootRedirect() {
  const [targetRid, setTargetRid] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    axios
      .get<{ id: string }>('/api/customer/default-restaurant')
      .then((res) => {
        if (res.data?.id) {
          setTargetRid(res.data.id)
        } else {
          setTargetRid('demo')
        }
      })
      .catch(() => {
        setTargetRid('demo')
      })
      .finally(() => {
        setLoading(false)
      })
  }, [])

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-zinc-950 text-white p-6 space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center animate-pulse">
          <span className="text-2xl">🍽️</span>
        </div>
        <div className="text-sm font-bold text-zinc-400">Menyu yuklanmoqda...</div>
      </div>
    )
  }

  return <Navigate to={`/r/${targetRid || 'demo'}`} replace />
}

export default function App() {
  return (
    <Routes>
      {/* Root domain redirect to active restaurant */}
      <Route path="/" element={<RootRedirect />} />
      <Route path="/demo" element={<Navigate to="/r/demo" replace />} />
      <Route path="/menu" element={<Navigate to="/r/demo" replace />} />

      {/* Restaurant Dynamic Routes */}
      <Route path="/r/:rid" element={<RestaurantLayout />}>
        {/* Telegram WebApp & Direct Restaurant URL */}
        <Route index element={<MenuPage placeType="general" />} />
        <Route path="book" element={<ReservationPage />} />
        <Route path="my-bookings" element={<MyBookingsPage />} />
        <Route path="cart" element={<CartPage placeType="general" />} />
        <Route path="checkout" element={<CheckoutPage placeType="general" />} />

        {/* Table & Room Routes */}
        <Route path="preview" element={<PreviewPage />} />
        <Route path="t/:tableId" element={<MenuPage placeType="table" />} />
        <Route path="room/:roomId" element={<MenuPage placeType="room" />} />
        <Route path="t/:tableId/cart" element={<CartPage placeType="table" />} />
        <Route path="room/:roomId/cart" element={<CartPage placeType="room" />} />
        <Route
          path="t/:tableId/checkout"
          element={<CheckoutPage placeType="table" />}
        />
        <Route
          path="room/:roomId/checkout"
          element={<CheckoutPage placeType="room" />}
        />
        <Route path="orders/:orderId" element={<OrderStatusPage />} />
      </Route>
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}
