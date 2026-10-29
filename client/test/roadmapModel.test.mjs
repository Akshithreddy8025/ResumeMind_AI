import test from 'node:test'
import assert from 'node:assert/strict'

import {
  buildSuggestedMilestones,
  canCompleteMilestone,
  clearRoadmapWorkspace,
  getNextRoadmapAction,
  initializeRoadmapWorkspace,
  mergeRecommendations,
  normalizeAnalysisRecords,
  normalizeRoadmapWorkspace,
  parseStoredJson,
  roadmapStorageKey,
  summarizeRoadmap
} from '../lib/roadmapModel.mjs'

test('malformed and outdated workspace data is rejected safely', () => {
  assert.equal(parseStoredJson('{broken', null), null)
  assert.equal(normalizeRoadmapWorkspace({ version: 0, uid: 'user-a' }, 'user-a'), null)
  assert.equal(normalizeRoadmapWorkspace({ version: 1, uid: 'user-a' }, 'user-b'), null)
  assert.deepEqual(
    normalizeRoadmapWorkspace({
      version: 1,
      uid: 'user-a',
      milestones: [null, { id: 'm1', title: 'Valid', tasks: [] }]
    }, 'user-a').milestones.map((milestone) => milestone.id),
    ['m1']
  )
})

test('roadmap storage and reset are scoped to only the selected account', () => {
  const values = new Map([
    ['resumemind_roadmap_user-a', 'account-a-data'],
    ['resumemind_roadmap_user-b', 'account-b-data'],
    ['resumemind_session', 'firebase-session']
  ])
  const storage = {
    removeItem(key) {
      values.delete(key)
    }
  }

  assert.equal(roadmapStorageKey('user-a'), 'resumemind_roadmap_user-a')
  assert.notEqual(roadmapStorageKey('user-a'), roadmapStorageKey('user-b'))
  assert.equal(roadmapStorageKey(' '), '')
  assert.equal(clearRoadmapWorkspace(storage, 'user-a'), true)
  assert.equal(values.has('resumemind_roadmap_user-a'), false)
  assert.equal(values.get('resumemind_roadmap_user-b'), 'account-b-data')
  assert.equal(values.get('resumemind_session'), 'firebase-session')
  assert.equal(clearRoadmapWorkspace(storage, ''), false)
})

test('analysis records are deduplicated and omit malformed entries', () => {
  const records = normalizeAnalysisRecords(
    { id: 'report-a', ownerUid: 'user-a', result: { missingSkills: ['SQL'] } },
    { role: 'Data Analyst' },
    [
      { id: 'report-a', ownerUid: 'user-a', result: { missingSkills: ['Python'] } },
      null,
      { id: 'broken', ownerUid: 'user-a', result: [] },
      { id: 'untagged', result: { missingSkills: ['Java'] } }
    ],
    [{ id: 'report-b', ownerUid: 'user-a', result: { missingSkills: ['Excel'] } }],
    'user-a'
  )

  assert.deepEqual(records.map((record) => record.id), ['report-a', 'report-b'])
  assert.equal(records[0].meta.role, 'Data Analyst')
  assert.deepEqual(records[0].result.missingSkills, ['SQL'])
})

test('roadmap analysis source records are isolated by explicit account ownership', () => {
  const records = normalizeAnalysisRecords(
    { id: 'latest-a', ownerUid: 'user-a', result: { missingSkills: ['SQL'] } },
    {},
    [
      { id: 'history-a', ownerUid: 'user-a', result: { missingSkills: ['Python'] } },
      { id: 'history-b', ownerUid: 'user-b', result: { missingSkills: ['Kubernetes'] } },
      { id: 'malformed-owner', ownerUid: { uid: 'user-b' }, result: { missingSkills: ['Secrets'] } },
      { id: 'empty-owner', ownerUid: '', result: { missingSkills: ['Legacy'] } },
      { id: 'legacy', result: { missingSkills: ['Finance'] } }
    ],
    [],
    'user-b'
  )

  assert.deepEqual(records.map((record) => record.id), ['history-b'])
  assert.deepEqual(records[0].result.missingSkills, ['Kubernetes'])
  assert.deepEqual(normalizeAnalysisRecords(null, null, [], [], ''), [])
})

