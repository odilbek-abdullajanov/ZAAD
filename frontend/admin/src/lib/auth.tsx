import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { api, type AdminMe, clearToken, getToken, setToken } from './api'

interface AuthContextValue {
  me: AdminMe | null
  loading: boolean
  login: (username: string, password: string) => Promise<void>
  logout: () => void
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [me, setMe] = useState<AdminMe | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const token = getToken()
    if (!token) {
      setLoading(false)
      return
    }
    api
      .get<AdminMe>('/auth/me')
      .then((r) => setMe(r.data))
      .catch(() => clearToken())
      .finally(() => setLoading(false))
  }, [])

  async function login(username: string, password: string) {
    const tokenResp = await api.post<{ access_token: string }>('/auth/login', {
      username,
      password,
    })
    setToken(tokenResp.data.access_token)
    const meResp = await api.get<AdminMe>('/auth/me')
    setMe(meResp.data)
  }

  function logout() {
    clearToken()
    setMe(null)
    window.location.href = '/login'
  }

  return (
    <AuthContext.Provider value={{ me, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be inside AuthProvider')
  return ctx
}
