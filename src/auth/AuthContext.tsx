/**
 * Generisk AuthContext med provider og hook for autentisering.
 *
 * Bruker createAuthApi() for kommunikasjon og tilbyr en
 * factory-funksjon createAuthProvider<TUser>() som returnerer
 * en typet AuthProvider og useAuth-hook.
 *
 * @example
 * ```tsx
 * interface MyUser { id: number; email: string; role: string }
 *
 * const { AuthProvider, useAuth } = createAuthProvider<MyUser>({
 *   apiClient,
 *   loginPath: '/logg-inn',
 *   onLogout: () => queryClient.clear(),
 * })
 *
 * // I app root:
 * <AuthProvider>
 *   <App />
 * </AuthProvider>
 *
 * // I komponent:
 * const { user, isAuthenticated, logout } = useAuth()
 * ```
 */

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import type { ApiClient } from '../api/apiClient'
import { ApiError } from '../api/apiClient'
import { createAuthApi } from './authApi'
import type { AuthApiConfig, LoginResponse } from './authApi'
import { createProtectedRoute } from '../components/ProtectedRoute'
import type { ProtectedRouteProps } from '../components/ProtectedRoute'

/** Verdier eksponert av useAuth() */
export interface AuthContextValue<TUser> {
  /** Innlogget bruker, eller null */
  user: TUser | null
  /** Om bruker er autentisert */
  isAuthenticated: boolean
  /** Om initial sessjonssjekk pågår */
  isLoading: boolean
  /** Logg inn med e-post og kode */
  login: (email: string, code: string) => Promise<LoginResponse>
  /** Logg ut */
  logout: () => Promise<void>
  /** Hent brukerinfo på nytt */
  refreshUser: () => Promise<void>
}

/** Konfigurasjon for createAuthProvider() */
export interface AuthProviderConfig<TUser> extends AuthApiConfig {
  /** API-klient fra createApiClient() */
  apiClient: ApiClient
  /** Standard innloggingssti for ProtectedRoute (default: '/logg-inn') */
  loginPath?: string
  /** Callback ved utlogging — f.eks. queryClient.clear() */
  onLogout?: () => void
  /** Custom parsing av brukerdata fra /me- eller /session-endepunktet */
  parseUser?: (data: unknown) => TUser
  /** Kalles ved uventet feil under sessjonssjekk (ikke 401) */
  onSessionError?: (error: unknown) => void
  /**
   * Bruk session-endepunkt (2xx for både anonyme og autentiserte) i stedet for
   * /me (som returnerer 401 for anonyme og logger nettverksfeil i konsollen).
   *
   * Krever at backend returnerer `{ authenticated: boolean, user?: TUser }` på
   * `sessionEndpoint` (default: `/auth/session`). Default: false.
   */
  useSessionEndpoint?: boolean
}

/**
 * Opprett en typet AuthProvider og useAuth-hook.
 *
 * @param config - Konfigurasjon med apiClient og valgfrie callbacks
 * @returns Objekt med AuthProvider-komponent og useAuth-hook
 */
export function createAuthProvider<TUser>(config: AuthProviderConfig<TUser>): {
  AuthProvider: React.FC<{ children: ReactNode }>
  useAuth: () => AuthContextValue<TUser>
  ProtectedRoute: React.FC<ProtectedRouteProps<TUser>>
} {
  const {
    apiClient,
    loginPath,
    onLogout: onLogoutCallback,
    onSessionError,
    parseUser,
    useSessionEndpoint,
    ...authApiConfig
  } = config

  const authApi = createAuthApi(apiClient, authApiConfig)

  // Context med undefined som sentinel for "utenfor provider"
  const AuthContext = createContext<AuthContextValue<TUser> | undefined>(undefined)

  function AuthProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<TUser | null>(null)
    const [isLoading, setIsLoading] = useState(true)
    const isMountedRef = useRef(true)

    const fetchUser = useCallback(async () => {
      try {
        if (useSessionEndpoint) {
          const session = await authApi.getSession<TUser>()
          if (!isMountedRef.current) return
          if (!session.authenticated || session.user === undefined) {
            setUser(null)
            return
          }
          const parsed = parseUser ? parseUser(session.user) : (session.user as TUser)
          setUser(parsed)
          return
        }
        const data = await authApi.getMe<TUser>()
        if (!isMountedRef.current) return
        const parsed = parseUser ? parseUser(data) : data
        setUser(parsed)
      } catch (error) {
        if (!isMountedRef.current) return
        // 401 betyr at brukeren ikke er innlogget — det er forventet
        if (error instanceof ApiError && error.is(401)) {
          setUser(null)
        } else {
          setUser(null)
          onSessionError?.(error)
        }
      }
    }, []) // authApi, parseUser, useSessionEndpoint og onSessionError er factory-scope konstanter, ikke React-tilstand

    const refreshUser = useCallback(async () => {
      await fetchUser()
    }, [fetchUser])

    const login = useCallback(async (email: string, code: string): Promise<LoginResponse> => {
      apiClient.resetUnauthorizedFlag()
      const response = await authApi.verifyCode(email, code)
      await fetchUser()
      return response
    }, [fetchUser])

    const logout = useCallback(async () => {
      await authApi.logout()
      setUser(null)
      onLogoutCallback?.()
    }, []) // authApi og onLogoutCallback er factory-scope konstanter, ikke React-tilstand

    // Sjekk sesjon ved mount — cleanup hindrer state-oppdatering etter unmount
    useEffect(() => {
      isMountedRef.current = true
      fetchUser().finally(() => {
        if (isMountedRef.current) setIsLoading(false)
      })
      return () => { isMountedRef.current = false }
    }, [fetchUser])

    const value = useMemo<AuthContextValue<TUser>>(() => ({
      user,
      isAuthenticated: user !== null,
      isLoading,
      login,
      logout,
      refreshUser,
    }), [user, isLoading, login, logout, refreshUser])

    return (
      <AuthContext.Provider value={value}>
        {children}
      </AuthContext.Provider>
    )
  }

  function useAuth(): AuthContextValue<TUser> {
    const context = useContext(AuthContext)
    if (context === undefined) {
      throw new Error('useAuth må brukes innenfor en AuthProvider')
    }
    return context
  }

  const ProtectedRoute = createProtectedRoute<TUser>(useAuth, loginPath)

  return { AuthProvider, useAuth, ProtectedRoute }
}
