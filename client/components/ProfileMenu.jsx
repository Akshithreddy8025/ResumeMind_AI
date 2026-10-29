'use client'


import { accountStorage as privateStorage } from '../lib/accountStorage.js'
import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { auth, signOut } from '../lib/firebase'

const localStorage = typeof window !== 'undefined' ? window.localStorage : null

export default function ProfileMenu() {

  const router = useRouter()
  const pathname = usePathname()
  const menuRef = useRef(null)
  const triggerRef = useRef(null)

  const [open, setOpen] = useState(false)
  const [ready, setReady] = useState(false)

  const [user, setUser] = useState(null)

  const [stats, setStats] = useState({
    analyses: 0,
    reports: 0,
    resumes: 0
  })

  useEffect(() => {

    const safeParse = (value, fallback = null) => {

      try {
        return JSON.parse(value)
      } catch {
        return fallback
      }
    }

    const loadUserFromStorage = () => {

      if (typeof window === 'undefined') return

      const session =
        localStorage.getItem('resumemind_session')

      const savedUser =
        localStorage.getItem('resumemind_user')

      if (!session && !savedUser) {

        setUser(null)
        setReady(true)

        return
      }

      const parsedUser = savedUser
        ? safeParse(savedUser)
        : safeParse(session)

      setUser(parsedUser)
      setReady(true)
    }

    const loadStats = () => {

      if (typeof window === 'undefined') return

      const history = safeParse(
        privateStorage.getItem('resumemind_analysis_history') || '[]',
        []
      )

      const reports = safeParse(
        privateStorage.getItem('resumemind_saved_reports') || '[]',
        []
      )

      const resumes =
        safeParse(
          privateStorage.getItem('resumemind_saved_resumes') || '[]',
          []
        ) ||
        safeParse(
          privateStorage.getItem('resumemind_created_resumes') || '[]',
          []
        )

      setStats({
        analyses:
          Array.isArray(history)
            ? history.length
            : 0,

        reports:
          Array.isArray(reports)
            ? reports.length
            : 0,

        resumes:
          Array.isArray(resumes)
            ? resumes.length
            : 0
      })
    }

    const syncLocalUser = (firebaseUser) => {

      const providerId =
        firebaseUser.providerData?.[0]?.providerId ||
        'firebase'

      const isTrustedProvider =
        providerId === 'google.com' ||
        providerId === 'microsoft.com'

      const cleanUser = {

        uid: firebaseUser.uid,

        name:
          firebaseUser.displayName ||
          firebaseUser.email?.split('@')[0] ||
          'ResumeMind User',

        displayName:
          firebaseUser.displayName ||
          firebaseUser.email?.split('@')[0] ||
          'ResumeMind User',

        email:
          firebaseUser.email || '',

        photoURL:

          firebaseUser.photoURL ||

          firebaseUser.providerData?.[0]?.photoURL ||
          '',

        provider: providerId,

        providerId,

        emailVerified:
          isTrustedProvider ||
          Boolean(firebaseUser.emailVerified),

        loggedInAt:
          new Date().toISOString()
      }

      setUser(cleanUser)

      localStorage.setItem(
        'resumemind_user',
        JSON.stringify(cleanUser)
      )

      localStorage.setItem(
        'resumemind_user_profile',
        JSON.stringify(cleanUser)
      )

      localStorage.setItem(
        'resumemind_session',
        JSON.stringify(cleanUser)
      )
    }

    loadUserFromStorage()
    loadStats()

    let unsubscribe = null

    try {

      unsubscribe =
        auth.onAuthStateChanged((firebaseUser) => {

          if (firebaseUser) {

            syncLocalUser(firebaseUser)

          } else {

            setUser(null)
          }

          loadStats()
          setReady(true)
        })

    } catch {

      loadUserFromStorage()
      loadStats()
      setReady(true)
    }

    window.addEventListener(
      'storage',
      loadUserFromStorage
    )

    window.addEventListener(
      'focus',
      loadStats
    )

    window.addEventListener(
      'resumemind:workspace-updated',
      loadStats
    )

    return () => {

      if (unsubscribe) {
        unsubscribe()
      }

      window.removeEventListener(
        'storage',
        loadUserFromStorage
      )

      window.removeEventListener(
        'focus',
        loadStats
      )

      window.removeEventListener(
        'resumemind:workspace-updated',
        loadStats
      )
    }

  }, [pathname])

  useEffect(() => {
    setOpen(false)
  }, [pathname])

  useEffect(() => {
    if (!open) return undefined

    const handlePointerDown = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setOpen(false)
      }
    }

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setOpen(false)
        triggerRef.current?.focus()
      }
    }

    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open])

