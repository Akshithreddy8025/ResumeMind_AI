const assert = require('node:assert/strict')
const { once } = require('node:events')
const test = require('node:test')

const { createApp, MAX_PDF_SIZE } = require('../app')

function createTestApp(overrides = {}) {
  const calls = { analysis: 0, optimized: 0 }

  const app = createApp({
    verifyIdToken: async (token) => {
      if (token !== 'valid-test-token') {
        throw Object.assign(new Error('invalid token'), { code: 'auth/invalid-id-token' })
      }
      return { uid: 'test-user' }
    },
    parsePdf: async () => ({ text: 'Candidate with JavaScript and React experience.' }),
    generateResumeFeedback: async () => {
      calls.analysis += 1
      return { atsScore: 82, summary: 'Analysis result' }
    },
    generateOptimizedResume: async () => {
      calls.optimized += 1
      return { resumeTitle: 'Optimized Resume' }
    },
    env: {
      CLIENT_ORIGINS: 'http://localhost:3000',
      AI_RATE_LIMIT_WINDOW_MS: '60000',
      AI_ANALYZE_RATE_LIMIT_MAX: '10',
      AI_RESUME_RATE_LIMIT_MAX: '5'
    },
    ...overrides
  })

  return { app, calls }
}

async function withServer(app, run) {
  const server = app.listen(0)
  await once(server, 'listening')
  const address = server.address()
  try {
    return await run(`http://127.0.0.1:${address.port}`)
  } finally {
    await new Promise((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve())
    })
  }
}

function pdfForm(fileBytes = Buffer.from('%PDF-1.7\nfake but signature-valid')) {
  const fields = fileBytes && typeof fileBytes === 'object' && !Buffer.isBuffer(fileBytes) ? fileBytes : null
  const bytes = fields ? Buffer.from('%PDF-1.7\nfake but signature-valid') : fileBytes
  const form = new FormData()
  form.append('resume', new Blob([bytes], { type: 'application/pdf' }), 'resume.pdf')
  form.append('company', 'Acme')
  form.append('role', 'Engineer')
  form.append('jobDescription', 'Build software')
  if (fields?.analysisDepth !== undefined) form.append('analysisDepth', String(fields.analysisDepth))
  return form
}

function bearer(token = 'valid-test-token') {
  return { Authorization: `Bearer ${token}` }
}

test('CORS accepts the configured production frontend origin', async () => {
  const { app } = createTestApp({
    env: {
      CLIENT_ORIGINS: 'http://localhost:3000,https://resumemindai-kappa.vercel.app',
      AI_RATE_LIMIT_WINDOW_MS: '60000',
      AI_ANALYZE_RATE_LIMIT_MAX: '10',
      AI_RESUME_RATE_LIMIT_MAX: '5'
    }
  })
  await withServer(app, async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/health`, {
      headers: { Origin: 'https://resumemindai-kappa.vercel.app' }
    })
    assert.equal(response.status, 200)
    assert.equal(response.headers.get('access-control-allow-origin'), 'https://resumemindai-kappa.vercel.app')
  })
})

test('protected AI endpoints reject requests without a token', async () => {
  const { app } = createTestApp()
  await withServer(app, async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/analyze`, { method: 'POST' })
    assert.equal(response.status, 401)

    const optimizedResponse = await fetch(`${baseUrl}/api/resume/generate-optimized`, {
      method: 'POST'
    })
    assert.equal(optimizedResponse.status, 401)
  })
})

