function createFirebaseAuthMiddleware(verifyIdToken) {
  if (typeof verifyIdToken !== 'function') {
    throw new TypeError('verifyIdToken must be a function')
  }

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
      if (error?.code === 'FIREBASE_ADMIN_NOT_CONFIGURED') {
        return res.status(503).json({
          success: false,
          message: 'Authentication service is not configured.'
        })
      }

      return res.status(401).json({
        success: false,
        message: 'The Firebase ID token is invalid or expired.'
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
