"use client"

// ============================================================
// AUTH CONTEXT - Global auth state management
// ============================================================

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react'
import { authApi } from '@/lib/api'
import type { User, AuthState } from '@/lib/types'

interface AuthContextType extends AuthState {
  login: (username: string, password: string) => Promise<void>
  logout: () => void
  refreshUser: () => Promise<void>
  hasRole: (role: string) => boolean
  hasAnyRole: (roles: string[]) => boolean
  isUserType: (type: string) => boolean
}

const AuthContext = createContext<AuthContextType | null>(null)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [token, setToken] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  // Load dari localStorage saat mount
  useEffect(() => {
    const storedToken = localStorage.getItem('casbin_token')
    const storedUser = localStorage.getItem('casbin_user')

    if (storedToken && storedUser) {
      try {
        setToken(storedToken)
        setUser(JSON.parse(storedUser))
      } catch {
        localStorage.removeItem('casbin_token')
        localStorage.removeItem('casbin_user')
      }
    }
    setIsLoading(false)
  }, [])

  const login = useCallback(async (username: string, password: string) => {
    const response = await authApi.login(username, password)
    const { token: newToken, user: newUser } = response.data.data

    localStorage.setItem('casbin_token', newToken)
    localStorage.setItem('casbin_user', JSON.stringify(newUser))

    setToken(newToken)
    setUser(newUser)
  }, [])

  const logout = useCallback(() => {
    localStorage.removeItem('casbin_token')
    localStorage.removeItem('casbin_user')
    setToken(null)
    setUser(null)
  }, [])

  const refreshUser = useCallback(async () => {
    try {
      const response = await authApi.me()
      const updatedUser = response.data.data
      localStorage.setItem('casbin_user', JSON.stringify(updatedUser))
      setUser(updatedUser)
    } catch {
      logout()
    }
  }, [logout])

  const hasRole = useCallback((role: string) => {
    if (!user) return false
    return user.allRoles?.includes(role) || user.directRoles?.includes(role) || false
  }, [user])

  const hasAnyRole = useCallback((roles: string[]) => {
    if (!user) return false
    return roles.some(role => user.allRoles?.includes(role) || user.directRoles?.includes(role))
  }, [user])

  const isUserType = useCallback((type: string) => {
    if (!user) return false
    return user.userType === type
  }, [user])

  return (
    <AuthContext.Provider value={{
      user,
      token,
      isLoading,
      isAuthenticated: !!token && !!user,
      login,
      logout,
      refreshUser,
      hasRole,
      hasAnyRole,
      isUserType,
    }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
