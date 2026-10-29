export const ROADMAP_STORAGE_VERSION = 1

export const ROADMAP_STAGES = [
  'Fundamentals',
  'Core skills',
  'Practical projects',
  'Placement readiness'
]

export function roadmapStorageKey(uid) {
  const accountId = text(uid)
  return accountId ? `resumemind_roadmap_${accountId}` : ''
}

export function clearRoadmapWorkspace(storage, uid) {
  const key = roadmapStorageKey(uid)
  if (!key) return false
  storage.removeItem(key)
  return true
}

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function hash(value) {
  let result = 2166136261
  for (let index = 0; index < value.length; index += 1) {
    result ^= value.charCodeAt(index)
    result = Math.imul(result, 16777619)
  }
  return (result >>> 0).toString(36)
}

function text(value) {
  return typeof value === 'string' ? value.trim() : ''
}

function listFrom(value) {
  if (Array.isArray(value)) {
    return value
      .map((item) => {
        if (typeof item === 'string') return item.trim()
        if (!isRecord(item)) return ''
        return text(item.name || item.skill || item.keyword || item.title)
      })
      .filter(Boolean)
  }

  if (typeof value === 'string') {
    return value.split(',').map((item) => item.trim()).filter(Boolean)
  }

  return []
}

export function parseStoredJson(raw, fallback = null) {
  if (typeof raw !== 'string' || raw.length === 0) return fallback
  try {
    return JSON.parse(raw)
  } catch {
    return fallback
  }
}

export function normalizeAnalysisRecords(latest, latestMeta, history, savedReports, ownerUid) {
  const uid = text(ownerUid)
  if (!uid) return []

  const candidates = []
  if (isRecord(latest)) {
    candidates.push({
      ...latest,
      id: text(latest.id) || 'latest-analysis',
      meta: isRecord(latestMeta) ? latestMeta : isRecord(latest.meta) ? latest.meta : {}
    })
  }
  if (Array.isArray(history)) candidates.push(...history)
  if (Array.isArray(savedReports)) candidates.push(...savedReports)

  const records = []
  const seen = new Set()
  for (const candidate of candidates) {
    if (!isRecord(candidate)) continue
    const id = text(candidate.id)
    const hasWrappedResult = Object.hasOwn(candidate, 'result')
    if (hasWrappedResult && !isRecord(candidate.result)) continue
    const result = hasWrappedResult ? candidate.result : candidate
    if (!id || candidate.ownerUid !== uid || seen.has(id) || !isRecord(result)) continue
    seen.add(id)
    records.push({
      ...candidate,
      id,
      ownerUid: uid,
      result,
      meta: isRecord(candidate.meta) ? candidate.meta : {}
    })
  }
  return records
}

export function getAnalysisSkills(result) {
  if (!isRecord(result)) return { gaps: [], matched: [] }
  const gaps = listFrom(
    result.missingSkills || result.skillGaps || result.requiredMissingSkills
  )
  const matched = listFrom(
    result.matchedSkills || result.detectedSkills || result.skills || result.presentSkills
  )
  return {
    gaps: [...new Map(gaps.map((skill) => [skill.toLowerCase(), skill])).values()],
    matched: [...new Map(matched.map((skill) => [skill.toLowerCase(), skill])).values()]
  }
}

