function positiveInteger(value, fallback, name) {
  if (value === undefined || value === '') return fallback
  const parsed = Number(value)
  if (!Number.isSafeInteger(parsed) || parsed < 1) {
    throw new Error(`${name} must be a positive integer`)
  }
  return parsed
}

function createRateLimiter({ windowMs, maxRequests }) {
  const windows = new Map()

  return function rateLimitByUser(req, res, next) {
    const key = req.user?.uid
    if (!key) {
      return res.status(401).json({
        success: false,
        message: 'Authentication is required.'
      })
    }

    const now = Date.now()
    let entry = windows.get(key)
    if (!entry || entry.expiresAt <= now) {
      entry = { count: 0, expiresAt: now + windowMs }
      windows.set(key, entry)
    }

    entry.count += 1
    if (entry.count > maxRequests) {
      const retryAfterSeconds = Math.max(1, Math.ceil((entry.expiresAt - now) / 1000))
      res.set('Retry-After', String(retryAfterSeconds))
      return res.status(429).json({
        success: false,
        message: 'Too many requests. Please try again later.'
      })
    }

    if (windows.size > 10000) {
      for (const [userId, userEntry] of windows) {
        if (userEntry.expiresAt <= now) windows.delete(userId)
      }
    }

    return next()
  }
}

function createAiRateLimiters(env = process.env) {
  const windowMs = positiveInteger(
    env.AI_RATE_LIMIT_WINDOW_MS,
    60_000,
    'AI_RATE_LIMIT_WINDOW_MS'
  )

  return {
    analyze: createRateLimiter({
      windowMs,
      maxRequests: positiveInteger(
        env.AI_ANALYZE_RATE_LIMIT_MAX,
        10,
        'AI_ANALYZE_RATE_LIMIT_MAX'
      )
    }),
    generateOptimized: createRateLimiter({
      windowMs,
      maxRequests: positiveInteger(
        env.AI_RESUME_RATE_LIMIT_MAX,
        5,
        'AI_RESUME_RATE_LIMIT_MAX'
      )
    })
  }
}

module.exports = { createRateLimiter, createAiRateLimiters, positiveInteger }
