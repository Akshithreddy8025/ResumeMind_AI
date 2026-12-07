const { getFirebaseAdminStatus } = require('../services/firebaseAdmin')

const SAFE_ERRNO_CODES = new Set([
  'CERT_HAS_EXPIRED',
  'DEPTH_ZERO_SELF_SIGNED_CERT',
  'EAI_AGAIN',
  'EAI_FAIL',
  'EAI_NONAME',
  'ECONNABORTED',
  'ECONNREFUSED',
  'ECONNRESET',
  'EHOSTUNREACH',
  'EINVAL',
  'ENETDOWN',
  'ENETUNREACH',
  'ENOTFOUND',
  'EPIPE',
  'ETIMEDOUT',
  'ERR_NETWORK',
  'ERR_TLS_CERT_ALTNAME_INVALID',
  'ERR_TLS_HANDSHAKE_TIMEOUT',
  'SELF_SIGNED_CERT_IN_CHAIN',
  'UNABLE_TO_VERIFY_LEAF_SIGNATURE'
])

const SAFE_SYSCALLS = new Set([
  'accept',
  'bind',
  'close',
  'connect',
  'getaddrinfo',
  'getpeername',
  'listen',
  'lookup',
  'open',
  'read',
  'recv',
  'request',
  'send',
  'setsockopt',
  'socket',
  'tls',
  'write'
])

const FAILURE_STAGES = new Set([
  'ADMIN_INITIALIZATION',
  'ID_TOKEN_VERIFICATION'
])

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

  function sanitizeErrorText(value, token) {
    let text = typeof value === 'string' ? value : ''
    if (token) {
      text = text.replace(new RegExp(token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g'), '[REDACTED_TOKEN]')
    }

    return text
      .replace(/-----BEGIN [^-]+-----[\s\S]*?-----END [^-]+-----/gi, '[REDACTED_PRIVATE_KEY]')
      .replace(/\bBearer\s+\S+/gi, 'Bearer [REDACTED]')
      .replace(/\b[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}\b/g, '[REDACTED_TOKEN]')
      .replace(/\{[^{}]*(?:"(?:private_key|client_email)"\s*:)[^{}]*\}/gi, '[REDACTED_SERVICE_ACCOUNT]')
      .replace(/\b(private[_ -]?key|client[_ -]?secret|access[_ -]?token|refresh[_ -]?token|id[_ -]?token|api[_ -]?key|secret|password|credential|service[_ -]?account(?:[_ -]?json)?)\b\s*[:=]\s*(?:"[^"]*"|'[^']*'|[^,\s;]+)/gi, '$1=[REDACTED]')
      .replace(/\bAIza[0-9A-Za-z_-]{35}\b/g, '[REDACTED_API_KEY]')
      .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[REDACTED_EMAIL]')
      .replace(/\b[A-Za-z0-9+/=_-]{100,}\b/g, '[REDACTED_VALUE]')
      .replace(/[\u0000-\u001f\u007f]/g, ' ')
      .slice(0, 500)
  }

  function getHttpStatus(error) {
    const candidates = [
      error?.status,
      error?.statusCode,
      error?.httpResponse?.status,
      error?.response?.status
    ]

    return candidates.find(
      (status) => Number.isInteger(status) && status >= 100 && status <= 599
    )
  }

  function getSafeErrno(error) {
    const errno = error?.errno
    if (Number.isInteger(errno) && Math.abs(errno) <= 100000) return errno
    if (typeof errno === 'string' && SAFE_ERRNO_CODES.has(errno)) return errno
    return undefined
  }

  function getSafeSyscall(error) {
    const syscall = error?.syscall
    return typeof syscall === 'string' && SAFE_SYSCALLS.has(syscall)
      ? syscall
      : undefined
  }

  function errorDetails(error, token, depth = 0) {
    if (!error || depth > 2) return undefined

    const name = typeof error.name === 'string'
      ? sanitizeErrorText(error.name, token).replace(/[^a-zA-Z0-9_.-]/g, '').slice(0, 80) || 'Error'
      : 'Error'
    const code = typeof error.code === 'string'
      ? sanitizeErrorText(error.code, token).replace(/[^a-zA-Z0-9/_-]/g, '').slice(0, 100)
      : 'UNKNOWN'
    const details = {
      name,
      code,
      message: sanitizeErrorText(error.message, token)
    }
    const httpStatus = getHttpStatus(error)
    const errno = getSafeErrno(error)
    const syscall = getSafeSyscall(error)
    if (httpStatus !== undefined) details.httpStatus = httpStatus
    if (errno !== undefined) details.errno = errno
    if (syscall !== undefined) details.syscall = syscall

    const cause = error.cause
    if (cause && cause !== error) {
      details.cause = errorDetails(cause, token, depth + 1)
    }
    return details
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
      const stage = FAILURE_STAGES.has(error?.firebaseFailureStage)
        ? error.firebaseFailureStage
        : 'ID_TOKEN_VERIFICATION'
      console.warn('Firebase ID token verification failed', {
        stage,
        error: errorDetails(error, match[1]),
        firebaseAdmin: getFirebaseAdminStatus()
      })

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
