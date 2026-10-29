'use client'


import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { FiArrowRight, FiLock, FiMail, FiUser } from 'react-icons/fi'

import PublicRoute from '../../components/PublicRoute'

import {
  auth,
  googleProvider,
  microsoftProvider,
  createUserWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
  fetchSignInMethodsForEmail,
  sendEmailVerification
} from '../../lib/firebase'

import { validateSignupDetails } from '../../lib/validation'

const styles = {
  page: {
    minHeight: '100vh',
    width: '100%',
    boxSizing: 'border-box',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    overflowX: 'hidden',
    overflowY: 'auto',
    padding: '40px 24px',
    background:
      'radial-gradient(circle at 50% 42%, rgba(59,130,246,.10), transparent 34%), radial-gradient(circle at 20% 80%, rgba(139,92,246,.10), transparent 35%), #050816',
    color: '#e1e2ec',
    fontFamily: 'Inter, Arial, sans-serif'
  },
  glow: {
    position: 'absolute',
    width: '700px',
    height: '700px',
    left: '50%',
    top: '50%',
    transform: 'translate(-50%, -50%)',
    borderRadius: '50%',
    background: 'rgba(59,130,246,.055)',
    filter: 'blur(110px)',
    pointerEvents: 'none'
  },
  card: {
    width: '100%',
    maxWidth: '448px',
    boxSizing: 'border-box',
    position: 'relative',
    zIndex: 1,
    padding: '40px',
    borderRadius: '12px',
    background: '#121A35',
    border: '1px solid rgba(255,255,255,.08)',
    boxShadow: '0 25px 50px -12px rgba(0,0,0,.5)'
  },
  header: {
    textAlign: 'center',
    marginBottom: '32px'
  },
  icon: {
    width: '48px',
    height: '48px',
    margin: '0 auto 12px',
    display: 'grid',
    placeItems: 'center',
    borderRadius: '8px',
    background: '#272a31',
    border: '1px solid rgba(255,255,255,.1)',
    color: '#4cd7f6',
    boxShadow: '0 10px 24px rgba(0,0,0,.2)'
  },
  title: {
    margin: 0,
    color: '#e1e2ec',
    fontSize: '24px',
    lineHeight: 1.3,
    letterSpacing: '-.01em',
    fontWeight: 600
  },
  subtitle: {
    margin: '6px 0 0',
    color: '#c2c6d6',
    fontSize: '14px',
    lineHeight: 1.5
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '20px'
  },
  field: {
    display: 'flex',
    flexDirection: 'column',
    gap: '7px'
  },
  label: {
    color: '#c2c6d6',
    fontSize: '12px',
    lineHeight: 1,
    letterSpacing: '.02em',
    fontWeight: 500
  },
  inputWrap: {
    position: 'relative'
  },
  inputIcon: {
    position: 'absolute',
    left: '12px',
    top: '50%',
    transform: 'translateY(-50%)',
    color: 'rgba(194,198,214,.5)',
    pointerEvents: 'none'
  },
  input: {
    width: '100%',
    height: '48px',
    boxSizing: 'border-box',
    padding: '0 12px 0 40px',
    borderRadius: '8px',
    border: '1px solid rgba(255,255,255,.1)',
    background: '#050816',
    color: '#e1e2ec',
    outline: 'none',
    fontFamily: 'inherit',
    fontSize: '14px'
  },
  button: {
    width: '100%',
    height: '48px',
    marginTop: '4px',
    borderRadius: '8px',
    border: '1px solid rgba(255,255,255,.1)',
    background: 'linear-gradient(180deg, #3B82F6 0%, #2563EB 100%)',
    color: '#fff',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
    fontFamily: 'inherit',
    fontSize: '14px',
    fontWeight: 500,
    cursor: 'pointer',
    boxShadow: '0 12px 25px rgba(37,99,235,.18)'
  },
  alert: {
    padding: '12px',
    borderRadius: '8px',
    fontSize: '13px',
    lineHeight: 1.45,
    marginBottom: '20px'
  },
  error: {
    background: 'rgba(147,0,10,.18)',
    border: '1px solid rgba(255,180,171,.2)',
    color: '#ffdad6'
  },
  success: {
    background: 'rgba(34,197,94,.10)',
    border: '1px solid rgba(34,197,94,.22)',
    color: '#bbf7d0'
  },
  footer: {
    margin: '24px 0 0',
    textAlign: 'center',
    color: '#c2c6d6',
    fontSize: '14px',
    lineHeight: 1.5
  },
  link: {
    color: '#4cd7f6',
    textDecoration: 'none',
    fontWeight: 500
  }
}

