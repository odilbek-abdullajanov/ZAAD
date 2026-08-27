import { type ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '@/lib/auth'
import { useTranslation } from 'react-i18next'

export function ProtectedRoute({ children }: { children: ReactNode }) {
  const { me, loading } = useAuth()
  const { t } = useTranslation()
  if (loading) {
    return <div className="flex h-screen items-center justify-center text-muted-foreground">{t('common.loading')}</div>
  }
  if (!me) return <Navigate to="/login" replace />
  if (me.role === 'super_admin' || !me.restaurant_id) {
    return <div className="flex h-screen items-center justify-center text-muted-foreground">Restoran admin emas</div>
  }
  return <>{children}</>
}
