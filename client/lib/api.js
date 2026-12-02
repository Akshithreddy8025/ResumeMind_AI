import axios from 'axios'
import { auth } from './firebase'

const configuredApiUrl = process.env.NEXT_PUBLIC_API_URL?.trim()

export const API_BASE_URL = configuredApiUrl
  ? configuredApiUrl.replace(/\/+$/, '')
  : null

const API = axios.create({
  baseURL: API_BASE_URL
})

export function getApiUrl(path) {
  if (!API_BASE_URL) {
    throw new Error(
      'NEXT_PUBLIC_API_URL is not configured. Set it to the ResumeMind backend URL.'
    )
  }
  return `${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`
}

export async function getFirebaseAuthorizationHeader() {
  await auth.authStateReady()
  const user = auth.currentUser
  if (!user) {
    throw new Error('Your session has expired. Please sign in again.')
  }

  const idToken = await user.getIdToken()
  return { Authorization: `Bearer ${idToken}` }
}

export default API