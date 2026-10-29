'use client'


import { accountStorage as localStorage } from '../../lib/accountStorage.js'
import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { FiArrowUpRight, FiCheck, FiClock, FiEdit2, FiPlus, FiRefreshCw, FiTarget, FiTrash2 } from 'react-icons/fi'

import AuthGuard from '../../components/AuthGuard'
import Navbar from '../../components/Navbar'
import { auth } from '../../lib/firebase'
import { skillSlug } from '../../lib/workspaceRoutes'
import {
  buildSuggestedMilestones,
  canCompleteMilestone,
  clearRoadmapWorkspace,
  createStableId,
  getNextRoadmapAction,
  initializeRoadmapWorkspace,
  mergeRecommendations,
  normalizeAnalysisRecords,
  normalizeRoadmapWorkspace,
  parseStoredJson,
  roadmapStorageKey,
  ROADMAP_STAGES,
  ROADMAP_STORAGE_VERSION,
  summarizeRoadmap
} from '../../lib/roadmapModel.mjs'

const EMPTY_CUSTOM_MILESTONE = {
  stage: 'Core skills',
  title: '',
  objective: '',
  estimateHours: '',
  tasks: ''
}

function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function safeRead(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    return {
      value: parseStoredJson(raw, fallback),
      malformed: raw !== null && parseStoredJson(raw, undefined) === undefined
    }
  } catch {
    return { value: fallback, malformed: true }
  }
}

function getAnalysisRole(record) {
  const result = record?.result || {}
  const meta = record?.meta || {}
  return [meta.role, result.targetRole, result.role, result.selectedRole]
    .find((value) => typeof value === 'string' && value.trim())?.trim() || ''
}

function getAnalysisTitle(record) {
  const meta = record?.meta || {}
  const result = record?.result || {}
  const title = meta.fileName || meta.filename || meta.resumeName ||
    result.fileName || result.resumeName || 'Saved analysis'
  const role = getAnalysisRole(record)
  return role ? `${title} — ${role}` : title
}

function readAnalysisRecords(ownerUid) {
  const latest = safeRead('resumemind_latest_analysis', null).value
  const latestMeta = safeRead('resumemind_latest_meta', null).value
  const history = safeRead('resumemind_analysis_history', []).value
  const savedReports = safeRead('resumemind_saved_reports', []).value
  return normalizeAnalysisRecords(latest, latestMeta, history, savedReports, ownerUid)
}

function createWorkspace(uid, targetRole = '', selectedAnalysisId = '', milestones = []) {
  return {
    version: ROADMAP_STORAGE_VERSION,
    uid,
    targetRole,
    selectedAnalysisId,
    milestones,
    updatedAt: new Date().toISOString()
  }
}

function milestoneProgress(milestone) {
  if (!milestone.tasks.length) return 0
  return Math.round(
    milestone.tasks.filter((task) => task.completed).length / milestone.tasks.length * 100
  )
}

function safeExternalUrl(value) {
  try {
    const url = new URL(value)
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : ''
  } catch {
    return ''
  }
}

