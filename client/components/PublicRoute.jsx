'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { auth } from '../lib/firebase'

export default function PublicRoute({ children }) {
  const router = useRouter()

  const [checking, setChecking] = useState(true)
  const [allowed, setAllowed] = useState(false)

  useEffect(() => {
    let active = true

    const checkPublicAccess = async () => {
      try {
        await auth.authStateReady()
        if (!active) return

        const user = auth.currentUser
        if (user) {
          const trustedProvider = user.providerData.some(({ providerId }) =>
            ['google.com', 'microsoft.com'].includes(providerId)
          )
          router.replace(user.emailVerified || trustedProvider ? '/dashboard' : '/verify-email')
          return
        }

        setAllowed(true)
      } catch {
        if (!active) return
        console.error('Unable to check the Firebase session.')
        setAllowed(true)
      } finally {
        if (active) setChecking(false)
      }
    }

    checkPublicAccess()
    return () => {
      active = false
    }
  }, [])

  if (checking) {
    return (
      <main className="auth-loading-page">
        <div className="auth-loading-card">
          <div className="auth-loader"></div>

          <h2>
            Checking access
          </h2>

          <p>
            Preparing your ResumeMind AI experience...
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