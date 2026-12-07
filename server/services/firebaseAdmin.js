const crypto = require('node:crypto')
const fs = require('node:fs')
const {
  applicationDefault,
  cert,
  getApps,
  initializeApp
} = require('firebase-admin/app')
const { getAuth } = require('firebase-admin/auth')

const adminSdk = {
  credential: { applicationDefault, cert },
  getApps,
  initializeApp,
  auth: getAuth
}

function configurationError(code, message, cause) {
  const error = new Error(message, cause ? { cause } : undefined)
  error.code = code
  return error
}

function markFailureStage(error, stage) {
  if (error && (typeof error === 'object' || typeof error === 'function')) {
    try {
      Object.defineProperty(error, 'firebaseFailureStage', {
        configurable: true,
        value: stage
      })
      return error
    } catch {}
  }

  const wrappedError = new Error(
    typeof error?.message === 'string' ? error.message : 'Firebase authentication failed',
    { cause: error }
  )
  if (typeof error?.name === 'string') wrappedError.name = error.name
  if (error && typeof error.code !== 'undefined') wrappedError.code = error.code
  Object.defineProperty(wrappedError, 'firebaseFailureStage', { value: stage })
  return wrappedError
}

function createFirebaseAdmin({ adminSdk: sdk = adminSdk, existsSync = fs.existsSync } = {}) {
  let firebaseAuth
  let initializationState = 'not-initialized'
  let configuredProjectId
  let serviceAccountProjectId

  function getFirebaseAuth(env = process.env) {
    if (firebaseAuth) return firebaseAuth

    try {
      const projectId = env.FIREBASE_PROJECT_ID || env.GOOGLE_CLOUD_PROJECT
      configuredProjectId = projectId || null
      if (!projectId) {
        throw configurationError(
          'FIREBASE_ADMIN_NOT_CONFIGURED',
          'Firebase Admin project ID is not configured'
        )
      }

      const apps = sdk.getApps()
      const defaultApp = apps.find((app) => app.name === '[DEFAULT]')
      let firebaseApp = defaultApp
      if (defaultApp) {
        if (defaultApp.options.projectId !== projectId) {
          throw configurationError(
            'FIREBASE_PROJECT_ID_MISMATCH',
            'The initialized Firebase Admin app does not match the configured project'
          )
        }
      } else if (env.FIREBASE_SERVICE_ACCOUNT_JSON) {
        let serviceAccount
        try {
          serviceAccount = JSON.parse(env.FIREBASE_SERVICE_ACCOUNT_JSON)
        } catch (error) {
          throw configurationError(
            'FIREBASE_SERVICE_ACCOUNT_JSON_INVALID',
            'Firebase service-account JSON is malformed',
            error
          )
        }
        serviceAccountProjectId = serviceAccount.project_id || null

        if (
          typeof serviceAccount.project_id !== 'string' ||
          typeof serviceAccount.client_email !== 'string' ||
          typeof serviceAccount.private_key !== 'string' ||
          serviceAccount.project_id !== projectId
        ) {
          throw configurationError(
            'FIREBASE_SERVICE_ACCOUNT_INVALID',
            'Firebase service-account configuration is incomplete or uses a different project'
          )
        }

        const privateKey = serviceAccount.private_key.replace(/\\n/g, '\n')
        let keyObject
        try {
          keyObject = crypto.createPrivateKey(privateKey)
        } catch (error) {
          throw configurationError(
            'FIREBASE_SERVICE_ACCOUNT_PRIVATE_KEY_INVALID',
            'Firebase service-account private key is invalid',
            error
          )
        }

        if (keyObject.asymmetricKeyType !== 'rsa') {
          throw configurationError(
            'FIREBASE_SERVICE_ACCOUNT_PRIVATE_KEY_INVALID',
            'Firebase service-account private key must be RSA'
          )
        }

        firebaseApp = sdk.initializeApp({
          credential: sdk.credential.cert({
            ...serviceAccount,
            private_key: privateKey
          }),
          projectId
        })
      } else if (env.GOOGLE_APPLICATION_CREDENTIALS) {
        if (!existsSync(env.GOOGLE_APPLICATION_CREDENTIALS)) {
          throw configurationError(
            'FIREBASE_ADMIN_NOT_CONFIGURED',
            'Firebase application credential file does not exist'
          )
        }

        firebaseApp = sdk.initializeApp({
          credential: sdk.credential.applicationDefault(),
          projectId
        })
      } else if (
        env.K_SERVICE ||
        env.KUBERNETES_SERVICE_HOST ||
        env.GCE_METADATA_HOST ||
        env.GAE_ENV ||
        env.FUNCTION_TARGET
      ) {
        firebaseApp = sdk.initializeApp({
          credential: sdk.credential.applicationDefault(),
          projectId
        })
      } else {
        throw configurationError(
          'FIREBASE_ADMIN_NOT_CONFIGURED',
          'Firebase Admin credentials are not configured'
        )
      }

      firebaseAuth = sdk.auth(firebaseApp)
      initializationState = 'initialized'
      return firebaseAuth
    } catch (error) {
      initializationState = 'failed'
      if (error?.code) {
        throw markFailureStage(error, 'ADMIN_INITIALIZATION')
      }
      throw markFailureStage(
        configurationError(
          'FIREBASE_ADMIN_INITIALIZATION_FAILED',
          'Firebase Admin initialization failed',
          error
        ),
        'ADMIN_INITIALIZATION'
      )
    }
  }

  async function verifyFirebaseIdToken(token) {
    const auth = getFirebaseAuth()
    try {
      return await auth.verifyIdToken(token, true)
    } catch (error) {
      throw markFailureStage(error, 'ID_TOKEN_VERIFICATION')
    }
  }

  function getFirebaseAdminStatus() {
    return {
      initialized: initializationState === 'initialized',
      initializationState,
      projectId: configuredProjectId || null,
      serviceAccountProjectId: serviceAccountProjectId || null,
      adminAppCount: sdk.getApps().length
    }
  }

  return { getFirebaseAuth, verifyFirebaseIdToken, getFirebaseAdminStatus }
}

const firebaseAdmin = createFirebaseAdmin()

module.exports = {
  ...firebaseAdmin,
  createFirebaseAdmin
}