test('invalid and expired Firebase tokens receive 401', async () => {
  const { app } = createTestApp()
  await withServer(app, async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/analyze`, {
      method: 'POST',
      headers: bearer('expired-or-invalid')
    })
    assert.equal(response.status, 401)
  })
})

test('Firebase verification logs sanitized error details and preserves the invalid-token response', async (t) => {
  const apiKey = `AIza${'A'.repeat(35)}`
  const cause = Object.assign(
    new Error(`service_account_json={"client_email":"private@example.com","private_key":"PRIVATE_SECRET"} api_key=${apiKey}`),
    { errno: 'ECONNRESET', syscall: 'connect' }
  )
  const verificationError = Object.assign(
    new Error(`Failed to verify do-not-log-this-token; private_key=PRIVATE_KEY_SECRET; ${apiKey}`),
    {
      name: 'FirebaseError',
      cause,
      httpResponse: {
        status: 503,
        headers: { authorization: 'do-not-log-this-header' },
        data: { private_key: 'do-not-log-this-body' }
      }
    }
  )
  const { app } = createTestApp({ verifyIdToken: async () => { throw verificationError } })
  const originalWarn = console.warn
  const warnings = []
  console.warn = (...args) => warnings.push(args)

  t.after(() => {
    console.warn = originalWarn
  })

  await withServer(app, async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/analyze`, {
      method: 'POST',
      headers: bearer('do-not-log-this-token')
    })
    assert.equal(response.status, 503)
    assert.deepEqual(warnings, [[
      'Firebase ID token verification failed',
      {
        stage: 'ID_TOKEN_VERIFICATION',
        error: {
          name: 'FirebaseError',
          code: 'UNKNOWN',
          message: `Failed to verify [REDACTED_TOKEN]; private_key=[REDACTED]; [REDACTED_API_KEY]`,
          httpStatus: 503,
          cause: {
            name: 'Error',
            code: 'UNKNOWN',
            message: 'service_account_json=[REDACTED] api_key=[REDACTED]',
            errno: 'ECONNRESET',
            syscall: 'connect'
          }
        },
        firebaseAdmin: {
          initialized: false,
          initializationState: 'not-initialized',
          projectId: null,
          serviceAccountProjectId: null,
          adminAppCount: 0
        }
      }
    ]])
    assert.doesNotMatch(
      JSON.stringify(warnings),
      /do-not-log-this-token|PRIVATE_KEY_SECRET|PRIVATE_SECRET|private@example.com|do-not-log-this-header|do-not-log-this-body|AIza/
    )
  })
})

test('Firebase initialization failures are logged with the initialization stage', async (t) => {
  const initializationError = Object.assign(
    new Error('Firebase Admin initialization failed'),
    {
      code: 'FIREBASE_ADMIN_INITIALIZATION_FAILED',
      firebaseFailureStage: 'ADMIN_INITIALIZATION'
    }
  )
  const { app } = createTestApp({
    verifyIdToken: async () => { throw initializationError }
  })
  const originalWarn = console.warn
  const warnings = []
  console.warn = (...args) => warnings.push(args)

  t.after(() => {
    console.warn = originalWarn
  })

  await withServer(app, async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/analyze`, {
      method: 'POST',
      headers: bearer()
    })
    assert.equal(response.status, 503)
    assert.equal(warnings[0][1].stage, 'ADMIN_INITIALIZATION')
  })
})

test('unexpected Firebase verification failures return 503 instead of an invalid-token response', async () => {
  const verificationError = Object.assign(new Error('credential provider failure'), {
    code: 'auth/internal-error'
  })
  const { app } = createTestApp({ verifyIdToken: async () => { throw verificationError } })
  await withServer(app, async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/analyze`, {
      method: 'POST',
      headers: bearer()
    })
    assert.equal(response.status, 503)
    assert.deepEqual(await response.json(), {
      success: false,
      message: 'Authentication service is temporarily unavailable.'
    })
  })
})