test('recommendations use the selected role and actual skill gaps without fabricated resources', () => {
  const analysis = {
    missingSkills: ['SQL'],
    matchedSkills: ['Excel'],
    roadmap: [{ title: 'Advanced SQL', skills: ['SQL'], resources: [{ title: 'Saved guide', url: 'https://example.test/sql' }] }]
  }
  const first = buildSuggestedMilestones({ role: 'Data Analyst', analysis, analysisId: 'report-1' })
  const second = buildSuggestedMilestones({ role: 'Data Analyst', analysis, analysisId: 'report-1' })
  const skillMilestone = first.find((item) => item.stage === 'Core skills')

  assert.deepEqual(first.map((item) => item.id), second.map((item) => item.id))
  assert.deepEqual(first.map((item) => item.tasks.map((task) => task.id)),
    second.map((item) => item.tasks.map((task) => task.id)))
  assert.equal(skillMilestone.skills[0], 'SQL')
  assert.equal(skillMilestone.resources[0].title, 'Saved guide')
  assert.equal(first.find((item) => item.stage === 'Practical projects').resources.length, 0)
  assert.equal(first.every((item) => item.tasks.length > 0), true)
})

test('a milestone requires at least one valid task and every task completed', () => {
  assert.equal(canCompleteMilestone({ tasks: [] }), false)
  assert.equal(canCompleteMilestone({ tasks: [{ completed: true }, { completed: false }] }), false)
  assert.equal(canCompleteMilestone({ tasks: [{ completed: true }, { completed: true }] }), true)
  assert.equal(canCompleteMilestone({ tasks: [null] }), false)
  assert.equal(canCompleteMilestone(null), false)
})

test('refresh preserves started, completed, edited, and custom work while replacing untouched recommendations', () => {
  const generated = buildSuggestedMilestones({
    role: 'Data Analyst',
    analysis: { missingSkills: ['SQL'] },
    analysisId: 'report-1'
  })
  const changed = buildSuggestedMilestones({
    role: 'Data Analyst',
    analysis: { missingSkills: ['Python'] },
    analysisId: 'report-2'
  })
  const edited = {
    ...generated[0],
    status: 'in-progress',
    title: 'My adjusted foundations',
    objective: 'A customized objective',
    overrides: { title: true, objective: true },
    tasks: generated[0].tasks.map((task, index) => ({
      ...task,
      text: index === 0 ? 'My custom task' : task.text,
      completed: index === 0,
      edited: index === 0
    }))
  }
  const custom = { ...generated[0], id: 'custom-1', custom: true, title: 'Custom task' }
  const completed = {
    ...generated[1],
    status: 'completed',
    tasks: generated[1].tasks.map((task) => ({ ...task, completed: true }))
  }
  const untouched = { ...generated.at(-1), id: 'obsolete', status: 'upcoming' }

  const merged = mergeRecommendations([edited, custom, completed, untouched], changed, 'Data Analyst', 'report-2')

  assert.equal(merged.find((item) => item.id === edited.id).title, 'My adjusted foundations')
  assert.equal(merged.find((item) => item.id === edited.id).objective, 'A customized objective')
  assert.equal(merged.find((item) => item.id === edited.id).tasks[0].text, 'My custom task')
  assert.equal(merged.find((item) => item.id === edited.id).tasks[0].completed, true)
  assert.equal(merged.some((item) => item.id === custom.id), true)
  assert.equal(merged.find((item) => item.id === completed.id).status, 'completed')
  assert.equal(merged.find((item) => item.id === completed.id).tasks.every((task) => task.completed), true)
  assert.equal(merged.some((item) => item.id === 'obsolete'), false)
  assert.equal(merged.some((item) => item.stage === 'Core skills' && item.skills.includes('Python')), true)
})

