import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { api, clearToken, getToken, setToken, type Me } from './api'

interface AuthCtx {
  me: Me | null
  loading: boolean
  login: (u: string, p: string) => Promise<void>
  logout: () => void
}

const Ctx = createContext<AuthCtx | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [me, setMe] = useState<Me | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const token = getToken()
    if (!token) {
      setLoading(false)
      return
    }
    api
      .get<Me>('/auth/me')
      .then((r) => {
        if (r.data.role === 'super_admin') {
          setMe(r.data)
        } else {
          clearToken()
        }
      })
      .catch(() => clearToken())
      .finally(() => setLoading(false))
  }, [])

  async function login(username: string, password: string) {
    const r = await api.post<{ access_token: string }>('/auth/login', {
      username,
      password,
    })
    setToken(r.data.access_token)
    const meR = await api.get<Me>('/auth/me')
    if (meR.data.role !== 'super_admin') {
      clearToken()
      throw new Error('Bu sahifaga faqat super admin kira oladi')
    }
    setMe(meR.data)
  }

  function logout() {
    clearToken()
    setMe(null)
    window.location.href = '/login'
  }

  return <Ctx.Provider value={{ me, loading, login, logout }}>{children}</Ctx.Provider>
}

export function useAuth() {
  const c = useContext(Ctx)
  if (!c) throw new Error('useAuth must be inside AuthProvider')
  return c
}
