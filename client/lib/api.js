import axios from 'axios'
import { auth } from './firebase'

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || 'https://resumemind-ai.onrender.com'

const API = axios.create({
  baseURL: API_BASE_URL
})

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