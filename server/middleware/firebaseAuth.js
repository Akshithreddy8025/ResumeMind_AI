function createFirebaseAuthMiddleware(verifyIdToken) {
  if (typeof verifyIdToken !== 'function') {
    throw new TypeError('verifyIdToken must be a function')
  }

  const invalidTokenCodes = new Set([
    'auth/argument-error',
    'auth/id-token-expired',
    'auth/id-token-revoked',
    'auth/invalid-id-token',
    'auth/tenant-id-mismatch',
    'auth/user-disabled'
  ])

  return async function firebaseAuthMiddleware(req, res, next) {
    const authorization = req.get('authorization') || ''
    const match = authorization.match(/^Bearer ([^\s]+)$/i)

    if (!match) {
      return res.status(401).json({
        success: false,
        message: 'A valid Firebase ID token is required.'
      })
    }

    let decodedToken
    try {
      decodedToken = await verifyIdToken(match[1])
    } catch (error) {
      const code = typeof error?.code === 'string'
        ? error.code.replace(/[^a-zA-Z0-9/_-]/g, '').slice(0, 100)
        : 'UNKNOWN'
      console.warn('Firebase ID token verification failed', { code })

      if (error?.code === 'FIREBASE_ADMIN_NOT_CONFIGURED') {
        return res.status(503).json({
          success: false,
          message: 'Authentication service is not configured.'
        })
      }

      if (invalidTokenCodes.has(error?.code)) {
        return res.status(401).json({
          success: false,
          message: 'The Firebase ID token is invalid or expired.'
        })
      }

      return res.status(503).json({
        success: false,
        message: 'Authentication service is temporarily unavailable.'
      })
    }

    if (!decodedToken?.uid) {
      return res.status(401).json({
        success: false,
        message: 'The Firebase ID token is invalid or expired.'
      })
    }

    req.auth = decodedToken
    req.user = { uid: decodedToken.uid }
    return next()
  }
}

module.exports = { createFirebaseAuthMiddleware }
