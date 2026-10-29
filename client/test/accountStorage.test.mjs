import test from 'node:test'
import assert from 'node:assert/strict'

import { createAccountStorage } from '../lib/accountStorage.mjs'
import { normalizeWorkflowPreferences, DEFAULT_WORKFLOW_PREFERENCES } from '../lib/workflowPreferences.mjs'

function createMemoryStorage(initial = {}) {
  const values = new Map(Object.entries(initial))
  return {
    values,
    getItem(key) {
      return values.has(key) ? values.get(key) : null
    },
    setItem(key, value) {
      values.set(key, String(value))
    },
    removeItem(key) {
      values.delete(key)
    }
  }
}

test('accounts read and write separate values for the same private data key', () => {
  const storage = createMemoryStorage({
    resumemind_analysis_history: '[{"id":"legacy"}]'
  })
  let uid = 'user-a'
  const accountStorage = createAccountStorage(storage, () => uid)

  accountStorage.setItem('resumemind_analysis_history', '[{"id":"a"}]')
  uid = 'user-b'
  assert.equal(accountStorage.getItem('resumemind_analysis_history'), null)
  accountStorage.setItem('resumemind_analysis_history', '[{"id":"b"}]')
  assert.equal(accountStorage.getItem('resumemind_analysis_history'), '[{"id":"b"}]')

  uid = 'user-a'
  assert.equal(accountStorage.getItem('resumemind_analysis_history'), '[{"id":"a"}]')
  assert.equal(storage.getItem('resumemind_analysis_history'), '[{"id":"legacy"}]')
})

test('signed-out operations fail closed and leave legacy private data untouched', () => {
  const storage = createMemoryStorage({
    resumemind_saved_reports: '[{"id":"legacy"}]'
  })
  const accountStorage = createAccountStorage(storage, () => '')

  assert.equal(accountStorage.getItem('resumemind_saved_reports'), null)
  assert.throws(
    () => accountStorage.setItem('resumemind_saved_reports', '[]'),
    /signed-in account is required/
  )
  accountStorage.removeItem('resumemind_saved_reports')
  assert.equal(storage.getItem('resumemind_saved_reports'), '[{"id":"legacy"}]')
})

test('roadmap keys can only be accessed or deleted by the matching account', () => {
  const storage = createMemoryStorage({
    resumemind_roadmap_user_a: '{"uid":"user_a"}',
    resumemind_roadmap_user_b: '{"uid":"user_b"}'
  })
  let uid = 'user_a'
  const accountStorage = createAccountStorage(storage, () => uid)

  assert.equal(accountStorage.getItem('resumemind_roadmap_user_a'), '{"uid":"user_a"}')
  assert.equal(accountStorage.getItem('resumemind_roadmap_user_b'), null)
  accountStorage.removeItem('resumemind_roadmap_user_b')
  assert.equal(storage.getItem('resumemind_roadmap_user_b'), '{"uid":"user_b"}')
  accountStorage.removeItem('resumemind_roadmap_user_a')
  assert.equal(storage.getItem('resumemind_roadmap_user_a'), null)
})

test('storage follows auth transitions and malformed values are returned without attribution', () => {
  const storage = createMemoryStorage()
  let uid = 'user-a'
  const accountStorage = createAccountStorage(storage, () => uid)

  accountStorage.setItem('resumemind_latest_analysis', '{malformed')
  uid = 'user-b'
  assert.equal(accountStorage.getItem('resumemind_latest_analysis'), null)
  uid = ''
  assert.equal(accountStorage.getItem('resumemind_latest_analysis'), null)
  assert.equal([...storage.values.values()][0], '{malformed')
})

test('workflow preference defaults and invalid values are normalized safely', () => {
  assert.deepEqual(normalizeWorkflowPreferences(null), DEFAULT_WORKFLOW_PREFERENCES)
  assert.deepEqual(normalizeWorkflowPreferences({
    showAiSuggestions: false,
    includeSkillRoadmap: false,
    resumeTone: 'Unknown',
    analysisDepth: 'Extreme'
  }), {
    showAiSuggestions: false,
    includeSkillRoadmap: false,
    resumeTone: 'Professional',
    analysisDepth: 'Detailed'
  })
})

test('account-scoped preferences cannot cross account boundaries', () => {
  const storage = createMemoryStorage()
  let uid = 'user-a'
  const accountStorage = createAccountStorage(storage, () => uid)
  accountStorage.setItem('resumemind_settings', JSON.stringify({ showAiSuggestions: false, includeSkillRoadmap: false }))
  uid = 'user-b'
  assert.equal(accountStorage.getItem('resumemind_settings'), null)
  uid = 'user-a'
  const saved = JSON.parse(accountStorage.getItem('resumemind_settings'))
  assert.equal(normalizeWorkflowPreferences(saved).showAiSuggestions, false)
  assert.equal(normalizeWorkflowPreferences(saved).includeSkillRoadmap, false)
})

test('storage failures are not converted into successful writes', () => {
  const storage = {
    setItem() {
      throw new Error('quota exceeded')
    }
  }
  const accountStorage = createAccountStorage(storage, () => 'user-a')

  assert.throws(() => accountStorage.setItem('resumemind_created_resumes', '[]'), /quota exceeded/)
})
