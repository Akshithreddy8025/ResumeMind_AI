const assert = require('node:assert/strict')
const crypto = require('node:crypto')
const test = require('node:test')

const { createFirebaseAdmin } = require('../services/firebaseAdmin')

const projectId = 'ai-resume-6d715'

function createAdminSdk({ initializeError, decodedToken = { uid: 'verified-user' } } = {}) {
  const apps = []
  const calls = { initialize: [], verify: [], authApps: [] }
  const adminSdk = {
    apps,
    getApps() {
      return apps
    },
    credential: {
      cert(serviceAccount) {
        return { type: 'certificate', serviceAccount }
      },
      applicationDefault() {
        return { type: 'application-default' }
      }
    },
    initializeApp(options) {
      calls.initialize.push(options)
      if (initializeError) throw initializeError
      const app = { name: '[DEFAULT]', options }
      apps.push(app)
      return app
    },
    auth(app) {
      calls.authApps.push(app)
      return {
        async verifyIdToken(token, checkRevoked) {
          calls.verify.push({ token, checkRevoked })
          if (token !== 'valid-token') {
            throw Object.assign(new Error('Firebase ID token has invalid audience'), {
              code: 'auth/invalid-id-token'
            })
          }
          return decodedToken
        }
      }
    }
  }
  return { adminSdk, calls }
}

function serviceAccount(privateKey) {
  return JSON.stringify({
    project_id: projectId,
    client_email: 'firebase-admin@example.invalid',
    private_key: privateKey
  })
}

test('Firebase Admin reports missing project and credentials without initializing', () => {
  const { adminSdk } = createAdminSdk()
  const service = createFirebaseAdmin({ adminSdk })

  assert.throws(
    () => service.getFirebaseAuth({}),
    (error) => error.code === 'FIREBASE_ADMIN_NOT_CONFIGURED'
  )
  assert.deepEqual(service.getFirebaseAdminStatus(), {
    initialized: false,
    initializationState: 'failed',
    projectId: null,
    serviceAccountProjectId: null,
    adminAppCount: 0
  })
  assert.equal(adminSdk.apps.length, 0)
})

test('Firebase Admin rejects missing credentials when a project is configured', () => {
  const { adminSdk } = createAdminSdk()
  const service = createFirebaseAdmin({ adminSdk })

  assert.throws(
    () => service.getFirebaseAuth({ FIREBASE_PROJECT_ID: projectId }),
    (error) => error.code === 'FIREBASE_ADMIN_NOT_CONFIGURED'
  )
  assert.equal(adminSdk.apps.length, 0)
})

test('Firebase Admin rejects malformed service-account JSON', () => {
  const { adminSdk } = createAdminSdk()
  const service = createFirebaseAdmin({ adminSdk })

  assert.throws(
    () => service.getFirebaseAuth({
      FIREBASE_PROJECT_ID: projectId,
      FIREBASE_SERVICE_ACCOUNT_JSON: '{malformed'
    }),
    (error) => error.code === 'FIREBASE_SERVICE_ACCOUNT_JSON_INVALID'
  )
  assert.deepEqual(service.getFirebaseAdminStatus(), {
    initialized: false,
    initializationState: 'failed',
    projectId,
    serviceAccountProjectId: null,
    adminAppCount: 0
  })
  assert.equal(adminSdk.apps.length, 0)
})

test('Firebase Admin rejects invalid private-key configuration', () => {
  const { adminSdk } = createAdminSdk()
  const service = createFirebaseAdmin({ adminSdk })

  assert.throws(
    () => service.getFirebaseAuth({
      FIREBASE_PROJECT_ID: projectId,
      FIREBASE_SERVICE_ACCOUNT_JSON: serviceAccount('not a private key')
    }),
    (error) => error.code === 'FIREBASE_SERVICE_ACCOUNT_PRIVATE_KEY_INVALID'
  )
  assert.equal(adminSdk.apps.length, 0)
})

test('Firebase Admin normalizes escaped key newlines and verifies against the configured project', async () => {
  const { privateKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 1024 })
  const privateKeyPem = privateKey.export({ type: 'pkcs8', format: 'pem' })
  const { adminSdk, calls } = createAdminSdk()
  const service = createFirebaseAdmin({ adminSdk })

  const auth = service.getFirebaseAuth({
    FIREBASE_PROJECT_ID: projectId,
    FIREBASE_SERVICE_ACCOUNT_JSON: serviceAccount(privateKeyPem.replace(/\n/g, '\\n'))
  })

  assert.equal(calls.initialize.length, 1)
  assert.equal(calls.initialize[0].projectId, projectId)
  assert.equal(calls.initialize[0].credential.serviceAccount.private_key, privateKeyPem)
  assert.equal(calls.authApps[0], adminSdk.apps[0])
  assert.deepEqual(service.getFirebaseAdminStatus(), {
    initialized: true,
    initializationState: 'initialized',
    projectId,
    serviceAccountProjectId: projectId,
    adminAppCount: 1
  })
  assert.deepEqual(await service.verifyFirebaseIdToken('valid-token'), { uid: 'verified-user' })
  assert.deepEqual(calls.verify, [{ token: 'valid-token', checkRevoked: true }])
  assert.equal(auth, service.getFirebaseAuth())
})