export default function SignupPage() {
  const router = useRouter()

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: ''
  })

  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)

  const handleChange = (event) => {
    const { name, value } = event.target

    setFormData((previous) => ({
      ...previous,
      [name]: value
    }))
  }

  const saveSession = (firebaseUser, provider = 'email', forceVerified = false) => {
    const sessionUser = {
      uid: firebaseUser.uid,
      email: firebaseUser.email,
      name:
        firebaseUser.displayName ||
        formData.name ||
        firebaseUser.email?.split('@')[0] ||
        'User',
      photoURL: firebaseUser.photoURL || '',
      provider,
      emailVerified:
        forceVerified ||
        provider === 'google' ||
        provider === 'microsoft' ||
        Boolean(firebaseUser.emailVerified),
      loggedInAt: new Date().toISOString()
    }

    localStorage.setItem('resumemind_session', JSON.stringify(sessionUser))
    localStorage.setItem('resumemind_user_profile', JSON.stringify(sessionUser))
    localStorage.setItem('resumemind_user', JSON.stringify(sessionUser))
  }

  const getFirebaseErrorMessage = (code) => {
    if (code === 'auth/email-already-in-use') {
      return 'This email is already registered. Please login instead.'
    }

    if (code === 'auth/invalid-email') {
      return 'Please enter a valid email address.'
    }

    if (code === 'auth/weak-password') {
      return 'Please create a stronger password.'
    }

    if (code === 'auth/popup-closed-by-user') {
      return 'Signup was cancelled. Please try again.'
    }

    if (code === 'auth/cancelled-popup-request') {
      return 'Another popup was already opened. Please try again.'
    }

    if (code === 'auth/popup-blocked') {
      return 'Popup was blocked. Please allow popups and try again.'
    }

    if (code === 'auth/account-exists-with-different-credential') {
      return 'This email is already registered with another login method. Please use the original login method.'
    }

    if (code === 'auth/too-many-requests') {
      return 'Firebase temporarily blocked verification emails due to too many attempts. Please wait a few minutes and try again.'
    }

    if (code === 'auth/network-request-failed') {
      return 'Network error. Please check your internet and try again.'
    }

    return 'Signup failed. Please try again.'
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setSuccess('')

    const validationError = validateSignupDetails({
      name: formData.name,
      email: formData.email,
      password: formData.password,
      confirmPassword: formData.confirmPassword
    })

    if (validationError) {
      setError(validationError)
      return
    }

    setLoading(true)

    try {
      const cleanEmail = formData.email.trim().toLowerCase()
      const cleanName = formData.name.trim()

      const methods = await fetchSignInMethodsForEmail(auth, cleanEmail)

      if (methods.length > 0) {
        setError('This email is already registered. Please login instead.')
        setLoading(false)
        return
      }

      const response = await createUserWithEmailAndPassword(
        auth,
        cleanEmail,
        formData.password
      )

      await updateProfile(response.user, {
        displayName: cleanName
      })

      await sendEmailVerification(response.user)

      const updatedUser = {
        ...response.user,
        displayName: cleanName,
        emailVerified: false
      }

      saveSession(updatedUser, 'email', false)

      setSuccess(
        `Verification email sent to ${response.user.email}. Please check your inbox.`
      )

      router.push('/verify-email')
    } catch (error) {
      console.error('Signup error:', error)
      setError(getFirebaseErrorMessage(error.code))
    } finally {
      setLoading(false)
    }
  }

  const handleGoogleSignup = async () => {
    if (loading) return

    setError('')
    setSuccess('')
    setLoading(true)

    try {
      const response = await signInWithPopup(auth, googleProvider)

      saveSession(response.user, 'google', true)
      router.push('/dashboard')
    } catch (error) {
      if (error.code === 'auth/cancelled-popup-request') return

      console.error('Google signup error:', error)
      setError(getFirebaseErrorMessage(error.code))
    } finally {
      setLoading(false)
    }
  }

  const handleMicrosoftSignup = async () => {
    if (loading) return

    setError('')
    setSuccess('')
    setLoading(true)

    try {
      const response = await signInWithPopup(auth, microsoftProvider)

      saveSession(response.user, 'microsoft', true)
      router.push('/dashboard')
    } catch (error) {
      if (error.code === 'auth/cancelled-popup-request') return

      console.error('Microsoft signup error:', error)
      setError(getFirebaseErrorMessage(error.code))
    } finally {
      setLoading(false)
    }
  }

  return (
    <PublicRoute>
      <main style={styles.page}>
        <div style={styles.glow} aria-hidden="true" />

        <section style={styles.card}>
          <header style={styles.header}>
            <div style={styles.icon} aria-hidden="true">
              <span>✦</span>
            </div>

            <h1 style={styles.title}>Create your account</h1>

            <p style={styles.subtitle}>
              Join ResumeMind AI for intelligent career advancement.
            </p>
          </header>

          {error ? (
            <div style={{ ...styles.alert, ...styles.error }} role="alert">
              {error}
            </div>
          ) : null}

          {success ? (
            <div style={{ ...styles.alert, ...styles.success }} role="status">
              {success}
            </div>
          ) : null}

          <form onSubmit={handleSubmit} style={styles.form}>
            <div style={styles.field}>
              <label htmlFor="fullName" style={styles.label}>
                Full Name
              </label>

              <div style={styles.inputWrap}>
                <FiUser
                  size={20}
                  style={styles.inputIcon}
                  aria-hidden="true"
                />

                <input
                  id="fullName"
                  name="name"
                  type="text"
                  placeholder="John Doe"
                  value={formData.name}
                  onChange={handleChange}
                  autoComplete="name"
                  required
                  style={styles.input}
                />
              </div>
            </div>

            <div style={styles.field}>
              <label htmlFor="email" style={styles.label}>
                Email
              </label>

              <div style={styles.inputWrap}>
                <FiMail
                  size={20}
                  style={styles.inputIcon}
                  aria-hidden="true"
                />

                <input
                  id="email"
                  name="email"
                  type="email"
                  placeholder="john@example.com"
                  value={formData.email}
                  onChange={handleChange}
                  autoComplete="email"
                  required
                  style={styles.input}
                />
              </div>
            </div>

            <div style={styles.field}>
              <label htmlFor="password" style={styles.label}>
                Password
              </label>

              <div style={styles.inputWrap}>
                <FiLock
                  size={20}
                  style={styles.inputIcon}
                  aria-hidden="true"
                />

                <input
                  id="password"
                  name="password"
                  type="password"
                  placeholder="••••••••"
                  value={formData.password}
                  onChange={handleChange}
                  autoComplete="new-password"
                  required
                  style={styles.input}
                />
              </div>
            </div>

            <div style={styles.field}>
              <label htmlFor="confirmPassword" style={styles.label}>
                Confirm Password
              </label>

              <div style={styles.inputWrap}>
                <FiLock
                  size={20}
                  style={styles.inputIcon}
                  aria-hidden="true"
                />

                <input
                  id="confirmPassword"
                  name="confirmPassword"
                  type="password"
                  placeholder="••••••••"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  autoComplete="new-password"
                  required
                  style={styles.input}
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              style={{
                ...styles.button,
                opacity: loading ? 0.65 : 1,
                cursor: loading ? 'not-allowed' : 'pointer'
              }}
            >
              {loading ? 'Creating Account...' : 'Create Account'}
              <FiArrowRight size={18} aria-hidden="true" />
            </button>
          </form>

          <p style={styles.footer}>
            Already have an account?{' '}
            <Link href="/login" style={styles.link}>
              Log in
            </Link>
          </p>
        </section>
      </main>
    </PublicRoute>
  )
}
