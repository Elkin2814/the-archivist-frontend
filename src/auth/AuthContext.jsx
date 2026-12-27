import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { api } from '../api/client.js'
import { ACCOUNTS_ENABLED } from '../config/features.js'

/**
 * Sesión de la cuenta. El token vive en una cookie httpOnly que pone el backend: aquí solo se guarda el perfil que
 * devuelve /auth/session. `premium` dice si la cuenta tiene un plan activo sin anuncios.
 */
const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [account, setAccount] = useState(null)
  const [ready, setReady] = useState(!ACCOUNTS_ENABLED)

  const refresh = useCallback(async () => {
    try {
      const next = await api.session()
      setAccount(next?.id ? next : null)
    } catch {
      // 401 (sin sesión) o backend caído: se navega como invitado.
      setAccount(null)
    } finally {
      setReady(true)
    }
  }, [])

  // Primera carga: la respuesta llega en un callback (no hay setState síncrono dentro del efecto).
  useEffect(() => {
    if (!ACCOUNTS_ENABLED) return undefined // sin cuentas no hay sesión que consultar
    let alive = true
    api.session()
      .then((next) => alive && setAccount(next?.id ? next : null))
      // Un 401 que llega tarde no debe borrar una sesión que se inició mientras tanto (p. ej. al verificar el correo).
      .catch(() => alive && setAccount((prev) => prev ?? null))
      .finally(() => alive && setReady(true))
    return () => {
      alive = false
    }
  }, [])

  const login = useCallback(async (email, password) => {
    const next = await api.login({ email, password })
    setAccount(next)
    return next
  }, [])

  const register = useCallback(async (body) => {
    const next = await api.register(body)
    setAccount(next)
    return next
  }, [])

  const logout = useCallback(async () => {
    try {
      await api.logout()
    } finally {
      setAccount(null)
    }
  }, [])

  const value = useMemo(
    () => ({
      account,
      ready,
      premium: Boolean(account?.premium?.active),
      setAccount,
      refresh,
      login,
      register,
      logout,
    }),
    [account, ready, refresh, login, register, logout],
  )
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth debe usarse dentro de <AuthProvider>')
  return ctx
}
