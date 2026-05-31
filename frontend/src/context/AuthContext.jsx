import { createContext, useContext, useState, useEffect } from 'react'
import api from '../api/axios'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('healthlens_user')) } catch { return null }
  })
  const [token, setToken] = useState(() => localStorage.getItem('healthlens_token') || null)

  useEffect(() => {
    if (token) api.defaults.headers.common['Authorization'] = `Bearer ${token}`
    else delete api.defaults.headers.common['Authorization']
  }, [token])

  const login = (tokenStr, userData) => {
    setToken(tokenStr)
    setUser(userData)
    localStorage.setItem('healthlens_token', tokenStr)
    localStorage.setItem('healthlens_user', JSON.stringify(userData))
    api.defaults.headers.common['Authorization'] = `Bearer ${tokenStr}`
  }

  const logout = () => {
    setToken(null)
    setUser(null)
    localStorage.removeItem('healthlens_token')
    localStorage.removeItem('healthlens_user')
    delete api.defaults.headers.common['Authorization']
  }

  return (
    <AuthContext.Provider value={{ user, token, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