test('progress and remaining effort use saved statuses and estimates only', () => {
  const summary = summarizeRoadmap([
    { status: 'completed', estimateHours: 4, tasks: [] },
    { status: 'in-progress', estimateHours: 8, tasks: [] },
    { status: 'upcoming', estimateHours: null, tasks: [] }
  ])
  const next = getNextRoadmapAction([
    { id: 'm1', title: 'First', status: 'completed', tasks: [] },
    { id: 'm2', title: 'Next', status: 'in-progress', tasks: [{ id: 't1', text: 'Practice', completed: false }] }
  ])

  assert.equal(summary.progress, 33)
  assert.equal(summary.completed, 1)
  assert.equal(summary.inProgress, 1)
  assert.equal(summary.upcoming, 1)
  assert.equal(summary.remainingHours, null)
  assert.equal(next.milestoneId, 'm2')
  assert.equal(next.text, 'Practice')
})

test('roadmap initialization resolves authenticated empty, existing, malformed, and switched-account states', () => {
  const empty = initializeRoadmapWorkspace({ uid: 'user-a', storedValue: null, sourceRecords: [] })
  assert.equal(empty.workspace.uid, 'user-a')
  assert.equal(empty.workspace.targetRole, '')
  assert.deepEqual(empty.workspace.milestones, [])

  const existing = initializeRoadmapWorkspace({
    uid: 'user-a',
    storedValue: {
      version: 1,
      uid: 'user-a',
      targetRole: 'Data Analyst',
      selectedAnalysisId: 'analysis-a',
      milestones: [{ id: 'm1', title: 'Existing milestone', status: 'completed', tasks: [{ id: 't1', text: 'Task', completed: true }] }]
    },
    sourceRecords: [{ id: 'analysis-a', ownerUid: 'user-a', result: { missingSkills: ['SQL'] } }]
  })
  assert.equal(existing.malformed, false)
  assert.equal(existing.workspace.milestones[0].title, 'Existing milestone')

  const malformed = initializeRoadmapWorkspace({ uid: 'user-a', storedValue: { version: 0 }, sourceRecords: [] })
  assert.equal(malformed.malformed, true)
  assert.equal(malformed.workspace.uid, 'user-a')
  assert.deepEqual(malformed.workspace.milestones, [])

  assert.equal(initializeRoadmapWorkspace({ uid: '', storedValue: null, sourceRecords: [] }).workspace, null)
  const accountB = initializeRoadmapWorkspace({ uid: 'user-b', storedValue: null, sourceRecords: [] })
  assert.equal(accountB.workspace.uid, 'user-b')
  assert.equal(accountB.workspace.targetRole, '')
})

test('malformed roadmap storage can recover after a retry with valid account data', () => {
  const first = initializeRoadmapWorkspace({ uid: 'user-a', storedValue: '{broken', sourceRecords: [] })
  assert.equal(first.malformed, true)
  assert.equal(first.workspace.uid, 'user-a')

  const retried = initializeRoadmapWorkspace({
    uid: 'user-a',
    storedValue: {
      version: 1,
      uid: 'user-a',
      targetRole: 'Software Engineer',
      milestones: []
    },
    sourceRecords: []
  })
  assert.equal(retried.malformed, false)
  assert.equal(retried.workspace.targetRole, 'Software Engineer')
})

test('checked tasks alone do not count as milestone progress until explicitly completed', () => {
  const milestones = [
    { status: 'upcoming', estimateHours: 2, tasks: [{ completed: true }] },
    { status: 'in-progress', estimateHours: 3, tasks: [{ completed: false }] }
  ]

  assert.equal(summarizeRoadmap(milestones).progress, 0)
  milestones[0].status = 'completed'
  assert.equal(summarizeRoadmap(milestones).progress, 50)
})