if (!ready) {
  return null
}

if (!user) {
  return (
    <button
      type="button"
      className="profile-floating-button"
      onClick={() => router.push('/login')}
      aria-label="Sign in"
    >
      U
    </button>
  )
}

  const displayName =
    user?.displayName ||
    user?.name ||
    'ResumeMind User'

  const email =
    user?.email ||
    'No email found'

  const photoURL =
    user?.photoURL ||
    user?.providerData?.[0]?.photoURL ||
    user?.photo ||
    ''

  const initial =
    displayName?.charAt(0)?.toUpperCase() ||
    email?.charAt(0)?.toUpperCase() ||
    'U'

  const handleLogout = async () => {
    setOpen(false)

    privateStorage.removeItem('resumemind_latest_analysis')
    privateStorage.removeItem('resumemind_latest_meta')

    try {
      await signOut(auth)
    } catch (error) {
      console.error('Firebase sign-out failed.')
      window.alert('Unable to sign out right now. Please try again.')
      return
    }

    localStorage.removeItem('resumemind_user')
    localStorage.removeItem('resumemind_user_profile')
    localStorage.removeItem('resumemind_session')
    setOpen(false)
    setUser(null)
    router.push('/login')
  }

  return (

    <div
      className="profile-floating-wrapper"
      ref={menuRef}
    >

      <button
        ref={triggerRef}
        type="button"
        className="profile-floating-button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={open ? 'Close profile menu' : 'Open profile menu'}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-controls="profile-floating-dropdown"
      >

        {
          photoURL ? (

            <img
              src={photoURL}
              alt="Profile"
              className="profile-floating-image"
              referrerPolicy="no-referrer"
              onError={(e) => {
                e.target.style.display = 'none'
              }}
            />

          ) : (

            <span>
              {initial}
            </span>
          )
        }

      </button>

      {
        open ? (

          <div
            id="profile-floating-dropdown"
            className="profile-floating-dropdown"
            role="menu"
            aria-label="Account menu"
          >

            <div className="profile-dropdown-header" role="presentation">

              <div className="profile-dropdown-avatar">

                {
                  photoURL ? (

                    <img
                      src={photoURL}
                      alt="Profile"
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        e.target.style.display = 'none'
                      }}
                    />

                  ) : (

                    <span>
                      {initial}
                    </span>
                  )
                }

              </div>

              <div className="profile-dropdown-account">
                <h3 title={displayName}>{displayName}</h3>
                <p title={email}>{email}</p>
              </div>

            </div>

            <div className="profile-dropdown-stats">

              <div>
                <strong>{stats.analyses}</strong>
                <span>Analyses</span>
              </div>

              <div>
                <strong>{stats.reports}</strong>
                <span>Reports</span>
              </div>

              <div>
                <strong>{stats.resumes}</strong>
                <span>Resumes</span>
              </div>

            </div>
            <nav className="profile-dropdown-actions" aria-label="Account actions">
              <Link href="/history" role="menuitem" onClick={() => setOpen(false)}>
                <span aria-hidden="true">📁</span><span>Analysis History</span>
              </Link>
              <Link href="/company-match" role="menuitem" onClick={() => setOpen(false)}>
                <span aria-hidden="true">🎯</span><span>Company Match</span>
              </Link>
              <Link href="/profile" role="menuitem" onClick={() => setOpen(false)}>
                <span aria-hidden="true">👤</span><span>Your Profile</span>
              </Link>
              <Link href="/settings" role="menuitem" onClick={() => setOpen(false)}>
                <span aria-hidden="true">⚙️</span><span>Settings</span>
              </Link>
              <button
                type="button"
                role="menuitem"
                className="logout-profile-btn"
                onClick={handleLogout}
              >
                <span aria-hidden="true">🚪</span><span>Logout</span>
              </button>
            </nav>

          </div>

        ) : null
      }

    </div>
  )
}