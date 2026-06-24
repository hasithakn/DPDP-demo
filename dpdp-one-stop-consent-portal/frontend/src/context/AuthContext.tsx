/*
 * Copyright (c) 2026, WSO2 LLC. (https://www.wso2.com).
 *
 * WSO2 LLC. licenses this file to you under the Apache License,
 * Version 2.0 (the "License"); you may not use this file except
 * in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing,
 * software distributed under the License is distributed on an
 * "AS IS" BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY
 * KIND, either express or implied.  See the License for the
 * specific language governing permissions and limitations
 * under the License.
 */

import { createContext, useCallback, useContext, useMemo, useState } from 'react'

const SESSION_KEY = 'consent_portal_session'

export type UserRole = 'admin' | 'customer'

export interface AuthSession {
  username: string
  role: UserRole
}

interface AuthContextValue {
  session: AuthSession | null
  login: (username: string) => AuthSession
  logout: () => void
}

function readSession(): AuthSession | null {
  try {
    // Support auto-login from external portals via ?auto_login=username URL param
    const params = new URLSearchParams(window.location.search)
    const autoLogin = params.get('auto_login')
    if (autoLogin?.trim()) {
      const username = autoLogin.trim()
      const role: UserRole = username.toLowerCase() === 'admin' ? 'admin' : 'customer'
      const session: AuthSession = { username, role }
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(session))
      // Remove the param from the URL without triggering a reload
      params.delete('auto_login')
      const newSearch = params.toString()
      const newUrl = window.location.pathname + (newSearch ? '?' + newSearch : '') + window.location.hash
      window.history.replaceState(null, '', newUrl)
      return session
    }
    const raw = sessionStorage.getItem(SESSION_KEY)
    return raw ? (JSON.parse(raw) as AuthSession) : null
  } catch {
    return null
  }
}

export const AuthContext = createContext<AuthContextValue>({
  session: null,
  login: () => {
    throw new Error('AuthProvider not mounted')
  },
  logout: () => undefined,
})

export function AuthProvider({ children }: { children: React.ReactNode }): React.JSX.Element {
  const [session, setSession] = useState<AuthSession | null>(readSession)

  const login = useCallback((username: string): AuthSession => {
    const role: UserRole = username.trim().toLowerCase() === 'admin' ? 'admin' : 'customer'
    const newSession: AuthSession = { username: username.trim(), role }
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(newSession))
    setSession(newSession)
    return newSession
  }, [])

  const logout = useCallback((): void => {
    sessionStorage.removeItem(SESSION_KEY)
    setSession(null)
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({ session, login, logout }),
    [session, login, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  return useContext(AuthContext)
}
