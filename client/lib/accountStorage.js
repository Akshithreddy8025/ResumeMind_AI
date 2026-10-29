import { auth } from './firebase'
import { createAccountStorage } from './accountStorage.mjs'

const browserStorage = {
  getItem(key) {
    return globalThis.localStorage?.getItem(key) ?? null
  },
  setItem(key, value) {
    if (!globalThis.localStorage) throw new Error('Browser storage is unavailable.')
    globalThis.localStorage.setItem(key, value)
  },
  removeItem(key) {
    globalThis.localStorage?.removeItem(key)
  }
}

export const accountStorage = createAccountStorage(
  browserStorage,
  () => auth.currentUser?.uid || ''
)