function getResourceLinks(result, skill) {
  const roadmap = [
    result?.roadmap,
    result?.careerRoadmap,
    result?.learningRoadmap,
    result?.roleRoadmap
  ].find(Array.isArray) || []
  const skillKey = skill.toLowerCase()
  const links = []

  for (const item of roadmap) {
    if (!isRecord(item)) continue
    const itemSkills = listFrom(item.skills || item.skill || item.skillsToLearn)
    const relevant = itemSkills.some((value) => value.toLowerCase() === skillKey) ||
      text(item.title || item.name || item.step).toLowerCase().includes(skillKey)
    if (!relevant) continue

    const resources = item.resources || item.recommendedResources
    if (!Array.isArray(resources)) continue
    for (const resource of resources) {
      if (typeof resource === 'string' && resource.trim()) {
        links.push({ title: resource.trim(), url: '' })
      } else if (isRecord(resource)) {
        links.push({
          title: text(resource.title || resource.name || resource.label || resource.url),
          url: text(resource.url || resource.href)
        })
      }
    }
  }

  const seen = new Set()
  return links.filter((resource) => {
    if (!resource.title) return false
    const key = `${resource.title.toLowerCase()}|${resource.url}`
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

function createMilestone(role, stage, key, title, objective, tasks, skills, estimateHours, resources = []) {
  const id = `suggested-${hash(`${role.toLowerCase()}|${stage}|${key.toLowerCase()}`)}`
  return {
    id,
    stage,
    title,
    objective,
    tasks: tasks.map((task) => ({
      id: `task-${hash(`${id}|${task.toLowerCase()}`)}`,
      text: task,
      completed: false,
      edited: false
    })),
    skills,
    estimateHours,
    resources,
    status: 'upcoming',
    custom: false,
    sourceRole: role,
    sourceAnalysisId: '',
    overrides: {}
  }
}

export function buildSuggestedMilestones({ role: rawRole, analysis, analysisId = '' }) {
  const role = text(rawRole)
  if (!role) return []

  const result = isRecord(analysis) ? analysis : {}
  const { gaps, matched } = getAnalysisSkills(result)
  const milestones = [
    createMilestone(
      role,
      'Fundamentals',
      'role-foundations',
      `Map the fundamentals of ${role}`,
      `Turn the target role into a short, practical list of responsibilities and expectations.`,
      [
        `List three responsibilities common to a ${role} role.`,
        'Compare those responsibilities with your current experience.',
        'Choose one area to focus on first.'
      ],
      matched.slice(0, 5),
      4
    )
  ]

  if (gaps.length > 0) {
    for (const skill of gaps) {
      milestones.push(
        createMilestone(
          role,
          'Core skills',
          `skill-${skill}`,
          `Build capability in ${skill}`,
          `Address the ${skill} gap identified in your saved analysis for ${role}.`,
          [
            `Choose a learning resource for ${skill} that fits your current level.`,
            `Complete a focused practice exercise using ${skill}.`,
            `Record evidence of what you learned about ${skill}.`
          ],
          [skill],
          8,
          getResourceLinks(result, skill)
        )
      )
    }
  } else {
    const focusSkills = matched.slice(0, 5)
    milestones.push(
      createMilestone(
        role,
        'Core skills',
        'core-skills-review',
        'Review the skills in your analysis',
        focusSkills.length
          ? 'Choose a skill already present in your analysis and deepen it with a practical exercise.'
          : `Use a role description to identify the core skills to develop for ${role}.`,
        focusSkills.length
          ? [`Select one of your identified skills: ${focusSkills[0]}.`, 'Complete a focused practice exercise.', 'Write down evidence of the result.']
          : ['Review a real job description for the target role.', 'List the skills the description explicitly requires.', 'Choose one skill to develop first.'],
        focusSkills,
        8
      )
    )
  }

  const projectSkills = gaps.length ? gaps.slice(0, 5) : matched.slice(0, 5)
  milestones.push(
    createMilestone(
      role,
      'Practical projects',
      'role-project',
      `Build evidence for ${role}`,
      'Create or improve a practical example that demonstrates skills relevant to the target role.',
      [
        'Choose a small project or work sample relevant to the target role.',
        'Apply at least one focus skill and document your contribution.',
        'Summarize the result and any measurable outcome.'
      ],
      projectSkills,
      12
    ),
    createMilestone(
      role,
      'Placement readiness',
      'application-readiness',
      `Prepare for ${role} applications`,
      'Use your own experience and saved analysis to prepare role-specific application materials.',
      [
        'Review a saved resume against the target role.',
        'Prepare concise examples from your own projects or experience.',
        'Identify one next application or interview-preparation action.'
      ],
      matched.slice(0, 5),
      4
    )
  )

  return milestones.map((milestone) => ({
    ...milestone,
    sourceAnalysisId: analysisId
  }))
}

function normalizeTask(task, milestoneId, index) {
  if (typeof task === 'string') {
    const taskText = text(task)
    if (!taskText) return null
    return {
      id: `task-${hash(`${milestoneId}|${taskText.toLowerCase()}`)}`,
      text: taskText,
      completed: false,
      edited: false
    }
  }
  if (!isRecord(task)) return null
  const taskText = text(task.text || task.title || task.label)
  if (!taskText) return null
  return {
    id: text(task.id) || `task-${hash(`${milestoneId}|${index}|${taskText.toLowerCase()}`)}`,
    text: taskText,
    completed: task.completed === true,
    edited: task.edited === true
  }
}

export function normalizeMilestone(value) {
  if (!isRecord(value)) return null
  const id = text(value.id)
  const title = text(value.title)
  if (!id || !title) return null

  const tasks = Array.isArray(value.tasks)
    ? value.tasks.map((task, index) => normalizeTask(task, id, index)).filter(Boolean)
    : []
  const status = ['upcoming', 'in-progress', 'completed'].includes(value.status)
    ? value.status
    : 'upcoming'
  const estimate = Number(value.estimateHours)
  const skills = listFrom(value.skills)

  return {
    id,
    stage: text(value.stage) || 'Custom',
    title,
    objective: text(value.objective || value.description),
    tasks,
    skills,
    estimateHours: Number.isFinite(estimate) && estimate > 0 ? estimate : null,
    resources: Array.isArray(value.resources) ? value.resources.filter(isRecord) : [],
    status,
    custom: value.custom === true,
    sourceRole: text(value.sourceRole),
    sourceAnalysisId: text(value.sourceAnalysisId),
    preservedWork: value.preservedWork === true,
    overrides: isRecord(value.overrides) ? value.overrides : {}
  }
}

export function normalizeRoadmapWorkspace(value, uid) {
  if (!isRecord(value) || value.version !== ROADMAP_STORAGE_VERSION || value.uid !== uid) {
    return null
  }

  return {
    version: ROADMAP_STORAGE_VERSION,
    uid,
    targetRole: text(value.targetRole),
    selectedAnalysisId: text(value.selectedAnalysisId),
    milestones: Array.isArray(value.milestones)
      ? value.milestones.map(normalizeMilestone).filter(Boolean)
      : [],
    updatedAt: text(value.updatedAt)
  }
}

export function initializeRoadmapWorkspace({ uid = '', storedValue = null, sourceRecords = [] } = {}) {
  const accountId = text(uid)
  if (!accountId) return { workspace: null, malformed: false, records: [] }

  const records = Array.isArray(sourceRecords) ? sourceRecords : []
  const savedWorkspace = normalizeRoadmapWorkspace(storedValue, accountId)
  const malformed = storedValue !== null && !savedWorkspace
  const latest = records[0] || null
  const getRole = (record) => {
    const result = isRecord(record?.result) ? record.result : {}
    const meta = isRecord(record?.meta) ? record.meta : {}
    return [meta.role, result.targetRole, result.role, result.selectedRole]
      .find((value) => typeof value === 'string' && value.trim())?.trim() || ''
  }
  const savedSourceExists = records.some((record) => record.id === savedWorkspace?.selectedAnalysisId)
  const selectedRecord = savedSourceExists
    ? records.find((record) => record.id === savedWorkspace.selectedAnalysisId) || null
    : latest
  const selectedAnalysisId = selectedRecord?.id || ''
  const targetRole = savedWorkspace?.targetRole || getRole(selectedRecord)
  let milestones = savedWorkspace?.milestones || []

  if (milestones.length === 0 && targetRole) {
    milestones = buildSuggestedMilestones({
      role: targetRole,
      analysis: selectedRecord?.result,
      analysisId: selectedAnalysisId
    })
  }

  return {
    workspace: {
      version: ROADMAP_STORAGE_VERSION,
      uid: accountId,
      targetRole,
      selectedAnalysisId,
      milestones,
      updatedAt: new Date().toISOString()
    },
    malformed,
    records
  }
}

export function mergeRecommendations(existing, generated, role, analysisId) {
  const previous = Array.isArray(existing) ? existing.map(normalizeMilestone).filter(Boolean) : []
  const previousById = new Map(previous.map((milestone) => [milestone.id, milestone]))
  const generatedIds = new Set(generated.map((milestone) => milestone.id))
  const result = generated.map((recommendation) => {
    const current = previousById.get(recommendation.id)
    if (!current) return recommendation

    const taskById = new Map(current.tasks.map((task) => [task.id, task]))
    const refreshedTasks = recommendation.tasks.map((task) => {
      const saved = taskById.get(task.id)
      if (!saved) return task
      return {
        ...task,
        text: saved.edited ? saved.text : task.text,
        completed: saved.completed,
        edited: saved.edited
      }
    })
    const currentTaskIds = new Set(refreshedTasks.map((task) => task.id))
    for (const saved of current.tasks) {
      if (!currentTaskIds.has(saved.id) && (saved.completed || saved.edited)) {
        refreshedTasks.push(saved)
      }
    }

    return {
      ...recommendation,
      title: current.overrides.title ? current.title : recommendation.title,
      objective: current.overrides.objective ? current.objective : recommendation.objective,
      stage: current.overrides.stage ? current.stage : recommendation.stage,
      skills: current.overrides.skills ? current.skills : recommendation.skills,
      estimateHours: current.overrides.estimateHours
        ? current.estimateHours
        : recommendation.estimateHours,
      resources: current.overrides.resources ? current.resources : recommendation.resources,
      tasks: refreshedTasks,
      status: current.status,
      sourceRole: current.sourceRole || role,
      sourceAnalysisId: analysisId,
      preservedWork: current.preservedWork,
      overrides: current.overrides
    }
  })

  for (const milestone of previous) {
    if (generatedIds.has(milestone.id)) continue
    const hasUserWork = milestone.custom ||
      milestone.status !== 'upcoming' ||
      milestone.tasks.some((task) => task.completed || task.edited) ||
      Object.values(milestone.overrides).some(Boolean)
    if (!hasUserWork) continue
    result.push({ ...milestone, preservedWork: true })
  }

  return result
}

export function summarizeRoadmap(milestones) {
  const items = Array.isArray(milestones) ? milestones : []
  const completed = items.filter((item) => item.status === 'completed').length
  const inProgress = items.filter((item) => item.status === 'in-progress').length
  const upcoming = items.filter((item) => item.status === 'upcoming').length
  const progress = items.length ? Math.round((completed / items.length) * 100) : 0
  const remaining = items.filter((item) => item.status !== 'completed')
  const remainingHours = remaining.every((item) =>
    Number.isFinite(item.estimateHours) && item.estimateHours > 0
  )
    ? remaining.reduce((total, item) => total + item.estimateHours, 0)
    : null

  return {
    total: items.length,
    completed,
    inProgress,
    upcoming,
    progress,
    remainingHours
  }
}

export function canCompleteMilestone(milestone) {
  return isRecord(milestone) &&
    Array.isArray(milestone.tasks) &&
    milestone.tasks.length > 0 &&
    milestone.tasks.every((task) => isRecord(task) && task.completed === true)
}

export function getNextRoadmapAction(milestones) {
  const next = (Array.isArray(milestones) ? milestones : [])
    .find((item) => item.status !== 'completed')
  if (!next) return null

  const task = next.tasks.find((item) => !item.completed)
  return {
    milestoneId: next.id,
    milestoneTitle: next.title,
    taskId: task?.id || '',
    text: task?.text || 'Mark this milestone complete when its work is finished.',
    awaitingCompletion: !task
  }
}

export function createStableId(prefix = 'custom') {
  const randomId = globalThis.crypto?.randomUUID?.()
  return `${prefix}-${randomId || `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`}`
}