export default function RoadmapPage() {
  const [uid, setUid] = useState('')
  const [workspace, setWorkspace] = useState(null)
  const [records, setRecords] = useState([])
  const [goalDraft, setGoalDraft] = useState('')
  const [newMilestone, setNewMilestone] = useState(EMPTY_CUSTOM_MILESTONE)
  const [editingId, setEditingId] = useState('')
  const [editDraft, setEditDraft] = useState(null)
  const [loading, setLoading] = useState(true)
  const [showCustomForm, setShowCustomForm] = useState(false)
  const [storageWarning, setStorageWarning] = useState('')
  const [loadError, setLoadError] = useState('')
  const [feedback, setFeedback] = useState({ type: '', message: '' })

  const loadForUser = useCallback((user) => {
    setLoading(true)
    setLoadError('')
    setEditingId('')
    setEditDraft(null)
    setShowCustomForm(false)
    setNewMilestone({ ...EMPTY_CUSTOM_MILESTONE })
    if (!user?.uid) {
      setUid('')
      setWorkspace(null)
      setRecords([])
      setGoalDraft('')
      setLoading(false)
      return
    }

    try {
      const accountId = user.uid
      const sourceRecords = readAnalysisRecords(accountId)
      const storageKey = roadmapStorageKey(accountId)
      const storedValue = safeRead(storageKey, null)
      const initialized = initializeRoadmapWorkspace({
        uid: accountId,
        storedValue: storedValue.value,
        sourceRecords
      })
      const initialWorkspace = initialized.workspace

      setUid(accountId)
      setWorkspace(initialWorkspace)
      setGoalDraft(initialWorkspace?.targetRole || '')
      setRecords(sourceRecords)
      setStorageWarning(
        storedValue.malformed || initialized.malformed
          ? 'Saved roadmap data was malformed or outdated. A safe local plan was loaded; saved progress could not be restored.'
          : ''
      )

      if (initialWorkspace && initialWorkspace.milestones.length > 0) {
        const hadSavedWorkspace = normalizeRoadmapWorkspace(storedValue.value, accountId)
        if (!hadSavedWorkspace) {
          try {
            localStorage.setItem(storageKey, JSON.stringify(initialWorkspace))
          } catch {
            setFeedback({
              type: 'error',
              message: 'Your roadmap is available, but could not be saved in this browser. Check available storage and try again.'
            })
          }
        }
      }
    } catch (error) {
      console.error('Unable to initialize roadmap:', error)
      setUid('')
      setWorkspace(null)
      setRecords([])
      setGoalDraft('')
      setLoadError('The roadmap could not be loaded. Your saved account data was not deleted.')
    } finally {
      setLoading(false)
    }
  }, [])

  const retryRoadmapLoad = useCallback(async () => {
    setLoading(true)
    setLoadError('')
    setFeedback({ type: '', message: '' })
    try {
      if (typeof auth.authStateReady === 'function') {
        await auth.authStateReady()
      }
      loadForUser(auth.currentUser)
    } catch {
      setLoading(false)
      setLoadError('Account initialization is still unavailable. Check your connection and retry.')
    }
  }, [loadForUser])

  useEffect(() => {
    let active = true
    let authReadyTimeout = window.setTimeout(() => {
      if (!active) return
      setLoading(false)
      setLoadError('Account initialization did not finish. Retry to load the roadmap.')
    }, 10000)
    const handleAuth = (user) => {
      if (!active) return
      window.clearTimeout(authReadyTimeout)
      loadForUser(user)
    }

    let unsubscribe
    try {
      unsubscribe = auth.onAuthStateChanged(handleAuth, () => {
        if (!active) return
        window.clearTimeout(authReadyTimeout)
        setFeedback({ type: 'error', message: 'Unable to load your signed-in account for this roadmap.' })
        setLoadError('Account initialization failed. Retry to try again.')
        setLoading(false)
      })
    } catch {
      window.clearTimeout(authReadyTimeout)
      setFeedback({ type: 'error', message: 'Unable to initialize account-specific roadmap storage.' })
      setLoadError('Account initialization failed. Retry to try again.')
      setLoading(false)
    }

    const refreshSources = () => {
      setRecords(readAnalysisRecords(auth.currentUser?.uid))
    }
    const handleReset = () => {
      setFeedback({ type: 'success', message: 'Workspace reset. Create a new roadmap when you are ready.' })
      setStorageWarning('')
      loadForUser(auth.currentUser)
    }

    window.addEventListener('resumemind:workspace-updated', refreshSources)
    window.addEventListener('resumemind:workspace-reset', handleReset)
    window.addEventListener('storage', refreshSources)

    return () => {
      active = false
      window.clearTimeout(authReadyTimeout)
      if (unsubscribe) unsubscribe()
      window.removeEventListener('resumemind:workspace-updated', refreshSources)
      window.removeEventListener('resumemind:workspace-reset', handleReset)
      window.removeEventListener('storage', refreshSources)
    }
  }, [loadForUser])

  const selectedAnalysis = useMemo(() => (
    records.find((record) => record.id === workspace?.selectedAnalysisId) || null
  ), [records, workspace?.selectedAnalysisId])

  const summary = useMemo(
    () => summarizeRoadmap(workspace?.milestones || []),
    [workspace?.milestones]
  )

  const nextAction = useMemo(
    () => getNextRoadmapAction(workspace?.milestones || []),
    [workspace?.milestones]
  )

  const groupedMilestones = useMemo(() => {
    const milestones = workspace?.milestones || []
    const stages = [...ROADMAP_STAGES]
    for (const milestone of milestones) {
      if (!stages.includes(milestone.stage)) stages.push(milestone.stage)
    }
    return stages
      .map((stage) => ({
        stage,
        milestones: milestones.filter((milestone) => milestone.stage === stage)
      }))
      .filter((group) => group.milestones.length)
  }, [workspace?.milestones])

  const latestAnalysisId = records[0]?.id || ''
  const newAnalysisAvailable = Boolean(latestAnalysisId && latestAnalysisId !== workspace?.selectedAnalysisId)

  const persistWorkspace = (nextWorkspace, successMessage = '') => {
    if (!uid) {
      setFeedback({ type: 'error', message: 'Your account is not ready. Sign in again before saving this roadmap.' })
      return false
    }

    const payload = {
      ...nextWorkspace,
      version: ROADMAP_STORAGE_VERSION,
      uid,
      updatedAt: new Date().toISOString()
    }
    try {
      localStorage.setItem(roadmapStorageKey(uid), JSON.stringify(payload))
      setWorkspace(payload)
      setStorageWarning('')
      setFeedback(successMessage ? { type: 'success', message: successMessage } : { type: '', message: '' })
      window.dispatchEvent(new Event('resumemind:workspace-updated'))
      return true
    } catch {
      setFeedback({
        type: 'error',
        message: 'Unable to save roadmap changes in browser storage. Your previous saved roadmap is unchanged.'
      })
      return false
    }
  }

  const updateMilestone = (milestoneId, updater, successMessage = '') => {
    if (!workspace) return
    const milestones = workspace.milestones.map((milestone) =>
      milestone.id === milestoneId ? updater(milestone) : milestone
    )
    persistWorkspace({ ...workspace, milestones }, successMessage)
  }

  const updateRecommendations = (event) => {
    event.preventDefault()
    const role = goalDraft.trim()
    if (!role) {
      setFeedback({ type: 'error', message: 'Enter a target role to create or update your roadmap.' })
      return
    }

    const generated = buildSuggestedMilestones({
      role,
      analysis: selectedAnalysis?.result,
      analysisId: selectedAnalysis?.id || ''
    })
    const milestones = mergeRecommendations(
      workspace?.milestones || [],
      generated,
      role,
      selectedAnalysis?.id || ''
    )
    const nextWorkspace = createWorkspace(uid, role, selectedAnalysis?.id || '', milestones)
    persistWorkspace(
      nextWorkspace,
      workspace?.milestones?.length
        ? 'Goal saved. Suggestions refreshed; your custom, edited, and started work was preserved.'
        : 'Your roadmap is ready. Suggestions are based on your goal and available saved analysis.'
    )
  }

  const changeAnalysis = (event) => {
    if (!workspace) return
    persistWorkspace(
      { ...workspace, selectedAnalysisId: event.target.value },
      'Analysis source changed. Refresh recommendations when you are ready; current milestone work is preserved.'
    )
  }

  const startMilestone = (milestoneId) => {
    updateMilestone(milestoneId, (milestone) => ({
      ...milestone,
      status: 'in-progress',
      preservedWork: false
    }), 'Milestone started.')
  }

  const toggleTask = (milestoneId, taskId, completed) => {
    updateMilestone(milestoneId, (milestone) => {
      const tasks = milestone.tasks.map((task) =>
        task.id === taskId ? { ...task, completed } : task
      )
      let status = milestone.status
      if (milestone.status === 'upcoming' && completed) status = 'in-progress'
      if (milestone.status === 'completed' && !completed) status = 'in-progress'
      return { ...milestone, tasks, status, preservedWork: false }
    })
  }

  const completeMilestone = (milestoneId) => {
    const milestone = workspace?.milestones.find((item) => item.id === milestoneId)
    if (!milestone || !canCompleteMilestone(milestone)) {
      setFeedback({ type: 'error', message: 'Complete every required task before completing this milestone.' })
      return
    }
    updateMilestone(milestoneId, (item) => ({
      ...item,
      status: 'completed',
      preservedWork: false
    }), 'Milestone completed.')
  }

  const reopenMilestone = (milestoneId) => {
    updateMilestone(milestoneId, (milestone) => ({
      ...milestone,
      status: 'in-progress',
      preservedWork: false
    }), 'Milestone reopened. Its checked tasks were preserved.')
  }

  const addCustomMilestone = (event) => {
    event.preventDefault()
    const title = newMilestone.title.trim()
    const objective = newMilestone.objective.trim()
    const tasks = newMilestone.tasks.split(/\r?\n/).map((task) => task.trim()).filter(Boolean)
    const estimateHours = Number(newMilestone.estimateHours)

    if (!title || !objective || tasks.length === 0 || !Number.isFinite(estimateHours) || estimateHours <= 0) {
      setFeedback({
        type: 'error',
        message: 'Provide a title, objective, at least one task, and a positive estimated duration.'
      })
      return
    }

    const id = createStableId()
    const milestone = {
      id,
      stage: newMilestone.stage,
      title,
      objective,
      tasks: tasks.map((task, index) => ({
        id: `${id}-task-${index + 1}`,
        text: task,
        completed: false,
        edited: false
      })),
      skills: [],
      estimateHours,
      resources: [],
      status: 'upcoming',
      custom: true,
      sourceRole: workspace?.targetRole || '',
      sourceAnalysisId: selectedAnalysis?.id || '',
      overrides: {}
    }

    if (persistWorkspace({
      ...workspace,
      milestones: [...workspace.milestones, milestone]
    }, 'Custom milestone added.')) {
      setNewMilestone(EMPTY_CUSTOM_MILESTONE)
      setShowCustomForm(false)
    }
  }

  const beginEdit = (milestone) => {
    setEditingId(milestone.id)
    setEditDraft({
      title: milestone.title,
      objective: milestone.objective,
      stage: milestone.stage,
      estimateHours: milestone.estimateHours ?? '',
      tasks: milestone.tasks.map((task) => ({ ...task }))
    })
  }

  const saveEdit = (event, milestone) => {
    event.preventDefault()
    const title = editDraft.title.trim()
    const objective = editDraft.objective.trim()
    const tasks = editDraft.tasks
      .map((task) => ({ ...task, text: task.text.trim() }))
      .filter((task) => task.text)
    const estimateHours = editDraft.estimateHours === ''
      ? null
      : Number(editDraft.estimateHours)

    if (!title || !objective || tasks.length === 0 ||
      (estimateHours !== null && (!Number.isFinite(estimateHours) || estimateHours <= 0))) {
      setFeedback({
        type: 'error',
        message: 'A milestone needs a title, objective, at least one task, and a positive duration when provided.'
      })
      return
    }

    const overrides = {
      ...milestone.overrides,
      title: title !== milestone.title || Boolean(milestone.overrides.title),
      objective: objective !== milestone.objective || Boolean(milestone.overrides.objective),
      stage: editDraft.stage !== milestone.stage || Boolean(milestone.overrides.stage),
      estimateHours: estimateHours !== milestone.estimateHours || Boolean(milestone.overrides.estimateHours)
    }

    updateMilestone(milestone.id, (item) => ({
      ...item,
      title,
      objective,
      stage: editDraft.stage,
      estimateHours,
      tasks: tasks.map((task) => ({
        ...task,
        edited: task.edited || !item.tasks.some((previous) => previous.id === task.id && previous.text === task.text)
      })),
      overrides: { ...overrides, tasks: true },
      preservedWork: false
    }), 'Milestone details saved.')
    setEditingId('')
    setEditDraft(null)
  }

  const deleteCustomMilestone = (milestone) => {
    if (!milestone.custom) return
    if (!window.confirm(`Delete “${milestone.title}” from this roadmap? This cannot be undone.`)) return
    persistWorkspace({
      ...workspace,
      milestones: workspace.milestones.filter((item) => item.id !== milestone.id)
    }, 'Custom milestone deleted.')
  }

  const focusNextAction = () => {
    if (!nextAction) return
    const target = document.getElementById(`milestone-${nextAction.milestoneId}`)
    target?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    target?.focus({ preventScroll: true })
  }

  return (
    <AuthGuard>
      <main className="page workspace-route career-roadmap">
        <div className="glow one" aria-hidden="true" />
        <div className="glow two" aria-hidden="true" />
        <div className="container">
          <Navbar />

          <header className="career-roadmap__header">
            <div>
              <p className="workspace-route__eyebrow">Career planning · saved in this browser</p>
              <h1>Build your career roadmap</h1>
              <p>
                Turn your target role and saved resume-analysis skill gaps into milestones you can edit and track.
                Recommendations use local planning templates and saved analysis data; they are not AI-generated.
              </p>
            </div>
            <div className="career-roadmap__header-links">
              <Link href="/learning/recommended">Recommended learning <FiArrowUpRight aria-hidden="true" /></Link>
              <Link href="/skills">Skill intelligence <FiArrowUpRight aria-hidden="true" /></Link>
            </div>
          </header>

          {feedback.message ? (
            <p className={`career-roadmap__feedback is-${feedback.type || 'info'}`} role={feedback.type === 'error' ? 'alert' : 'status'}>
              {feedback.message}
            </p>
          ) : null}
          {storageWarning ? (
            <p className="career-roadmap__feedback is-warning" role="status">{storageWarning}</p>
          ) : null}

          {loading ? (
            <section className="career-roadmap__empty" aria-live="polite" aria-busy="true">
              <span className="career-roadmap__spinner" aria-hidden="true" />
              <p>Loading your account roadmap…</p>
            </section>
          ) : loadError ? (
            <section className="career-roadmap__empty" role="alert">
              <h2>Roadmap loading was interrupted</h2>
              <p>{loadError}</p>
              <button className="career-roadmap__button is-primary" type="button" onClick={retryRoadmapLoad}>
                Retry loading
              </button>
            </section>
          ) : !uid ? (
            <section className="career-roadmap__empty" role="alert">
              <h2>Sign in to use your roadmap</h2>
              <p>Roadmap settings and milestone progress are saved separately for each signed-in account in this browser.</p>
              <Link className="career-roadmap__button is-primary" href="/login">Go to sign in</Link>
            </section>
          ) : (
            <>
              <section className="career-roadmap__goal-panel">
                <div className="career-roadmap__goal-copy">
                  <span className="career-roadmap__eyebrow"><FiTarget aria-hidden="true" /> Your goal</span>
                  <h2>{workspace?.targetRole ? `Plan for ${workspace.targetRole}` : 'Choose a target role to begin'}</h2>
                  <p>
                    {selectedAnalysis
                      ? `Using saved analysis: ${getAnalysisTitle(selectedAnalysis)}`
                      : 'No analysis verified for this account is selected. Older untagged records remain in browser history but are not used; you can still create a role-based plan and add milestones.'}
                  </p>
                </div>
                <form className="career-roadmap__goal-form" onSubmit={updateRecommendations}>
                  <label htmlFor="roadmap-target-role">Target career role</label>
                  <div className="career-roadmap__goal-controls">
                    <input
                      id="roadmap-target-role"
                      type="text"
                      maxLength={120}
                      value={goalDraft}
                      onChange={(event) => setGoalDraft(event.target.value)}
                      placeholder="e.g. Data Analyst"
                      required
                    />
                    <button className="career-roadmap__button is-primary" type="submit">
                      {workspace?.milestones?.length ? <><FiRefreshCw aria-hidden="true" /> Save goal &amp; refresh</> : <><FiPlus aria-hidden="true" /> Create roadmap</>}
                    </button>
                  </div>

                  <label htmlFor="roadmap-analysis">Use saved analysis (optional)</label>
                  <select
                    id="roadmap-analysis"
                    value={workspace?.selectedAnalysisId || ''}
                    onChange={changeAnalysis}
                  >
                    <option value="">No analysis selected</option>
                    {records.map((record) => (
                      <option key={record.id} value={record.id}>{getAnalysisTitle(record)}</option>
                    ))}
                  </select>
                  {newAnalysisAvailable ? (
                    <p className="career-roadmap__hint">
                      A newer saved analysis is available. Select it before refreshing to use its skill gaps.
                    </p>
                  ) : null}
                </form>
              </section>

              {selectedAnalysis ? (
                <section className="career-roadmap__source-strip" aria-label="Roadmap source data">
                  <div>
                    <strong>Source report</strong>
                    <span>{getAnalysisTitle(selectedAnalysis)}</span>
                  </div>
                  <div>
                    <strong>Target context</strong>
                    <span>
                      {selectedAnalysis.meta?.company || 'Company not specified'}
                      {selectedAnalysis.meta?.jobDescription ? ' · Job description included' : ' · No job description saved'}
                    </span>
                  </div>
                  <Link href={`/report/${encodeURIComponent(selectedAnalysis.id)}`}>Open report <FiArrowUpRight aria-hidden="true" /></Link>
                  <Link href="/skills/job-description">Update job analysis <FiArrowUpRight aria-hidden="true" /></Link>
                </section>
              ) : null}

              {!workspace?.milestones?.length ? (
                <section className="career-roadmap__empty">
                  <span className="career-roadmap__empty-icon"><FiTarget aria-hidden="true" /></span>
                  <h2>Your roadmap starts with a goal</h2>
                  <p>Enter a role above to create a customizable plan. Add a saved analysis when you want suggestions informed by actual skill gaps.</p>
                  <Link className="career-roadmap__text-link" href="/dashboard">Analyze a resume <FiArrowUpRight aria-hidden="true" /></Link>
                </section>
              ) : (
                <>
                  <section className="career-roadmap__overview" aria-label="Roadmap overview">
                    <article className="career-roadmap__progress-card">
                      <div className="career-roadmap__progress-ring" style={{ '--roadmap-progress': `${summary.progress}%` }}>
                        <div><strong>{summary.progress}%</strong><span>milestones complete</span></div>
                      </div>
                      <div className="career-roadmap__progress-copy">
                        <p className="career-roadmap__eyebrow">Your progress</p>
                        <h2>{summary.completed === summary.total ? 'All milestones completed' : 'One step at a time'}</h2>
                        <p>Progress counts milestones you explicitly mark complete after checking off every required task.</p>
                        <div className="career-roadmap__progress-track" role="progressbar" aria-label="Completed roadmap milestones" aria-valuemin="0" aria-valuemax="100" aria-valuenow={summary.progress}>
                          <span style={{ width: `${summary.progress}%` }} />
                        </div>
                        <small>
                          Estimated remaining effort:{' '}
                          {summary.remainingHours === null ? 'not available' : `${summary.remainingHours} hours`}
                          {summary.remainingHours !== null ? ' · planning estimates' : ''}
                        </small>
                      </div>
                    </article>
                    <div className="career-roadmap__stat-grid">
                      <article><span>Total</span><strong>{summary.total}</strong><small>milestones</small></article>
                      <article className="is-complete"><span>Completed</span><strong>{summary.completed}</strong><small>milestones</small></article>
                      <article className="is-active"><span>In progress</span><strong>{summary.inProgress}</strong><small>milestones</small></article>
                      <article><span>Upcoming</span><strong>{summary.upcoming}</strong><small>milestones</small></article>
                    </div>
                  </section>

                  {nextAction ? (
                    <section className="career-roadmap__next-action">
                      <div>
                        <p className="career-roadmap__eyebrow">Next recommended action</p>
                        <h2>{nextAction.milestoneTitle}</h2>
                        <p>{nextAction.text}</p>
                      </div>
                      <button type="button" className="career-roadmap__button is-secondary" onClick={focusNextAction}>Go to milestone <FiArrowUpRight aria-hidden="true" /></button>
                    </section>
                  ) : null}

                  <div className="career-roadmap__section-heading">
                    <div>
                      <p className="career-roadmap__eyebrow">Your plan</p>
                      <h2>Milestones</h2>
                    </div>
                    <button
                      type="button"
                      className="career-roadmap__button is-secondary"
                      onClick={() => setShowCustomForm((value) => !value)}
                      aria-expanded={showCustomForm}
                      aria-controls="custom-milestone-form"
                    >
                      <FiPlus aria-hidden="true" /> Add custom milestone
                    </button>
                  </div>

                  {showCustomForm ? (
                    <form id="custom-milestone-form" className="career-roadmap__custom-form" onSubmit={addCustomMilestone}>
                      <div className="career-roadmap__form-heading">
                        <div><p className="career-roadmap__eyebrow">Make it yours</p><h3>New milestone</h3></div>
                        <button type="button" className="career-roadmap__icon-button" onClick={() => setShowCustomForm(false)} aria-label="Close new milestone form">×</button>
                      </div>
                      <div className="career-roadmap__form-grid">
                        <label>Stage
                          <select value={newMilestone.stage} onChange={(event) => setNewMilestone({ ...newMilestone, stage: event.target.value })}>
                            {ROADMAP_STAGES.map((stage) => <option key={stage}>{stage}</option>)}
                          </select>
                        </label>
                        <label>Estimated hours
                          <input type="number" min="0.5" step="0.5" value={newMilestone.estimateHours} onChange={(event) => setNewMilestone({ ...newMilestone, estimateHours: event.target.value })} required />
                        </label>
                        <label className="is-wide">Milestone title
                          <input type="text" maxLength={120} value={newMilestone.title} onChange={(event) => setNewMilestone({ ...newMilestone, title: event.target.value })} required />
                        </label>
                        <label className="is-wide">Objective
                          <textarea rows="2" maxLength={500} value={newMilestone.objective} onChange={(event) => setNewMilestone({ ...newMilestone, objective: event.target.value })} required />
                        </label>
                        <label className="is-wide">Required tasks <span>One task per line</span>
                          <textarea rows="4" maxLength={2400} value={newMilestone.tasks} onChange={(event) => setNewMilestone({ ...newMilestone, tasks: event.target.value })} required />
                        </label>
                      </div>
                      <button className="career-roadmap__button is-primary" type="submit"><FiPlus aria-hidden="true" /> Add milestone</button>
                    </form>
                  ) : null}

                  <div className="career-roadmap__stages">
                    {groupedMilestones.map((group) => (
                      <section className="career-roadmap__stage" key={group.stage}>
                        <header><span aria-hidden="true" /><div><p className="career-roadmap__eyebrow">Stage</p><h3>{group.stage}</h3></div></header>
                        <div className="career-roadmap__milestones">
                          {group.milestones.map((milestone, index) => {
                            const taskProgress = milestoneProgress(milestone)
                            const sourceChanged = milestone.sourceRole &&
                              milestone.sourceRole.toLowerCase() !== (workspace.targetRole || '').toLowerCase()

                            return (
                              <article
                                id={`milestone-${milestone.id}`}
                                tabIndex="-1"
                                className={`career-roadmap__milestone is-${milestone.status}`}
                                key={milestone.id}
                              >
                                <div className="career-roadmap__milestone-heading">
                                  <div className="career-roadmap__milestone-title">
                                    <span className="career-roadmap__milestone-marker" aria-hidden="true">
                                      {milestone.status === 'completed' ? <FiCheck /> : String(index + 1).padStart(2, '0')}
                                    </span>
                                    <div>
                                      <div className="career-roadmap__badges">
                                        <span className={`career-roadmap__status is-${milestone.status}`}>
                                          {milestone.status === 'completed' ? 'Completed' : milestone.status === 'in-progress' ? 'In progress' : 'Upcoming'}
                                        </span>
                                        {milestone.custom ? <span className="career-roadmap__tag">Custom</span> : null}
                                        {milestone.preservedWork || sourceChanged ? <span className="career-roadmap__tag">Saved work from previous plan</span> : null}
                                      </div>
                                      <h3>{milestone.title}</h3>
                                    </div>
                                  </div>
                                  <button type="button" className="career-roadmap__icon-button" aria-label={`Edit ${milestone.title}`} onClick={() => beginEdit(milestone)}>
                                    <FiEdit2 aria-hidden="true" />
                                  </button>
                                </div>

                                <p className="career-roadmap__objective">{milestone.objective}</p>

                                <div className="career-roadmap__milestone-meta">
                                  <span><FiClock aria-hidden="true" /> {milestone.estimateHours ? `${milestone.estimateHours}h planning estimate` : 'Duration not estimated'}</span>
                                  <span>{milestone.tasks.filter((task) => task.completed).length} / {milestone.tasks.length} tasks</span>
                                </div>
                                <div className="career-roadmap__task-track" role="progressbar" aria-label={`${milestone.title} task progress`} aria-valuemin="0" aria-valuemax="100" aria-valuenow={taskProgress}>
                                  <span style={{ width: `${taskProgress}%` }} />
                                </div>

                                <div className="career-roadmap__task-list">
                                  <h4>Tasks</h4>
                                  {milestone.tasks.map((task) => (
                                    <label className={`career-roadmap__task${task.completed ? ' is-done' : ''}`} key={task.id}>
                                      <input
                                        type="checkbox"
                                        checked={task.completed}
                                        onChange={(event) => toggleTask(milestone.id, task.id, event.target.checked)}
                                      />
                                      <span aria-hidden="true"><FiCheck /></span>
                                      <span>{task.text}</span>
                                    </label>
                                  ))}
                                </div>

                                {milestone.skills.length ? (
                                  <div className="career-roadmap__skills">
                                    <h4>Relevant skills</h4>
                                    <div>
                                      {milestone.skills.map((skill) => (
                                        <Link key={skill} href={`/skills/${skillSlug(skill)}/learning-path`}>{skill} <FiArrowUpRight aria-hidden="true" /></Link>
                                      ))}
                                    </div>
                                  </div>
                                ) : null}

                                {milestone.resources.length ? (
                                  <div className="career-roadmap__resources">
                                    <h4>Resources from saved analysis</h4>
                                    {milestone.resources.map((resource, resourceIndex) => {
                                      const url = safeExternalUrl(resource.url)
                                      return url
                                        ? <a key={`${resource.title}-${resourceIndex}`} href={url} target="_blank" rel="noreferrer">{resource.title} <FiArrowUpRight aria-hidden="true" /></a>
                                        : <span key={`${resource.title}-${resourceIndex}`}>{resource.title}</span>
                                    })}
                                  </div>
                                ) : null}

                                {editingId === milestone.id && editDraft ? (
                                  <form className="career-roadmap__edit-form" onSubmit={(event) => saveEdit(event, milestone)}>
                                    <div className="career-roadmap__form-grid">
                                      <label>Title
                                        <input value={editDraft.title} maxLength={120} onChange={(event) => setEditDraft({ ...editDraft, title: event.target.value })} required />
                                      </label>
                                      <label>Stage
                                        <select value={editDraft.stage} onChange={(event) => setEditDraft({ ...editDraft, stage: event.target.value })}>
                                          {[...ROADMAP_STAGES, ...(!ROADMAP_STAGES.includes(editDraft.stage) ? [editDraft.stage] : [])].map((stage) => <option key={stage}>{stage}</option>)}
                                        </select>
                                      </label>
                                      <label className="is-wide">Objective
                                        <textarea rows="2" maxLength={500} value={editDraft.objective} onChange={(event) => setEditDraft({ ...editDraft, objective: event.target.value })} required />
                                      </label>
                                      <label>Estimated hours <span>Leave blank if unknown</span>
                                        <input type="number" min="0.5" step="0.5" value={editDraft.estimateHours} onChange={(event) => setEditDraft({ ...editDraft, estimateHours: event.target.value })} />
                                      </label>
                                      <fieldset className="career-roadmap__task-editor is-wide">
                                        <legend>Required tasks</legend>
                                        {editDraft.tasks.map((task, taskIndex) => (
                                          <div key={task.id}>
                                            <input aria-label={`Task ${taskIndex + 1} text`} value={task.text} maxLength={240} onChange={(event) => setEditDraft({
                                              ...editDraft,
                                              tasks: editDraft.tasks.map((item) => item.id === task.id
                                                ? { ...item, text: event.target.value, edited: true }
                                                : item)
                                            })} />
                                            <button type="button" className="career-roadmap__icon-button" aria-label={`Remove task ${taskIndex + 1}`} disabled={editDraft.tasks.length === 1} onClick={() => setEditDraft({
                                              ...editDraft,
                                              tasks: editDraft.tasks.filter((item) => item.id !== task.id)
                                            })}><FiTrash2 aria-hidden="true" /></button>
                                          </div>
                                        ))}
                                        <button type="button" className="career-roadmap__text-button" onClick={() => setEditDraft({
                                          ...editDraft,
                                          tasks: [...editDraft.tasks, { id: createStableId('task'), text: '', completed: false, edited: true }]
                                        })}><FiPlus aria-hidden="true" /> Add task</button>
                                      </fieldset>
                                    </div>
                                    <div className="career-roadmap__edit-actions">
                                      <button className="career-roadmap__button is-primary" type="submit">Save changes</button>
                                      <button type="button" className="career-roadmap__button is-secondary" onClick={() => { setEditingId(''); setEditDraft(null) }}>Cancel</button>
                                    </div>
                                  </form>
                                ) : null}

                                <footer className="career-roadmap__milestone-actions">
                                  {milestone.status === 'upcoming' ? (
                                    <button type="button" className="career-roadmap__button is-secondary" onClick={() => startMilestone(milestone.id)}>Start milestone</button>
                                  ) : null}
                                  {milestone.status === 'completed' ? (
                                    <button type="button" className="career-roadmap__button is-secondary" onClick={() => reopenMilestone(milestone.id)}>Reopen milestone</button>
                                  ) : (
                                    <button
                                      type="button"
                                      className="career-roadmap__button is-primary"
                                      disabled={!canCompleteMilestone(milestone)}
                                      onClick={() => completeMilestone(milestone.id)}
                                    >Complete milestone</button>
                                  )}
                                  {milestone.custom ? (
                                    <button type="button" className="career-roadmap__text-button is-danger" onClick={() => deleteCustomMilestone(milestone)}>
                                      <FiTrash2 aria-hidden="true" /> Delete custom milestone
                                    </button>
                                  ) : null}
                                </footer>
                              </article>
                            )
                          })}
                        </div>
                      </section>
                    ))}
                  </div>

                  <section className="career-roadmap__integrations">
                    <div>
                      <p className="career-roadmap__eyebrow">Continue from your workspace</p>
                      <h2>Use your saved analysis and learning data</h2>
                      <p>Linked pages show saved data when available; the roadmap does not invent courses or report results.</p>
                    </div>
                    <div>
                      <Link href="/learning/recommended">Recommended learning <FiArrowUpRight aria-hidden="true" /></Link>
                      <Link href="/skills/job-description">Job-description analysis <FiArrowUpRight aria-hidden="true" /></Link>
                      <Link href="/resumes">Saved resumes <FiArrowUpRight aria-hidden="true" /></Link>
                      <Link href="/report">Reports and history <FiArrowUpRight aria-hidden="true" /></Link>
                    </div>
                  </section>
                </>
              )}
            </>
          )}
        </div>
      </main>
    </AuthGuard>
  )
}
