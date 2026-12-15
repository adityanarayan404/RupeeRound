import { DEMO_PHONE, type AuthResponse, type UserDTO } from '@rupeeround/shared'
import { useState } from 'react'
import { useAuth } from '@/context/AuthContext'
import { api, errorMessage } from '@/lib/api'
import { ONBOARDED_KEY, storage } from '@/lib/storage'

export function isDemoUser(user: UserDTO | null): boolean {
  return user?.phone === DEMO_PHONE
}

/**
 * Where a one-tap demo login should land. Signing in makes GuestOnly redirect
 * away from the login screens, so it reads this instead of always going Home;
 * RequireAuth clears it once a signed-in screen has opened.
 */
let demoDestination: string | null = null
export const peekDemoDestination = () => demoDestination
export const clearDemoDestination = () => {
  demoDestination = null
}

/** One-tap login to the shared demo account, which the API resets to a fresh state. */
export function useDemoLogin() {
  const { signIn } = useAuth()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function start(path = '/') {
    setBusy(true)
    setError(null)
    try {
      const auth = await api<AuthResponse>('/auth/demo', { method: 'POST' })
      storage.set(ONBOARDED_KEY, '1')
      demoDestination = path
      signIn(auth)
    } catch (caught) {
      setError(errorMessage(caught))
    } finally {
      // The project panel stays mounted after login, so always clear the busy state.
      setBusy(false)
    }
  }

  return { start, busy, error }
}