test('verified Firebase token reaches analysis and preserves response shape', async () => {
  const { app, calls } = createTestApp()
  await withServer(app, async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/analyze`, {
      method: 'POST',
      headers: bearer(),
      body: pdfForm()
    })
    const body = await response.json()
    assert.equal(response.status, 200, JSON.stringify(body))
    assert.deepEqual(body, {
      success: true,
      analysis: { atsScore: 82, summary: 'Analysis result' }
    })
    assert.equal(calls.analysis, 1)
  })
})

test('analysis rate limit returns 429 after the configured request count', async () => {
  const { app } = createTestApp({
    env: {
      CLIENT_ORIGINS: 'http://localhost:3000',
      AI_RATE_LIMIT_WINDOW_MS: '60000',
      AI_ANALYZE_RATE_LIMIT_MAX: '1',
      AI_RESUME_RATE_LIMIT_MAX: '1'
    }
  })
  await withServer(app, async (baseUrl) => {
    const first = await fetch(`${baseUrl}/api/analyze`, {
      method: 'POST',
      headers: bearer(),
      body: pdfForm()
    })
    assert.equal(first.status, 200)

    const second = await fetch(`${baseUrl}/api/analyze`, {
      method: 'POST',
      headers: bearer(),
      body: pdfForm()
    })
    assert.equal(second.status, 429)
    assert.ok(Number(second.headers.get('retry-after')) >= 1)
  })
})

test('optimized resume generation has its own rate limit', async () => {
  const { app } = createTestApp({
    env: {
      CLIENT_ORIGINS: 'http://localhost:3000',
      AI_RATE_LIMIT_WINDOW_MS: '60000',
      AI_ANALYZE_RATE_LIMIT_MAX: '10',
      AI_RESUME_RATE_LIMIT_MAX: '1'
    }
  })
  await withServer(app, async (baseUrl) => {
    const sendGeneration = () => fetch(`${baseUrl}/api/resume/generate-optimized`, {
      method: 'POST',
      headers: { ...bearer(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ userAnswers: {} })
    })
    assert.equal((await sendGeneration()).status, 200)
    assert.equal((await sendGeneration()).status, 429)
  })
})

test('Firebase Admin fails closed without project credentials', () => {
  const { getFirebaseAuth } = require('../services/firebaseAdmin')
  assert.throws(
    () => getFirebaseAuth({}),
    (error) => error.code === 'FIREBASE_ADMIN_NOT_CONFIGURED'
  )
})

test('invalid PDF signatures and oversized PDFs are safely rejected', async (t) => {
  await t.test('rejects a non-PDF payload', async () => {
    const { app } = createTestApp()
    await withServer(app, async (baseUrl) => {
      const response = await fetch(`${baseUrl}/api/analyze`, {
        method: 'POST',
        headers: bearer(),
        body: pdfForm(Buffer.from('not a pdf'))
      })
      assert.equal(response.status, 400)
      assert.match((await response.json()).message, /valid PDF/i)
    })
  })

  await t.test('rejects a file above five megabytes', async () => {
    const { app } = createTestApp()
    await withServer(app, async (baseUrl) => {
      const oversized = Buffer.alloc(MAX_PDF_SIZE + 1, 0x41)
      oversized.write('%PDF-1.7')
      const response = await fetch(`${baseUrl}/api/analyze`, {
        method: 'POST',
        headers: bearer(),
        body: pdfForm(oversized)
      })
      assert.equal(response.status, 413)
    })
  })
})

test('unreadable and empty-text PDFs are rejected without exposing parser errors', async (t) => {
  await t.test('parser failure', async () => {
    const { app } = createTestApp({
      parsePdf: async () => {
        throw new Error('private parser details')
      }
    })
    await withServer(app, async (baseUrl) => {
      const response = await fetch(`${baseUrl}/api/analyze`, {
        method: 'POST',
        headers: bearer(),
        body: pdfForm()
      })
      assert.equal(response.status, 400)
      assert.doesNotMatch(await response.text(), /private parser details/)
    })
  })

  await t.test('empty extracted text', async () => {
    const { app } = createTestApp({ parsePdf: async () => ({ text: '   ' }) })
    await withServer(app, async (baseUrl) => {
      const response = await fetch(`${baseUrl}/api/analyze`, {
        method: 'POST',
        headers: bearer(),
        body: pdfForm()
      })
      assert.equal(response.status, 422)
    })
  })
})

test('optimized resume request validation and success response shape', async (t) => {
  await t.test('rejects missing user answers', async () => {
    const { app } = createTestApp()
    await withServer(app, async (baseUrl) => {
      const response = await fetch(`${baseUrl}/api/resume/generate-optimized`, {
        method: 'POST',
        headers: { ...bearer(), 'Content-Type': 'application/json' },
        body: JSON.stringify({ targetRole: 'Engineer' })
      })
      assert.equal(response.status, 400)
    })
  })

  await t.test('rejects an oversized field before generation', async () => {
    const { app } = createTestApp()
    await withServer(app, async (baseUrl) => {
      const response = await fetch(`${baseUrl}/api/resume/generate-optimized`, {
        method: 'POST',
        headers: { ...bearer(), 'Content-Type': 'application/json' },
        body: JSON.stringify({ userAnswers: { notes: 'x'.repeat(5001) } })
      })
      assert.equal(response.status, 400)
    })
  })

  await t.test('rejects invalid resume tone values', async () => {
    const { app } = createTestApp()
    await withServer(app, async (baseUrl) => {
      const response = await fetch(`${baseUrl}/api/resume/generate-optimized`, {
        method: 'POST',
        headers: { ...bearer(), 'Content-Type': 'application/json' },
        body: JSON.stringify({ userAnswers: {}, resumeTone: 'Aggressive' })
      })
      assert.equal(response.status, 400)
    })
  })

  await t.test('propagates valid tone and rejects invalid analysis depth', async () => {
    let received
    const { app } = createTestApp({ generateOptimizedResume: async (input) => { received = input; return { resumeTitle: 'Optimized Resume' } } })
    await withServer(app, async (baseUrl) => {
      const response = await fetch(`${baseUrl}/api/resume/generate-optimized`, {
        method: 'POST',
        headers: { ...bearer(), 'Content-Type': 'application/json' },
        body: JSON.stringify({ userAnswers: {}, resumeTone: 'Technical', analysis: {} })
      })
      assert.equal(response.status, 200)
      assert.equal(received.resumeTone, 'Technical')

      const invalid = await fetch(`${baseUrl}/api/analyze`, {
        method: 'POST',
        headers: bearer(),
        body: pdfForm({ analysisDepth: 'Extreme' })
      })
      assert.equal(invalid.status, 400)
    })
  })

  await t.test('returns the established success envelope', async () => {
    const { app } = createTestApp()
    await withServer(app, async (baseUrl) => {
      const response = await fetch(`${baseUrl}/api/resume/generate-optimized`, {
        method: 'POST',
        headers: { ...bearer(), 'Content-Type': 'application/json' },
        body: JSON.stringify({
          oldResumeText: 'Existing resume',
          userAnswers: { selectedSkills: ['React'] },
          targetRole: 'Engineer',
          analysis: {}
        })
      })
      assert.equal(response.status, 200)
      assert.deepEqual(await response.json(), {
        success: true,
        data: { resumeTitle: 'Optimized Resume' }
      })
    })
  })
})

test('provider failures return safe errors without exposing provider details', async (t) => {
  await t.test('analysis provider', async () => {
    const { app } = createTestApp({
      generateResumeFeedback: async () => {
        throw new Error('provider-secret-response')
      }
    })
    await withServer(app, async (baseUrl) => {
      const response = await fetch(`${baseUrl}/api/analyze`, {
        method: 'POST',
        headers: bearer(),
        body: pdfForm()
      })
      assert.equal(response.status, 502)
      assert.doesNotMatch(await response.text(), /provider-secret-response/)
    })
  })

  await t.test('optimized resume provider', async () => {
    const { app } = createTestApp({
      generateOptimizedResume: async () => {
        throw new Error('provider-secret-response')
      }
    })
    await withServer(app, async (baseUrl) => {
      const response = await fetch(`${baseUrl}/api/resume/generate-optimized`, {
        method: 'POST',
        headers: { ...bearer(), 'Content-Type': 'application/json' },
        body: JSON.stringify({ userAnswers: {} })
      })
      assert.equal(response.status, 502)
      assert.doesNotMatch(await response.text(), /provider-secret-response/)
    })
  })
})
