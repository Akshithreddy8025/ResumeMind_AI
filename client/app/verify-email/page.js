'use client'


import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { FiArrowLeft, FiMail, FiRefreshCw, FiCheckCircle, FiLogOut } from 'react-icons/fi'

import {
  auth,
  sendEmailVerification,
  signOut
} from '../../lib/firebase'

const styles = {
  page: {
    minHeight: '100vh',
    width: '100%',
    boxSizing: 'border-box',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '24px',
    position: 'relative',
    overflow: 'hidden',
    background:
      'radial-gradient(circle at 50% 38%, rgba(76,215,246,.055), transparent 30%), radial-gradient(circle at 50% 0%, rgba(59,130,246,.08), transparent 38%), #050816',
    color: '#e1e2ec',
    fontFamily: 'Inter, Arial, sans-serif'
  },
  grid: {
    position: 'absolute',
    inset: 0,
    pointerEvents: 'none',
    opacity: 0.28,
    backgroundImage:
      'linear-gradient(rgba(255,255,255,.018) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.018) 1px, transparent 1px)',
    backgroundSize: '56px 56px',
    maskImage: 'radial-gradient(circle at center, black 15%, transparent 75%)',
    WebkitMaskImage: 'radial-gradient(circle at center, black 15%, transparent 75%)'
  },
  card: {
    width: '100%',
    maxWidth: '448px',
    boxSizing: 'border-box',
    position: 'relative',
    padding: '40px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    textAlign: 'center',
    borderRadius: '12px',
    background: '#0B0E15',
    border: '1px solid rgba(255,255,255,.06)',
    boxShadow: '0 25px 60px rgba(0,0,0,.5)'
  },
  glow: {
    position: 'absolute',
    top: 0,
    left: '50%',
    transform: 'translateX(-50%)',
    width: '75%',
    height: '128px',
    borderRadius: '999px',
    background: 'rgba(76,215,246,.05)',
    filter: 'blur(42px)',
    pointerEvents: 'none'
  },
  brand: {
    position: 'relative',
    zIndex: 1,
    marginBottom: '24px',
    color: '#adc6ff',
    fontSize: '24px',
    lineHeight: 1.3,
    fontWeight: 600,
    letterSpacing: '-.01em'
  },
  iconWrap: {
    width: '96px',
    height: '96px',
    position: 'relative',
    display: 'grid',
    placeItems: 'center',
    marginBottom: '24px',
    borderRadius: '50%',
    background: '#191b23',
    border: '1px solid rgba(76,215,246,.2)',
    boxShadow: '0 0 20px rgba(76,215,246,.3)'
  },
  ping: {
    position: 'absolute',
    top: '-4px',
    right: '-4px',
    width: '12px',
    height: '12px',
    borderRadius: '50%',
    background: '#4cd7f6',
    boxShadow: '0 0 0 5px rgba(76,215,246,.06)'
  },
  mailIcon: {
    color: '#4cd7f6'
  },
  title: {
    position: 'relative',
    zIndex: 1,
    margin: '0 0 8px',
    color: '#e1e2ec',
    fontSize: '36px',
    lineHeight: 1.2,
    letterSpacing: '-.02em',
    fontWeight: 700
  },
  description: {
    position: 'relative',
    zIndex: 1,
    maxWidth: '340px',
    margin: '0 0 32px',
    color: '#c2c6d6',
    fontSize: '16px',
    lineHeight: 1.6
  },
  emailBox: {
    width: '100%',
    boxSizing: 'border-box',
    marginBottom: '16px',
    padding: '12px 14px',
    borderRadius: '8px',
    background: 'rgba(29,32,39,.65)',
    border: '1px solid rgba(255,255,255,.06)',
    color: '#c2c6d6',
    fontSize: '13px',
    lineHeight: 1.45
  },
  email: {
    display: 'block',
    marginTop: '3px',
    color: '#e1e2ec',
    fontWeight: 600,
    overflowWrap: 'anywhere'
  },
  actions: {
    width: '100%',
    display: 'flex',
    flexDirection: 'column',
    gap: '8px'
  },
  primary: {
    width: '100%',
    minHeight: '48px',
    padding: '12px 16px',
    boxSizing: 'border-box',
    border: 0,
    borderRadius: '8px',
    background: 'linear-gradient(180deg, #3B82F6 0%, #2563EB 100%)',
    color: '#fff',
    fontSize: '12px',
    lineHeight: 1,
    fontWeight: 600,
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px'
  },
  secondary: {
    width: '100%',
    minHeight: '48px',
    padding: '12px 16px',
    boxSizing: 'border-box',
    borderRadius: '8px',
    background: 'transparent',
    border: '1px solid #424754',
    color: '#c2c6d6',
    fontSize: '12px',
    lineHeight: 1,
    fontWeight: 500,
    textDecoration: 'none',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px'
  },
  status: {
    marginTop: '24px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
    color: 'rgba(194,198,214,.5)',
    fontSize: '12px',
    lineHeight: 1.4
  },
  toast: {
    position: 'fixed',
    top: '24px',
    left: '50%',
    transform: 'translateX(-50%)',
    zIndex: 20,
    maxWidth: 'min(420px, calc(100vw - 32px))',
    padding: '12px 16px',
    borderRadius: '8px',
    border: '1px solid rgba(76,215,246,.2)',
    background: '#121a35',
    color: '#e1e2ec',
    fontSize: '13px',
    lineHeight: 1.45,
    boxShadow: '0 15px 35px rgba(0,0,0,.35)',
    textAlign: 'center'
  },
  toastError: {
    borderColor: 'rgba(239,68,68,.25)',
    color: '#ffdad6'
  },
  logout: {
    marginTop: '16px',
    border: 0,
    background: 'transparent',
    color: 'rgba(194,198,214,.5)',
    fontSize: '12px',
    cursor: 'pointer',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px'
  }
}

