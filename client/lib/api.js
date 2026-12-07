import axios from 'axios'
import { auth } from './firebase'

const isDevelopment = process.env.NODE_ENV === 'development'
const configuredApiUrl = isDevelopment
  ? process.env.NEXT_PUBLIC_API_URL?.trim()
  : null

export const API_BASE_URL = configuredApiUrl
  ? configuredApiUrl.replace(/\/+$/, '')
  : null

const API = axios.create({
  baseURL: API_BASE_URL || undefined
})

export function getApiUrl(path) {
  if (isDevelopment && !API_BASE_URL) {
    throw new Error(
      'NEXT_PUBLIC_API_URL is not configured. Set it to the local ResumeMind backend URL.'
    )
  }
  return path.startsWith('/') ? path : `/${path}`
}

export async function getFirebaseAuthorizationHeader() {
  await auth.authStateReady()
  const user = auth.currentUser
  if (!user) {
    throw new Error('Your session has expired. Please sign in again.')
  }

  const idToken = await user.getIdToken(true)
  return { Authorization: `Bearer ${idToken}` }
}

export default API