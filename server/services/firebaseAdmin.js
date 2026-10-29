const fs = require('node:fs')
const admin = require('firebase-admin')

let firebaseAuth

function configurationError() {
  const error = new Error('Firebase Admin is not configured')
  error.code = 'FIREBASE_ADMIN_NOT_CONFIGURED'
  return error
}

function getFirebaseAuth(env = process.env) {
  if (firebaseAuth) return firebaseAuth

  const projectId = env.FIREBASE_PROJECT_ID || env.GOOGLE_CLOUD_PROJECT
  if (!projectId) throw configurationError()

  if (!admin.apps.length) {
    if (env.FIREBASE_SERVICE_ACCOUNT_JSON) {
      let serviceAccount
      try {
        serviceAccount = JSON.parse(env.FIREBASE_SERVICE_ACCOUNT_JSON)
      } catch {
        throw configurationError()
      }

      if (
        !serviceAccount.project_id ||
        !serviceAccount.client_email ||
        !serviceAccount.private_key ||
        serviceAccount.project_id !== projectId
      ) {
        throw configurationError()
      }

      admin.initializeApp({
        credential: admin.credential.cert(serviceAccount),
        projectId
      })
    } else if (env.GOOGLE_APPLICATION_CREDENTIALS) {
      if (!fs.existsSync(env.GOOGLE_APPLICATION_CREDENTIALS)) {
        throw configurationError()
      }

      admin.initializeApp({
        credential: admin.credential.applicationDefault(),
        projectId
      })
    } else if (
      env.K_SERVICE ||
      env.KUBERNETES_SERVICE_HOST ||
      env.GCE_METADATA_HOST ||
      env.GAE_ENV ||
      env.FUNCTION_TARGET
    ) {
      admin.initializeApp({
        credential: admin.credential.applicationDefault(),
        projectId
      })
    } else {
      throw configurationError()
    }
  }

  firebaseAuth = admin.auth()
  return firebaseAuth
}

async function verifyFirebaseIdToken(token) {
  const auth = getFirebaseAuth()
  return auth.verifyIdToken(token, true)
}

module.exports = { getFirebaseAuth, verifyFirebaseIdToken }