test('Firebase Admin initialization failures are surfaced with the original cause', () => {
  const cause = new Error('SDK initialization failed')
  const { adminSdk } = createAdminSdk({ initializeError: cause })
  const service = createFirebaseAdmin({ adminSdk })

  assert.throws(
    () => service.getFirebaseAuth({
      FIREBASE_PROJECT_ID: projectId,
      FIREBASE_SERVICE_ACCOUNT_JSON: serviceAccount(
        crypto.generateKeyPairSync('rsa', { modulusLength: 1024 }).privateKey
          .export({ type: 'pkcs8', format: 'pem' })
      )
    }),
    (error) => error.code === 'FIREBASE_ADMIN_INITIALIZATION_FAILED' &&
      error.cause === cause &&
      error.firebaseFailureStage === 'ADMIN_INITIALIZATION'
  )
  assert.equal(service.getFirebaseAdminStatus().initialized, false)
  assert.equal(service.getFirebaseAdminStatus().initializationState, 'failed')
  assert.equal(service.getFirebaseAdminStatus().projectId, projectId)
})

test('Firebase Admin rejects a preinitialized app for another project', () => {
  const { adminSdk } = createAdminSdk()
  adminSdk.apps.push({ name: '[DEFAULT]', options: { projectId: 'other-project' } })
  const service = createFirebaseAdmin({ adminSdk })

  assert.throws(
    () => service.getFirebaseAuth({ FIREBASE_PROJECT_ID: projectId }),
    (error) => error.code === 'FIREBASE_PROJECT_ID_MISMATCH'
  )
  assert.equal(adminSdk.apps.length, 1)
})

test('Firebase Admin initializes only one default app when a named app already exists', () => {
  const { adminSdk, calls } = createAdminSdk()
  adminSdk.apps.push({ name: 'named-app', options: { projectId } })
  const service = createFirebaseAdmin({ adminSdk })
  const privateKey = crypto.generateKeyPairSync('rsa', { modulusLength: 1024 }).privateKey
    .export({ type: 'pkcs8', format: 'pem' })

  service.getFirebaseAuth({
    FIREBASE_PROJECT_ID: projectId,
    FIREBASE_SERVICE_ACCOUNT_JSON: serviceAccount(privateKey)
  })

  assert.equal(calls.initialize.length, 1)
  assert.equal(adminSdk.apps.length, 2)
  assert.equal(service.getFirebaseAdminStatus().adminAppCount, 2)
})

test('Firebase Admin rejects service-account project mismatch', () => {
  const { adminSdk } = createAdminSdk()
  const service = createFirebaseAdmin({ adminSdk })
  const mismatchedServiceAccount = JSON.stringify({
    project_id: 'other-project',
    client_email: 'firebase-admin@example.invalid',
    private_key: 'unused'
  })

  assert.throws(
    () => service.getFirebaseAuth({
      FIREBASE_PROJECT_ID: projectId,
      FIREBASE_SERVICE_ACCOUNT_JSON: mismatchedServiceAccount
    }),
    (error) => error.code === 'FIREBASE_SERVICE_ACCOUNT_INVALID'
  )
  assert.equal(service.getFirebaseAdminStatus().projectId, projectId)
  assert.equal(service.getFirebaseAdminStatus().serviceAccountProjectId, 'other-project')
})

test('Firebase Admin rejects invalid ID tokens and accepts verified tokens only', async () => {
  const { privateKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 1024 })
  const { adminSdk } = createAdminSdk()
  const service = createFirebaseAdmin({ adminSdk })
  service.getFirebaseAuth({
    FIREBASE_PROJECT_ID: projectId,
    FIREBASE_SERVICE_ACCOUNT_JSON: serviceAccount(
      privateKey.export({ type: 'pkcs8', format: 'pem' })
    )
  })

  await assert.rejects(
    service.verifyFirebaseIdToken('invalid-token'),
    (error) => error.code === 'auth/invalid-id-token' &&
      error.firebaseFailureStage === 'ID_TOKEN_VERIFICATION'
  )
  assert.deepEqual(await service.verifyFirebaseIdToken('valid-token'), { uid: 'verified-user' })
})
