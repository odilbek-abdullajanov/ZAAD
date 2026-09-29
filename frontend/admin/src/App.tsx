import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from '@/lib/auth'
import { ProtectedRoute } from '@/components/ProtectedRoute'
import { Layout } from '@/components/Layout'
import { LoginPage } from '@/pages/Login'
import { DashboardPage } from '@/pages/Dashboard'
import { OrdersPage } from '@/pages/Orders'
import { MenuPage } from '@/pages/Menu'
import { TablesAndRoomsPage } from '@/pages/TablesAndRooms'
import { ReservationsPage } from '@/pages/Reservations'
import { ReviewsPage } from '@/pages/Reviews'
import { AnalyticsPage } from '@/pages/Analytics'
import { ThemePage } from '@/pages/Theme'
import { KitchenPage } from '@/pages/Kitchen'
import { WaiterTerminal } from '@/pages/WaiterTerminal'
import { PosTerminal } from '@/pages/PosTerminal'
import { PromosPage } from '@/pages/Promos'
import { SettingsPage } from '@/pages/Settings'
import { InventoryPage } from '@/pages/Inventory'

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <Layout />
              </ProtectedRoute>
            }
          >
            <Route index element={<DashboardPage />} />
            <Route path="orders" element={<OrdersPage />} />
            <Route path="pos" element={<PosTerminal />} />
            <Route path="kassa" element={<Navigate to="/pos" replace />} />
            <Route path="kitchen" element={<KitchenPage />} />
            <Route path="kds" element={<KitchenPage />} />
            <Route path="waiter" element={<WaiterTerminal />} />
            <Route path="menu" element={<MenuPage />} />
            <Route path="inventory" element={<InventoryPage />} />
            <Route path="ombor" element={<Navigate to="/inventory" replace />} />
            <Route path="sklad" element={<Navigate to="/inventory" replace />} />
            <Route path="tables" element={<TablesAndRoomsPage />} />
            <Route path="rooms" element={<Navigate to="/tables" replace />} />
            <Route path="reservations" element={<ReservationsPage />} />
            <Route path="gallery" element={<Navigate to="/settings" replace />} />
            <Route path="reviews" element={<ReviewsPage />} />
            <Route path="analytics" element={<AnalyticsPage />} />
            <Route path="promos" element={<PromosPage />} />
            <Route path="theme" element={<ThemePage />} />
            <Route path="settings" element={<SettingsPage />} />
          </Route>

          {/* Standalone Fullscreen Kitchen (KDS), Waiter & POS Screens */}
          <Route
            path="/standalone/pos"
            element={
              <ProtectedRoute>
                <div className="min-h-screen bg-slate-100 dark:bg-zinc-950 text-slate-900 dark:text-white p-2 sm:p-4 transition-colors">
                  <PosTerminal />
                </div>
              </ProtectedRoute>
            }
          />
          <Route
            path="/standalone/kassa"
            element={<Navigate to="/standalone/pos" replace />}
          />
          <Route
            path="/standalone/kitchen"
            element={
              <ProtectedRoute>
                <div className="min-h-screen bg-slate-100 dark:bg-zinc-950 text-slate-900 dark:text-white p-4 sm:p-6 transition-colors">
                  <KitchenPage />
                </div>
              </ProtectedRoute>
            }
          />
          <Route
            path="/standalone/waiter"
            element={
              <ProtectedRoute>
                <div className="min-h-screen bg-slate-100 dark:bg-zinc-950 text-slate-900 dark:text-white p-3 sm:p-4 transition-colors">
                  <WaiterTerminal />
                </div>
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}
