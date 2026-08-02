import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { auth, type User } from '../api/client'

interface AuthContextValue {
  user: User | null
  loading: boolean
  login: (email: string, password: string) => Promise<void>
  register: (email: string, password: string, name: string) => Promise<void>
  logout: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const token = localStorage.getItem('sentinel_token')
    if (!token) { setLoading(false); return }
    auth.me()
      .then(setUser)
      .catch(() => localStorage.removeItem('sentinel_token'))
      .finally(() => setLoading(false))
  }, [])

  const login = async (email: string, password: string) => {
    const res = await auth.login({ email, password })
    localStorage.setItem('sentinel_token', res.token)
    setUser(res.user)
  }

  const register = async (email: string, password: string, name: string) => {
    const res = await auth.register({ email, password, name })
    localStorage.setItem('sentinel_token', res.token)
    setUser(res.user)
  }

  const logout = () => {
    localStorage.removeItem('sentinel_token')
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
