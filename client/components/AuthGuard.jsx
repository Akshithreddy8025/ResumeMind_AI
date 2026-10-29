'use client'

import { useEffect, useState } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { auth } from '../lib/firebase'

export default function AuthGuard({ children }) {
  const router = useRouter()
  const pathname = usePathname()

  const [checkingAuth, setCheckingAuth] = useState(true)
  const [allowed, setAllowed] = useState(false)

  useEffect(() => {
    let active = true

    const checkAuth = async () => {
      setCheckingAuth(true)
      setAllowed(false)

      if (pathname === '/' || pathname === '/login' || pathname === '/signup') {
        setAllowed(true)
        setCheckingAuth(false)
        return
      }

      try {
        await auth.authStateReady()
        if (!active) return

        const user = auth.currentUser
        if (!user) {
          router.replace('/login')
          return
        }

        const trustedProvider = user.providerData.some(({ providerId }) =>
          ['google.com', 'microsoft.com'].includes(providerId)
        )
        const verified = user.emailVerified || trustedProvider

        if (!verified && pathname !== '/verify-email') {
          router.replace('/verify-email')
          return
        }

        if (verified && pathname === '/verify-email') {
          router.replace('/dashboard')
          return
        }

        setAllowed(true)
      } catch {
        if (!active) return
        console.error('Unable to verify the Firebase session.')
        router.replace('/login')
      } finally {
        if (active) setCheckingAuth(false)
      }
    }

    checkAuth()
    return () => {
      active = false
    }
  }, [pathname])

  if (checkingAuth) {
    return (
      <main className="auth-loading-page">
        <div className="auth-loading-card">
          <div className="auth-loader"></div>

          <h2>
            Checking your session
          </h2>

          <p>
            Securing your ResumeMind AI workspace...
          </p>
        </div>
      </main>
    )
  }

  if (!allowed) {
    return null
  }

  return children
}