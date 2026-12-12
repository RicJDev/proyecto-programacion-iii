import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { login as loginRequest } from '../lib/api'
import type { AuthSession, LoginCredentials } from '../types/auth'
import { PERMISSIONS, type Permission } from '../types/permissions'

interface AuthContextValue {
  user: AuthSession['user'] | null
  isAuthenticated: boolean
  login: (credentials: LoginCredentials) => Promise<void>
  logout: () => void
  hasPermission: (permission: Permission) => boolean
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

const STORAGE_KEY = 'sinacimn.session.v1'

const AUTH_BYPASS = import.meta.env.VITE_AUTH_BYPASS === 'true'

const BYPASS_SESSION: AuthSession = {
  token: 'dev-bypass',
  user: {
    id: 0,
    name: 'Desarrollador',
    email: 'dev@local',
    role: 'admin_maestro',
    permissions: Object.values(PERMISSIONS),
  },
}

function readStoredSession(): AuthSession | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? (JSON.parse(raw) as AuthSession) : null
  } catch {
    return null
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AuthSession | null>(() =>
    AUTH_BYPASS ? BYPASS_SESSION : readStoredSession(),
  )

  useEffect(() => {
    if (AUTH_BYPASS) return

    if (session) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(session))
    } else {
      localStorage.removeItem(STORAGE_KEY)
    }
  }, [session])

  const login = useCallback(async (credentials: LoginCredentials) => {
    const result = await loginRequest(credentials)
    setSession({ token: result.token, user: result.user })
  }, [])

  const logout = useCallback(() => {
    if (AUTH_BYPASS) return
    setSession(null)
  }, [])

  const hasPermission = useCallback(
    (permission: Permission) =>
      session?.user.permissions.includes(permission) ?? false,
    [session],
  )

  const value = useMemo<AuthContextValue>(
    () => ({
      user: session?.user ?? null,
      isAuthenticated: session !== null,
      login,
      logout,
      hasPermission,
    }),
    [session, login, logout, hasPermission],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// oxlint-disable-next-line react/only-export-components
export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth debe usarse dentro de un AuthProvider')
  }
  return context
}
