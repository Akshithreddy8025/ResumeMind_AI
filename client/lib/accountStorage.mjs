const ACCOUNT_KEY_PREFIX = 'resumemind_account_'
const ROADMAP_KEY_PREFIX = 'resumemind_roadmap_'

function getScopedKey(uid, key) {
  if (typeof uid !== 'string' || !uid.trim() ||
    typeof key !== 'string' || !/^resumemind_[a-z0-9_]+$/i.test(key)) {
    return null
  }

  if (key.startsWith(ROADMAP_KEY_PREFIX)) {
    return key === `${ROADMAP_KEY_PREFIX}${uid}` ? key : null
  }

  return `${ACCOUNT_KEY_PREFIX}${encodeURIComponent(uid)}_${key}`
}

export function createAccountStorage(storage, getUid) {
  const resolveKey = (key) => getScopedKey(getUid(), key)

  return {
    getItem(key) {
      const scopedKey = resolveKey(key)
      return scopedKey ? storage?.getItem(scopedKey) ?? null : null
    },
    setItem(key, value) {
      const scopedKey = resolveKey(key)
      if (!scopedKey) {
        throw new Error('A signed-in account is required to save private workspace data.')
      }
      if (!storage) {
        throw new Error('Browser storage is unavailable.')
      }
      storage.setItem(scopedKey, String(value))
    },
    removeItem(key) {
      const scopedKey = resolveKey(key)
      if (scopedKey) storage?.removeItem(scopedKey)
    }
  }
}