export default function VerifyEmailPage() {
  const router = useRouter()

  const [sessionUser, setSessionUser] = useState(null)
  const [checking, setChecking] = useState(true)
  const [sending, setSending] = useState(false)
  const [cooldown, setCooldown] = useState(0)
  const [refreshing, setRefreshing] = useState(false)
  const [toast, setToast] = useState(null)

  useEffect(() => {
    loadSession()
  }, [])

  useEffect(() => {
    if (cooldown <= 0) return

    const timer = setInterval(() => {
      setCooldown((previous) => previous - 1)
    }, 1000)

    return () => clearInterval(timer)
  }, [cooldown])

  const safeParse = (value) => {
    try {
      return JSON.parse(value)
    } catch {
      return null
    }
  }

  const showToast = (message, type = 'success') => {
    setToast({ message, type })

    window.setTimeout(() => {
      setToast(null)
    }, 3000)
  }

  const loadSession = () => {
    const session = safeParse(localStorage.getItem('resumemind_session'))

    if (!session) {
      router.replace('/login')
      return
    }

    const provider = session.provider || ''

    const isGoogleUser =
      provider === 'google' ||
      provider === 'google.com' ||
      session.providerId === 'google.com'

    const isMicrosoftUser =
      provider === 'microsoft' ||
      provider === 'microsoft.com' ||
      provider === 'outlook' ||
      provider === 'outlook.com' ||
      provider === 'hotmail' ||
      provider === 'hotmail.com' ||
      session.providerId === 'microsoft.com'

    if (session.emailVerified || isGoogleUser || isMicrosoftUser) {
      router.replace('/dashboard')
      return
    }

    setSessionUser(session)
    setChecking(false)
  }

  const updateSessionVerification = (verified) => {
    const currentSession = safeParse(localStorage.getItem('resumemind_session'))

    if (!currentSession) return

    const updatedSession = {
      ...currentSession,
      emailVerified: verified,
      verifiedAt: verified
        ? new Date().toISOString()
        : currentSession.verifiedAt
    }

    localStorage.setItem('resumemind_session', JSON.stringify(updatedSession))
    setSessionUser(updatedSession)
  }

  const handleSendVerification = async () => {
    if (sending || cooldown > 0) return

    setSending(true)

    try {
      const user = auth.currentUser

      if (!user) {
        showToast('Please login again to send verification email.', 'error')
        router.replace('/login')
        return
      }

      await user.reload()

      if (user.emailVerified) {
        updateSessionVerification(true)
        showToast('Email already verified.')
        router.replace('/dashboard')
        return
      }

      await sendEmailVerification(user)

      setCooldown(30)
      showToast('Verification email sent. Please check your inbox.')
    } catch (error) {
      console.error('Verification email error:', error)

      const errorCode = error?.code || ''

      if (errorCode === 'auth/too-many-requests') {
        setCooldown(60)
        showToast(
          'Too many verification requests. Please wait a few minutes before trying again.',
          'error'
        )
      } else if (errorCode === 'auth/requires-recent-login') {
        showToast('Please login again before sending verification email.', 'error')
        router.replace('/login')
      } else if (errorCode === 'auth/network-request-failed') {
        showToast('Network error. Please check your internet connection.', 'error')
      } else {
        showToast('Could not send verification email. Please try again later.', 'error')
      }
    } finally {
      setSending(false)
    }
  }

  const handleRefreshStatus = async () => {
    if (refreshing) return

    setRefreshing(true)

    try {
      const user = auth.currentUser

      if (!user) {
        showToast('Please login again to refresh status.', 'error')
        router.replace('/login')
        return
      }

      await user.reload()

      if (user.emailVerified) {
        updateSessionVerification(true)
        showToast('Email verified successfully.')
        router.replace('/dashboard')
        return
      }

      showToast('Email not verified yet. Please check your inbox.', 'error')
    } catch (error) {
      console.error('Refresh verification error:', error)

      if (error?.code === 'auth/network-request-failed') {
        showToast('Network error. Please check your internet connection.', 'error')
      } else {
        showToast('Could not refresh verification status.', 'error')
      }
    } finally {
      setRefreshing(false)
    }
  }

  const handleLogout = async () => {
    try {
      await signOut(auth)
    } catch (error) {
      console.error('Logout error:', error)
    } finally {
      localStorage.removeItem('resumemind_session')
      localStorage.removeItem('resumemind_latest_analysis')
      localStorage.removeItem('resumemind_latest_meta')
      router.push('/login')
    }
  }

  if (checking) {
    return (
      <main style={styles.page}>
        <div style={styles.card}>
          <div style={styles.iconWrap}>
            <FiRefreshCw size={28} color="#4cd7f6" />
          </div>
          <h1 style={styles.title}>Checking your email</h1>
          <p style={styles.description}>
            Preparing your secure ResumeMind AI workspace...
          </p>
        </div>
      </main>
    )
  }

  return (
    <main style={styles.page}>
      <div style={styles.grid} aria-hidden="true" />

      {toast ? (
        <div
          style={{
            ...styles.toast,
            ...(toast.type === 'error' ? styles.toastError : {})
          }}
          role="status"
        >
          {toast.message}
        </div>
      ) : null}

      <section style={styles.card} aria-labelledby="verify-title">
        <div style={styles.glow} aria-hidden="true" />

        <div style={styles.brand}>ResumeMind AI</div>

        <div style={styles.iconWrap} aria-hidden="true">
          <div style={styles.ping} />
          <FiMail size={40} style={styles.mailIcon} />
        </div>

        <h1 id="verify-title" style={styles.title}>
          Check your inbox
        </h1>

        <p style={styles.description}>
          We&apos;ve sent a verification link to your email. Please click the
          link to activate your account.
        </p>

        {sessionUser?.email ? (
          <div style={styles.emailBox}>
            Account email
            <span style={styles.email}>{sessionUser.email}</span>
          </div>
        ) : null}

        <div style={styles.actions}>
          <button
            type="button"
            onClick={handleSendVerification}
            disabled={sending || cooldown > 0}
            style={{
              ...styles.primary,
              opacity: sending || cooldown > 0 ? 0.62 : 1,
              cursor: sending || cooldown > 0 ? 'not-allowed' : 'pointer'
            }}
          >
            <span>
              {sending
                ? 'Sending...'
                : cooldown > 0
                  ? `Resend in ${cooldown}s`
                  : 'Resend Email'}
            </span>
            <FiRefreshCw size={15} />
          </button>

          <button
            type="button"
            onClick={handleRefreshStatus}
            disabled={refreshing}
            style={{
              ...styles.secondary,
              cursor: refreshing ? 'not-allowed' : 'pointer',
              opacity: refreshing ? 0.62 : 1
            }}
          >
            <FiCheckCircle size={15} />
            {refreshing ? 'Checking...' : 'I Verified, Check Status'}
          </button>

          <Link href="/login" style={styles.secondary}>
            <FiArrowLeft size={15} />
            Back to Login
          </Link>
        </div>

        <div style={styles.status}>
          <span>✦</span>
          <span>AI Verification Service Active</span>
        </div>

        <button type="button" onClick={handleLogout} style={styles.logout}>
          <FiLogOut size={13} />
          Logout
        </button>
      </section>
    </main>
  )
}
