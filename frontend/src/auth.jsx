import { createContext, useContext, useEffect, useState } from 'react'
import { api, tokenStore } from './api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const onUnauthorized = () => setUser(null)
    window.addEventListener('workflow-unauthorized', onUnauthorized)
    if (!tokenStore.get()) {
      setReady(true)
      return () => window.removeEventListener('workflow-unauthorized', onUnauthorized)
    }
    api('/api/auth/me')
      .then(setUser)
      .catch(() => tokenStore.clear())
      .finally(() => setReady(true))
    return () => window.removeEventListener('workflow-unauthorized', onUnauthorized)
  }, [])

  async function login(email, password) {
    const result = await api('/api/auth/login', { method: 'POST', body: { email, password } })
    tokenStore.set(result.token)
    setUser(result.user)
  }

  async function register(fullName, email, password) {
    const result = await api('/api/auth/register', { method: 'POST', body: { fullName, email, password } })
    tokenStore.set(result.token)
    setUser(result.user)
  }

  function logout() {
    tokenStore.clear()
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, ready, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
