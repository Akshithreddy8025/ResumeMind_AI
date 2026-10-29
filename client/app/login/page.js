'use client'


import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { FcGoogle } from 'react-icons/fc'
import { FaMicrosoft } from 'react-icons/fa6'

import PublicRoute from '../../components/PublicRoute'

import {
  auth,
  googleProvider,
  microsoftProvider,
  signInWithEmailAndPassword,
  signInWithPopup,
  fetchSignInMethodsForEmail
} from '../../lib/firebase'

export default function LoginPage() {
  const router = useRouter()

  const [formData, setFormData] = useState({
    email: '',
    password: ''
  })

  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  /* =========================================================
     FORM
  ========================================================= */

  const handleChange = (event) => {
    const { name, value } = event.target

    setFormData((previous) => ({
      ...previous,
      [name]: value
    }))
  }

  /* =========================================================
     SAVE SESSION
  ========================================================= */

  const saveSession = (
    firebaseUser,
    provider = 'email',
    forceVerified = false
  ) => {
    const sessionUser = {
      uid: firebaseUser.uid,
      email: firebaseUser.email,
      name:
        firebaseUser.displayName ||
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

    localStorage.setItem(
      'resumemind_session',
      JSON.stringify(sessionUser)
    )

    localStorage.setItem(
      'resumemind_user_profile',
      JSON.stringify(sessionUser)
    )

    localStorage.setItem(
      'resumemind_user',
      JSON.stringify(sessionUser)
    )
  }

  /* =========================================================
     FIREBASE ERROR MESSAGE
  ========================================================= */

  const getFirebaseErrorMessage = (code) => {
    switch (code) {
      case 'auth/invalid-email':
        return 'Please enter a valid email address.'

      case 'auth/user-not-found':
      case 'auth/wrong-password':
      case 'auth/invalid-credential':
        return 'Invalid email or password.'

      case 'auth/popup-closed-by-user':
        return 'Login was cancelled. Please try again.'

      case 'auth/cancelled-popup-request':
        return 'Another login popup is already open.'

      case 'auth/popup-blocked':
        return 'Popup was blocked. Please allow popups and try again.'

      case 'auth/account-exists-with-different-credential':
        return 'This email is already registered using another login method.'

      case 'auth/too-many-requests':
        return 'Too many attempts. Please wait a few minutes and try again.'

      case 'auth/network-request-failed':
        return 'Network error. Please check your internet connection.'

      default:
        return 'Login failed. Please try again.'
    }
  }

  /* =========================================================
     EMAIL LOGIN
  ========================================================= */

  const handleSubmit = async (event) => {
    event.preventDefault()

    setError('')

    const email = formData.email.trim().toLowerCase()
    const password = formData.password

    if (!email || !password) {
      setError('Please enter your email and password.')
      return
    }

    setLoading(true)

    try {
      /*
       * Check whether the account uses another provider.
       */
      const methods = await fetchSignInMethodsForEmail(
        auth,
        email
      )

      if (
        methods.length > 0 &&
        !methods.includes('password')
      ) {
        setError(
          'This email is registered with Google or Outlook. Please use the corresponding login method.'
        )

        return
      }

      const result =
        await signInWithEmailAndPassword(
          auth,
          email,
          password
        )

      await result.user.reload()

      saveSession(
        result.user,
        'email',
        false
      )

      /*
       * Email/password users must verify
       * their email before entering dashboard.
       */
      if (!result.user.emailVerified) {
        router.push('/verify-email')
        return
      }

      router.push('/dashboard')
    } catch (firebaseError) {
      console.error(
        'Email login error:',
        firebaseError
      )

      setError(
        getFirebaseErrorMessage(
          firebaseError.code
        )
      )
    } finally {
      setLoading(false)
    }
  }

  /* =========================================================
     GOOGLE LOGIN
  ========================================================= */

  const handleGoogleLogin = async () => {
    if (loading) return

    setError('')
    setLoading(true)

    try {
      const result = await signInWithPopup(
        auth,
        googleProvider
      )

      saveSession(
        result.user,
        'google',
        true
      )

      router.push('/dashboard')
    } catch (firebaseError) {
      console.error(
        'Google login error:',
        firebaseError
      )

      setError(
        getFirebaseErrorMessage(
          firebaseError.code
        )
      )
    } finally {
      setLoading(false)
    }
  }

  /* =========================================================
     MICROSOFT / OUTLOOK LOGIN
  ========================================================= */

  const handleMicrosoftLogin = async () => {
    if (loading) return

    setError('')
    setLoading(true)

    try {
      const result = await signInWithPopup(
        auth,
        microsoftProvider
      )

      saveSession(
        result.user,
        'microsoft',
        true
      )

      router.push('/dashboard')
    } catch (firebaseError) {
      console.error(
        'Microsoft login error:',
        firebaseError
      )

      setError(
        getFirebaseErrorMessage(
          firebaseError.code
        )
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <PublicRoute>

      <main className="rm-login">

        {/* =====================================================
            BACKGROUND
        ===================================================== */}

        <div className="rm-bg-grid" />

        <div className="rm-bg-glow rm-bg-glow-one" />
        <div className="rm-bg-glow rm-bg-glow-two" />
        <div className="rm-bg-glow rm-bg-glow-three" />

        <div className="rm-bg-orbit rm-bg-orbit-one" />
        <div className="rm-bg-orbit rm-bg-orbit-two" />

        <div className="rm-floating-dot rm-floating-dot-one" />
        <div className="rm-floating-dot rm-floating-dot-two" />
        <div className="rm-floating-dot rm-floating-dot-three" />

        {/* =====================================================
            LOGIN CONTENT
        ===================================================== */}

        <div className="rm-login-shell">

          {/* ===================================================
              BRAND
          =================================================== */}

          <div className="rm-brand">

            <div className="rm-brand-logo">

              <span>RM</span>

              <div className="rm-logo-shine" />

            </div>

            <div className="rm-brand-text">

              <div className="rm-brand-name">
                ResumeMind AI
              </div>

              <div className="rm-brand-tagline">
                AI Resume Intelligence
              </div>

            </div>

          </div>

          {/* ===================================================
              INTRO
          =================================================== */}

          <div className="rm-intro">

            <div className="rm-intro-icon">
              <span>✦</span>
            </div>

            <div className="rm-welcome">
              Welcome back
            </div>

            <h1>
              Sign in to your workspace
            </h1>

            <p>
              Continue where you left off with
              your resume intelligence.
            </p>

          </div>

          {/* ===================================================
              LOGIN CARD
          =================================================== */}

          <div className="rm-login-card">

            <div className="rm-card-highlight" />

            <div className="rm-card-glow" />

            {/* =================================================
                ERROR
            ================================================= */}

            {error && (
              <div
                className="rm-error"
                role="alert"
              >

                <span className="rm-error-icon">
                  !
                </span>

                <span>
                  {error}
                </span>

              </div>
            )}

            {/* =================================================
                LOGIN FORM
            ================================================= */}

            <form onSubmit={handleSubmit}>

              {/* EMAIL */}

              <div className="rm-field">

                <label htmlFor="email">
                  Email Address
                </label>

                <div className="rm-input">

                  <span className="rm-input-icon">
                    @
                  </span>

                  <input
                    id="email"
                    name="email"
                    type="email"
                    placeholder="name@company.com"
                    value={formData.email}
                    onChange={handleChange}
                    autoComplete="email"
                    required
                  />

                </div>

              </div>

              {/* PASSWORD */}

              <div className="rm-field">

                <label htmlFor="password">
                  Password
                </label>

                <div className="rm-input">

                  <span className="rm-input-icon rm-password-icon">
                    ••
                  </span>

                  <input
                    id="password"
                    name="password"
                    type="password"
                    placeholder="Enter your password"
                    value={formData.password}
                    onChange={handleChange}
                    autoComplete="current-password"
                    required
                  />

                </div>

              </div>

              {/* SIGN IN */}

              <button
                type="submit"
                disabled={loading}
                className="rm-submit"
              >

                <span className="rm-submit-text">
                  {loading
                    ? 'Signing in...'
                    : 'Sign In'}
                </span>

                {!loading && (
                  <span className="rm-submit-arrow">
                    →
                  </span>
                )}

                <span className="rm-submit-shine" />

              </button>

            </form>

            {/* =================================================
                DIVIDER
            ================================================= */}

            <div className="rm-divider">

              <span />

              <small>
                OR CONTINUE WITH
              </small>

              <span />

            </div>

            {/* =================================================
                SOCIAL LOGIN
            ================================================= */}

            <div className="rm-social-grid">

              <button
                type="button"
                className="rm-social"
                onClick={handleGoogleLogin}
                disabled={loading}
              >

                <FcGoogle size={18} />

                <span>
                  Google
                </span>

              </button>

              <button
                type="button"
                className="rm-social"
                onClick={handleMicrosoftLogin}
                disabled={loading}
              >

                <FaMicrosoft size={17} />

                <span>
                  Outlook
                </span>

              </button>

            </div>

            {/* =================================================
                SECURITY
            ================================================= */}

            <div className="rm-security">

              <span className="rm-security-icon">
                ✓
              </span>

              <span>
                Secure authentication powered by Firebase
              </span>

            </div>

          </div>

          {/* ===================================================
              CREATE ACCOUNT
          =================================================== */}

          <div className="rm-signup">

            <span className="rm-signup-text">
              Don&apos;t have an account?
            </span>

            <Link
              href="/signup"
              className="rm-create-account"
            >

              <span>
                Create an account
              </span>

              <span className="rm-create-arrow">
                →
              </span>

              <span className="rm-create-shine" />

            </Link>

          </div>

        </div>

        {/* =====================================================
            PREMIUM STYLES
        ===================================================== */}

        <style jsx>{`

          /* =====================================================
             PAGE
          ===================================================== */

          .rm-login {
            position: relative;

            width: 100%;

            min-height: auto;

            box-sizing: border-box;

            padding:
              34px
              20px
              24px;

            overflow: hidden;

            isolation: isolate;

            color: #f8fafc;

            background:
              radial-gradient(
                circle at 50% -20%,
                rgba(59,130,246,.15),
                transparent 34%
              ),
              radial-gradient(
                circle at 90% 80%,
                rgba(124,58,237,.10),
                transparent 32%
              ),
              #050816;

            font-family:
              Inter,
              ui-sans-serif,
              system-ui,
              -apple-system,
              BlinkMacSystemFont,
              "Segoe UI",
              sans-serif;
          }


          /* =====================================================
             BACKGROUND GRID
          ===================================================== */

          .rm-bg-grid {
            position: absolute;

            inset: 0;

            z-index: -20;

            pointer-events: none;

            opacity: .15;

            background-image:
              linear-gradient(
                rgba(255,255,255,.026) 1px,
                transparent 1px
              ),
              linear-gradient(
                90deg,
                rgba(255,255,255,.026) 1px,
                transparent 1px
              );

            background-size:
              68px 68px;

            mask-image:
              linear-gradient(
                to bottom,
                black,
                rgba(0,0,0,.55) 55%,
                transparent 100%
              );
          }


          /* =====================================================
             BACKGROUND GLOWS
          ===================================================== */

          .rm-bg-glow {
            position: absolute;

            border-radius: 50%;

            pointer-events: none;

            filter: blur(85px);

            z-index: -15;

            will-change:
              transform,
              opacity;
          }


          .rm-bg-glow-one {
            width: 480px;
            height: 480px;

            top: -350px;
            left: 50%;

            transform:
              translateX(-50%);

            background:
              rgba(37,99,235,.23);

            animation:
              topGlow
              9s
              ease-in-out
              infinite;
          }


          .rm-bg-glow-two {
            width: 360px;
            height: 360px;

            left: -260px;
            top: 34%;

            background:
              rgba(59,130,246,.09);

            animation:
              leftGlow
              13s
              ease-in-out
              infinite;
          }


          .rm-bg-glow-three {
            width: 420px;
            height: 420px;

            right: -270px;
            bottom: -280px;

            background:
              rgba(124,58,237,.13);

            animation:
              rightGlow
              12s
              ease-in-out
              infinite;
          }


          /* =====================================================
             BACKGROUND ORBITS
          ===================================================== */

          .rm-bg-orbit {
            position: absolute;

            left: 50%;

            border-radius: 50%;

            pointer-events: none;

            z-index: -14;

            border:
              1px solid
              rgba(96,165,250,.045);

            transform-origin:
              center;
          }


          .rm-bg-orbit-one {
            width: 620px;
            height: 620px;

            top: -405px;

            transform:
              translateX(-50%);

            animation:
              orbitOne
              30s
              linear
              infinite;
          }


          .rm-bg-orbit-two {
            width: 850px;
            height: 850px;

            top: -520px;

            transform:
              translateX(-50%);

            border-color:
              rgba(139,92,246,.027);

            animation:
              orbitTwo
              40s
              linear
              infinite;
          }


          /* =====================================================
             FLOATING LIGHT DOTS
          ===================================================== */

          .rm-floating-dot {
            position: absolute;

            width: 3px;
            height: 3px;

            border-radius: 50%;

            background:
              #60a5fa;

            box-shadow:
              0 0 12px
              rgba(96,165,250,.65);

            pointer-events: none;

            z-index: -10;

            opacity: .25;
          }


          .rm-floating-dot-one {
            left: 20%;
            top: 35%;

            animation:
              floatDotOne
              7s
              ease-in-out
              infinite;
          }


          .rm-floating-dot-two {
            right: 19%;
            top: 26%;

            animation:
              floatDotTwo
              9s
              ease-in-out
              infinite;
          }


          .rm-floating-dot-three {
            left: 13%;
            bottom: 22%;

            background:
              #a78bfa;

            box-shadow:
              0 0 12px
              rgba(167,139,250,.6);

            animation:
              floatDotThree
              8s
              ease-in-out
              infinite;
          }


          /* =====================================================
             SHELL
          ===================================================== */

          .rm-login-shell {
            position: relative;

            z-index: 2;

            width: 100%;

            max-width: 430px;

            margin:
              0
              auto;

            padding: 0;

            text-align: center;

            animation:
              shellEnter
              .7s
              cubic-bezier(.16,1,.3,1)
              both;
          }


          /* =====================================================
             BRAND
          ===================================================== */

          .rm-brand {
            display: inline-flex;

            align-items: center;

            gap: 12px;

            margin:
              0
              0
              27px;

            text-align: left;

            animation:
              brandEnter
              .7s
              .05s
              cubic-bezier(.16,1,.3,1)
              both;
          }


          .rm-brand-logo {
            position: relative;

            width: 48px;
            height: 48px;

            flex:
              0 0 48px;

            display: grid;

            place-items: center;

            overflow: hidden;

            border-radius: 13px;

            background:
              linear-gradient(
                135deg,
                #3b82f6 0%,
                #6366f1 52%,
                #7c3aed 100%
              );

            box-shadow:
              0 12px 30px
              rgba(59,130,246,.20),

              inset 0 1px 0
              rgba(255,255,255,.25);

            animation:
              logoEnter
              .75s
              .10s
              cubic-bezier(.16,1,.3,1)
              both;

            transition:
              transform .3s ease,
              box-shadow .3s ease;
          }


          .rm-brand-logo::after {
            content: "";

            position: absolute;

            inset: 1px;

            border:
              1px solid
              rgba(255,255,255,.17);

            border-radius: 12px;
          }


          .rm-brand-logo:hover {
            transform:
              translateY(-3px)
              rotate(-1.5deg);

            box-shadow:
              0 18px 38px
              rgba(59,130,246,.28),

              inset 0 1px 0
              rgba(255,255,255,.25);
          }


          .rm-brand-logo span {
            position: relative;

            z-index: 3;

            color: white;

            font-size: 15px;

            font-weight: 850;

            letter-spacing:
              -.04em;
          }


          .rm-logo-shine {
            position: absolute;

            top: -15px;
            left: -80px;

            width: 65px;
            height: 90px;

            background:
              linear-gradient(
                90deg,
                transparent,
                rgba(255,255,255,.22),
                transparent
              );

            transform:
              rotate(25deg);

            animation:
              logoShine
              5s
              1.4s
              ease-in-out
              infinite;
          }


          .rm-brand-name {
            color: #fff;

            font-size: 18px;

            line-height: 22px;

            font-weight: 760;

            letter-spacing:
              -.025em;

            animation:
              textReveal
              .6s
              .18s
              cubic-bezier(.16,1,.3,1)
              both;
          }


          .rm-brand-tagline {
            margin-top: 2px;

            color:
              #7f8da6;

            font-size: 11px;

            line-height: 16px;

            animation:
              textReveal
              .6s
              .25s
              cubic-bezier(.16,1,.3,1)
              both;
          }


          /* =====================================================
             INTRO
          ===================================================== */

          .rm-intro {
            margin:
              0
              0
              19px;

            animation:
              introEnter
              .75s
              .22s
              cubic-bezier(.16,1,.3,1)
              both;
          }


          .rm-intro-icon {
            width: 44px;
            height: 44px;

            margin:
              0
              auto
              10px;

            display: grid;

            place-items: center;

            border:
              1px solid
              rgba(59,130,246,.24);

            border-radius: 12px;

            background:
              linear-gradient(
                145deg,
                rgba(59,130,246,.12),
                rgba(15,23,42,.48)
              );

            box-shadow:
              inset 0 1px 0
              rgba(255,255,255,.055),

              0 10px 28px
              rgba(0,0,0,.13);

            animation:
              iconEnter
              .65s
              .27s
              cubic-bezier(.16,1,.3,1)
              both;

            transition:
              transform .3s ease,
              border-color .3s ease,
              box-shadow .3s ease;
          }


          .rm-intro-icon:hover {
            transform:
              translateY(-3px)
              scale(1.04);

            border-color:
              rgba(103,232,249,.32);

            box-shadow:
              0 13px 30px
              rgba(59,130,246,.14),

              inset 0 1px 0
              rgba(255,255,255,.08);
          }


          .rm-intro-icon span {
            color:
              #67e8f9;

            font-size: 19px;

            animation:
              starPulse
              3.2s
              ease-in-out
              infinite;
          }


          .rm-welcome {
            margin-bottom: 5px;

            color:
              #93c5fd;

            font-size: 10px;

            line-height: 15px;

            font-weight: 750;

            letter-spacing:
              .13em;

            text-transform:
              uppercase;

            animation:
              textReveal
              .55s
              .36s
              cubic-bezier(.16,1,.3,1)
              both;
          }


          .rm-intro h1 {
            margin: 0;

            color: #fff;

            font-size: 29px;

            line-height: 36px;

            font-weight: 720;

            letter-spacing:
              -.04em;

            animation:
              headingEnter
              .7s
              .42s
              cubic-bezier(.16,1,.3,1)
              both;
          }


          .rm-intro p {
            max-width: 370px;

            margin:
              6px
              auto
              0;

            color:
              #8f9db3;

            font-size: 13px;

            line-height: 20px;

            animation:
              textReveal
              .6s
              .50s
              cubic-bezier(.16,1,.3,1)
              both;
          }


          /* =====================================================
             LOGIN CARD
          ===================================================== */

          .rm-login-card {
            position: relative;

            width: 100%;

            box-sizing: border-box;

            margin: 0;

            padding:
              21px
              24px
              11px;

            overflow: hidden;

            border:
              1px solid
              rgba(255,255,255,.085);

            border-radius: 15px;

            background:
              linear-gradient(
                180deg,
                rgba(18,26,53,.95),
                rgba(7,12,27,.98)
              );

            box-shadow:
              0 28px 65px
              rgba(0,0,0,.30),

              inset 0 1px 0
              rgba(255,255,255,.04);

            backdrop-filter:
              blur(18px);

            animation:
              cardEnter
              .85s
              .30s
              cubic-bezier(.16,1,.3,1)
              both;

            transition:
              transform .3s ease,
              border-color .3s ease,
              box-shadow .3s ease;
          }


          .rm-login-card:hover {
            transform:
              translateY(-2px);

            border-color:
              rgba(96,165,250,.18);

            box-shadow:
              0 34px 78px
              rgba(0,0,0,.34),

              0 0 35px
              rgba(59,130,246,.035),

              inset 0 1px 0
              rgba(255,255,255,.045);
          }


          .rm-login-card::before {
            content: "";

            position: absolute;

            inset: 0;

            border-radius: inherit;

            pointer-events: none;

            background:
              radial-gradient(
                circle at 50% 0%,
                rgba(59,130,246,.055),
                transparent 38%
              );
          }


          .rm-card-highlight {
            position: absolute;

            top: 0;

            left: 10%;
            right: 10%;

            height: 1px;

            background:
              linear-gradient(
                90deg,
                transparent,
                rgba(96,165,250,.60),
                rgba(139,92,246,.45),
                transparent
              );

            animation:
              highlightMove
              4s
              ease-in-out
              infinite;
          }


          .rm-card-glow {
            position: absolute;

            width: 230px;
            height: 120px;

            top: -100px;
            left: 50%;

            transform:
              translateX(-50%);

            border-radius: 50%;

            background:
              rgba(59,130,246,.08);

            filter:
              blur(45px);

            pointer-events: none;
          }


          /* =====================================================
             ERROR
          ===================================================== */

          .rm-error {
            display: flex;

            align-items: flex-start;

            gap: 8px;

            margin:
              0
              0
              13px;

            padding:
              9px
              10px;

            border:
              1px solid
              rgba(239,68,68,.20);

            border-radius: 8px;

            background:
              rgba(239,68,68,.07);

            color:
              #fecaca;

            font-size: 11px;

            line-height: 17px;

            animation:
              errorEnter
              .3s
              ease
              both;
          }


          .rm-error-icon {
            width: 15px;
            height: 15px;

            flex:
              0 0 15px;

            display: grid;

            place-items: center;

            margin-top: 1px;

            border-radius: 50%;

            background:
              rgba(239,68,68,.16);

            color:
              #f87171;

            font-size: 9px;

            font-weight: 800;
          }


          /* =====================================================
             FORM FIELDS
          ===================================================== */

          .rm-field {
            margin:
              0
              0
              13px;

            animation:
              fieldEnter
              .55s
              .50s
              cubic-bezier(.16,1,.3,1)
              both;
          }


          .rm-field:nth-child(2) {
            animation-delay:
              .57s;
          }


          .rm-field label {
            display: block;

            margin:
              0
              0
              7px
              1px;

            color:
              #cbd5e1;

            font-size: 11px;

            line-height: 16px;

            font-weight: 650;
          }


          .rm-input {
            position: relative;

            width: 100%;
          }


          .rm-input-icon {
            position: absolute;

            left: 13px;

            top: 50%;

            transform:
              translateY(-50%);

            color:
              #52627c;

            font-size: 11px;

            font-weight: 700;

            pointer-events: none;

            transition:
              color .22s ease,
              transform .22s ease;
          }


          .rm-password-icon {
            letter-spacing:
              -2px;
          }


          .rm-input input {
            width: 100%;

            height: 46px;

            box-sizing: border-box;

            padding:
              0
              13px
              0
              34px;

            border:
              1px solid
              #303b51;

            border-radius: 8px;

            outline: none;

            background:
              rgba(5,9,21,.84);

            color:
              #fff;

            font:
              500
              13px/1
              Inter,
              ui-sans-serif,
              system-ui,
              sans-serif;

            transition:
              border-color .25s ease,
              background .25s ease,
              box-shadow .25s ease,
              transform .25s ease;
          }


          .rm-input input::placeholder {
            color:
              #5f6c80;
          }


          .rm-input input:hover {
            border-color:
              #3a4861;
          }


          .rm-input input:focus {
            transform:
              translateY(-1px);

            border-color:
              rgba(59,130,246,.72);

            background:
              rgba(7,12,27,.98);

            box-shadow:
              0 0 0 3px
              rgba(59,130,246,.085),

              0 8px 22px
              rgba(0,0,0,.15);
          }


          .rm-input:focus-within
          .rm-input-icon {
            color:
              #60a5fa;

            transform:
              translateY(-50%)
              scale(1.05);
          }


          /* =====================================================
             SUBMIT BUTTON
          ===================================================== */

          .rm-submit {
            position: relative;

            overflow: hidden;

            width: 100%;

            height: 46px;

            margin:
              1px
              0
              0;

            display: flex;

            align-items: center;

            justify-content: center;

            gap: 8px;

            border: 0;

            border-radius: 8px;

            background:
              linear-gradient(
                135deg,
                #3b82f6,
                #6366f1 54%,
                #7c3aed
              );

            color:
              white;

            font:
              700
              13px/1
              Inter,
              ui-sans-serif,
              system-ui,
              sans-serif;

            cursor:
              pointer;

            box-shadow:
              0 10px 24px
              rgba(59,130,246,.18),

              inset 0 1px 0
              rgba(255,255,255,.18);

            animation:
              fieldEnter
              .55s
              .64s
              cubic-bezier(.16,1,.3,1)
              both;

            transition:
              transform .22s ease,
              filter .22s ease,
              box-shadow .22s ease;
          }


          .rm-submit:hover {
            transform:
              translateY(-3px)
              scale(1.005);

            filter:
              brightness(1.045);

            box-shadow:
              0 17px 34px
              rgba(59,130,246,.26),

              0 0 24px
              rgba(99,102,241,.10),

              inset 0 1px 0
              rgba(255,255,255,.21);
          }


          .rm-submit:active {
            transform:
              translateY(0)
              scale(.995);
          }


          .rm-submit:disabled {
            opacity:
              .68;

            cursor:
              wait;

            transform:
              none;
          }


          .rm-submit-arrow {
            font-size:
              17px;

            transition:
              transform .25s
              cubic-bezier(.16,1,.3,1);
          }


          .rm-submit:hover
          .rm-submit-arrow {
            transform:
              translateX(5px);
          }


          .rm-submit-shine {
            position: absolute;

            top: 0;
            bottom: 0;

            left: -60%;

            width: 28%;

            background:
              linear-gradient(
                90deg,
                transparent,
                rgba(255,255,255,.22),
                transparent
              );

            transform:
              skewX(-18deg);

            pointer-events:
              none;
          }


          .rm-submit:hover
          .rm-submit-shine {
            animation:
              buttonShine
              .8s
              ease
              forwards;
          }


          /* =====================================================
             DIVIDER
          ===================================================== */

          .rm-divider {
            display: flex;

            align-items: center;

            gap: 10px;

            margin:
              14px
              0;

            color:
              #59677d;

            animation:
              dividerEnter
              .55s
              .72s
              cubic-bezier(.16,1,.3,1)
              both;
          }


          .rm-divider span {
            flex: 1;

            height: 1px;

            background:
              rgba(255,255,255,.075);

            transition:
              background .3s ease;
          }


          .rm-login-card:hover
          .rm-divider span {
            background:
              rgba(96,165,250,.12);
          }


          .rm-divider small {
            font-size:
              9px;

            line-height:
              14px;

            font-weight:
              700;

            letter-spacing:
              .1em;

            white-space:
              nowrap;
          }


          /* =====================================================
             SOCIAL BUTTONS
          ===================================================== */

          .rm-social-grid {
            display:
              grid;

            grid-template-columns:
              1fr 1fr;

            gap:
              9px;
          }


          .rm-social {
            position: relative;

            height:
              43px;

            display:
              flex;

            align-items:
              center;

            justify-content:
              center;

            gap:
              8px;

            overflow:
              hidden;

            border:
              1px solid
              rgba(255,255,255,.08);

            border-radius:
              8px;

            background:
              rgba(18,24,39,.88);

            color:
              #dbe4f0;

            font:
              600
              12px/1
              Inter,
              ui-sans-serif,
              system-ui,
              sans-serif;

            cursor:
              pointer;

            animation:
              socialEnter
              .55s
              .79s
              cubic-bezier(.16,1,.3,1)
              both;

            transition:
              transform .22s ease,
              border-color .22s ease,
              background .22s ease,
              box-shadow .22s ease;
          }


          .rm-social:nth-child(2) {
            animation-delay:
              .85s;
          }


          .rm-social:hover {
            transform:
              translateY(-3px);

            border-color:
              rgba(139,92,246,.30);

            background:
              linear-gradient(
                145deg,
                rgba(20,28,48,.98),
                rgba(16,23,40,.98)
              );

            box-shadow:
              0 12px 25px
              rgba(0,0,0,.18),

              0 0 18px
              rgba(139,92,246,.045);
          }


          .rm-social:active {
            transform:
              translateY(0);
          }


          .rm-social:disabled {
            opacity:
              .6;

            cursor:
              wait;
          }


          /* =====================================================
             SECURITY
          ===================================================== */

          .rm-security {
            display:
              flex;

            align-items:
              center;

            justify-content:
              center;

            gap:
              6px;

            margin-top:
              8px;

            color:
              #64748b;

            font-size:
              10px;

            line-height:
              15px;

            animation:
              securityEnter
              .5s
              .91s
              cubic-bezier(.16,1,.3,1)
              both;
          }


          .rm-security-icon {
            color:
              #4ade80;

            font-size:
              11px;

            animation:
              securityPulse
              3s
              ease-in-out
              infinite;
          }


          /* =====================================================
             CREATE ACCOUNT
          ===================================================== */

          .rm-signup {
            display:
              flex;

            align-items:
              center;

            justify-content:
              center;

            flex-wrap:
              wrap;

            gap:
              5px;

            margin:
              13px
              0
              0;

            padding:
              0;

            color:
              #75839a;

            font-size:
              12px;

            line-height:
              18px;

            animation:
              signupEnter
              .65s
              1s
              cubic-bezier(.16,1,.3,1)
              both;
          }


          .rm-signup-text {
            color:
              #7f8da3;
          }


          /*
             Premium Create Account CTA
          */

          .rm-create-account {
            position:
              relative;

            display:
              inline-flex;

            align-items:
              center;

            gap:
              7px;

            margin-left:
              2px;

            padding:
              6px
              10px;

            overflow:
              hidden;

            border:
              1px solid
              rgba(139,92,246,.24);

            border-radius:
              7px;

            background:
              linear-gradient(
                135deg,
                rgba(124,58,237,.12),
                rgba(59,130,246,.055)
              );

            color:
              #c4b5fd !important;

            font-size:
              11px;

            font-weight:
              750;

            line-height:
              16px;

            text-decoration:
              none !important;

            box-shadow:
              inset 0 1px 0
              rgba(255,255,255,.045);

            animation:
              createAccountPulse
              4.5s
              2s
              ease-in-out
              infinite;

            transition:
              transform .25s ease,
              border-color .25s ease,
              background .25s ease,
              box-shadow .25s ease,
              color .25s ease;
          }


          .rm-create-account::before {
            content:
              "";

            position:
              absolute;

            inset:
              0;

            border-radius:
              inherit;

            background:
              radial-gradient(
                circle at 0% 50%,
                rgba(139,92,246,.20),
                transparent 62%
              );

            pointer-events:
              none;
          }


          .rm-create-account:hover {
            transform:
              translateY(-2px);

            border-color:
              rgba(167,139,250,.55);

            background:
              linear-gradient(
                135deg,
                rgba(124,58,237,.19),
                rgba(59,130,246,.09)
              );

            color:
              #ede9fe !important;

            box-shadow:
              0 9px 24px
              rgba(124,58,237,.18),

              0 0 20px
              rgba(139,92,246,.08),

              inset 0 1px 0
              rgba(255,255,255,.075);

            animation:
              none;
          }


          .rm-create-account:active {
            transform:
              translateY(0);
          }


          .rm-create-arrow {
            position:
              relative;

            z-index:
              2;

            display:
              inline-block;

            color:
              #a78bfa;

            font-size:
              14px;

            line-height:
              1;

            transition:
              transform .25s
              cubic-bezier(.16,1,.3,1),
              color .25s ease;
          }


          .rm-create-account:hover
          .rm-create-arrow {
            transform:
              translateX(4px);

            color:
              #ddd6fe;
          }


          .rm-create-account > span:first-child {
            position:
              relative;

            z-index:
              2;
          }


          .rm-create-shine {
            position:
              absolute;

            top:
              0;

            bottom:
              0;

            left:
              -70%;

            width:
              35%;

            background:
              linear-gradient(
                90deg,
                transparent,
                rgba(255,255,255,.20),
                transparent
              );

            transform:
              skewX(-20deg);

            pointer-events:
              none;
          }


          .rm-create-account:hover
          .rm-create-shine {
            animation:
              createShine
              .8s
              ease
              forwards;
          }


          /* =====================================================
             KEYFRAMES
          ===================================================== */

          @keyframes shellEnter {

            from {
              opacity:
                0;

              transform:
                translateY(10px);
            }

            to {
              opacity:
                1;

              transform:
                translateY(0);
            }

          }


          @keyframes brandEnter {

            from {
              opacity:
                0;

              transform:
                translateY(-12px);
            }

            to {
              opacity:
                1;

              transform:
                translateY(0);
            }

          }


          @keyframes logoEnter {

            from {
              opacity:
                0;

              transform:
                scale(.75)
                rotate(-8deg);
            }

            to {
              opacity:
                1;

              transform:
                scale(1)
                rotate(0);
            }

          }


          @keyframes logoShine {

            0% {
              left:
                -80px;
            }

            25%,
            100% {
              left:
                90px;
            }

          }


          @keyframes textReveal {

            from {
              opacity:
                0;

              transform:
                translateY(7px);
            }

            to {
              opacity:
                1;

              transform:
                translateY(0);
            }

          }


          @keyframes introEnter {

            from {
              opacity:
                0;

              transform:
                translateY(17px);
            }

            to {
              opacity:
                1;

              transform:
                translateY(0);
            }

          }


          @keyframes iconEnter {

            from {
              opacity:
                0;

              transform:
                translateY(8px)
                scale(.82);
            }

            to {
              opacity:
                1;

              transform:
                translateY(0)
                scale(1);
            }

          }


          @keyframes starPulse {

            0%,
            100% {
              opacity:
                .72;

              transform:
                scale(1)
                rotate(0);
            }

            50% {
              opacity:
                1;

              transform:
                scale(1.13)
                rotate(8deg);
            }

          }


          @keyframes headingEnter {

            from {
              opacity:
                0;

              transform:
                translateY(10px)
                scale(.985);
            }

            to {
              opacity:
                1;

              transform:
                translateY(0)
                scale(1);
            }

          }


          @keyframes cardEnter {

            from {
              opacity:
                0;

              transform:
                translateY(24px)
                scale(.975);
            }

            to {
              opacity:
                1;

              transform:
                translateY(0)
                scale(1);
            }

          }


          @keyframes highlightMove {

            0%,
            100% {
              opacity:
                .55;

              left:
                10%;

              right:
                10%;
            }

            50% {
              opacity:
                1;

              left:
                22%;

              right:
                22%;
            }

          }


          @keyframes fieldEnter {

            from {
              opacity:
                0;

              transform:
                translateY(9px);
            }

            to {
              opacity:
                1;

              transform:
                translateY(0);
            }

          }


          @keyframes buttonShine {

            from {
              left:
                -60%;
            }

            to {
              left:
                130%;
            }

          }


          @keyframes dividerEnter {

            from {
              opacity:
                0;

              transform:
                scaleX(.85);
            }

            to {
              opacity:
                1;

              transform:
                scaleX(1);
            }

          }


          @keyframes socialEnter {

            from {
              opacity:
                0;

              transform:
                translateY(8px);
            }

            to {
              opacity:
                1;

              transform:
                translateY(0);
            }

          }


          @keyframes securityEnter {

            from {
              opacity:
                0;
            }

            to {
              opacity:
                1;
            }

          }


          @keyframes securityPulse {

            0%,
            100% {
              opacity:
                .65;

              transform:
                scale(1);
            }

            50% {
              opacity:
                1;

              transform:
                scale(1.15);
            }

          }


          @keyframes signupEnter {

            from {
              opacity:
                0;

              transform:
                translateY(8px);
            }

            to {
              opacity:
                1;

              transform:
                translateY(0);
            }

          }


          @keyframes createAccountPulse {

            0%,
            86%,
            100% {
              box-shadow:
                inset 0 1px 0
                rgba(255,255,255,.045);
            }

            90% {
              box-shadow:
                0 0 18px
                rgba(139,92,246,.10),

                inset 0 1px 0
                rgba(255,255,255,.07);
            }

          }


          @keyframes createShine {

            from {
              left:
                -70%;
            }

            to {
              left:
                130%;
            }

          }


          @keyframes topGlow {

            0%,
            100% {
              opacity:
                .40;

              transform:
                translateX(-50%)
                translateY(0)
                scale(1);
            }

            50% {
              opacity:
                .72;

              transform:
                translateX(-50%)
                translateY(25px)
                scale(1.08);
            }

          }


          @keyframes leftGlow {

            0%,
            100% {
              opacity:
                .22;

              transform:
                translate(0,0)
                scale(1);
            }

            50% {
              opacity:
                .48;

              transform:
                translate(40px,-25px)
                scale(1.12);
            }

          }


          @keyframes rightGlow {

            0%,
            100% {
              opacity:
                .25;

              transform:
                translate(0,0)
                scale(1);
            }

            50% {
              opacity:
                .52;

              transform:
                translate(-40px,-25px)
                scale(1.12);
            }

          }


          @keyframes orbitOne {

            from {
              transform:
                translateX(-50%)
                rotate(0deg);
            }

            to {
              transform:
                translateX(-50%)
                rotate(360deg);
            }

          }


          @keyframes orbitTwo {

            from {
              transform:
                translateX(-50%)
                rotate(360deg);
            }

            to {
              transform:
                translateX(-50%)
                rotate(0deg);
            }

          }


          @keyframes floatDotOne {

            0%,
            100% {
              transform:
                translate(0,0);

              opacity:
                .15;
            }

            50% {
              transform:
                translate(30px,-35px);

              opacity:
                .55;
            }

          }


          @keyframes floatDotTwo {

            0%,
            100% {
              transform:
                translate(0,0);

              opacity:
                .15;
            }

            50% {
              transform:
                translate(-25px,30px);

              opacity:
                .50;
            }

          }


          @keyframes floatDotThree {

            0%,
            100% {
              transform:
                translate(0,0);

              opacity:
                .12;
            }

            50% {
              transform:
                translate(30px,-20px);

              opacity:
                .45;
            }

          }


          @keyframes errorEnter {

            from {
              opacity:
                0;

              transform:
                translateY(-5px);
            }

            to {
              opacity:
                1;

              transform:
                translateY(0);
            }

          }


          /* =====================================================
             MOBILE
          ===================================================== */

          @media (max-width: 520px) {

            .rm-login {
              padding:
                25px
                15px
                20px;
            }


            .rm-brand {
              margin-bottom:
                24px;
            }


            .rm-intro {
              margin-bottom:
                18px;
            }


            .rm-intro h1 {
              font-size:
                25px;

              line-height:
                32px;
            }


            .rm-intro p {
              font-size:
                12px;
            }


            .rm-login-card {
              padding:
                19px
                19px
                11px;
            }


            .rm-social-grid {
              grid-template-columns:
                1fr;
            }


            .rm-signup {
              flex-direction:
                column;

              gap:
                7px;
            }


            .rm-create-account {
              margin-left:
                0;
            }


            .rm-bg-orbit-one {
              width:
                460px;

              height:
                460px;

              top:
                -280px;
            }


            .rm-bg-orbit-two {
              width:
                620px;

              height:
                620px;

              top:
                -360px;
            }

          }


          /* =====================================================
             REDUCED MOTION
          ===================================================== */

          @media (prefers-reduced-motion: reduce) {

            .rm-login::before,
            .rm-login::after,
            .rm-login-shell::before,
            .rm-bg-glow,
            .rm-bg-orbit,
            .rm-floating-dot,
            .rm-brand,
            .rm-brand-logo,
            .rm-brand-name,
            .rm-brand-tagline,
            .rm-logo-shine,
            .rm-intro,
            .rm-intro-icon,
            .rm-intro-icon span,
            .rm-welcome,
            .rm-intro h1,
            .rm-intro p,
            .rm-login-card,
            .rm-card-highlight,
            .rm-field,
            .rm-submit,
            .rm-divider,
            .rm-social,
            .rm-security,
            .rm-security-icon,
            .rm-signup,
            .rm-create-account,
            .rm-error {
              animation:
                none !important;
            }


            .rm-brand-logo,
            .rm-login-card,
            .rm-submit,
            .rm-social,
            .rm-create-account,
            .rm-input input {
              transition:
                none !important;
            }

          }

        `}</style>

      </main>

    </PublicRoute>
  )
}