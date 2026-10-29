'use client'

import { accountStorage as localStorage } from '../../lib/accountStorage.js'
import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { updateProfile } from 'firebase/auth'

import Navbar from '../../components/Navbar'
import AuthGuard from '../../components/AuthGuard'
import { auth } from '../../lib/firebase'
import { clearRoadmapWorkspace } from '../../lib/roadmapModel.mjs'
import { normalizeWorkflowPreferences } from '../../lib/workflowPreferences.mjs'
import '../styles/settings.css'

const DEFAULTS = {
  fullName: '',
  email: '',
  defaultCompany: 'Google',
  defaultRole: 'Software Engineer',
  resumeTone: 'Professional',
  analysisDepth: 'Detailed',
  autoSaveReports: true,
  showAiSuggestions: true,
  includeSkillRoadmap: true,
  storeLocalHistory: true
}

const DATA_KEYS = [
  'resumemind_settings',
  'resumemind_analysis_history',
  'resumemind_saved_reports',
  'resumemind_latest_analysis',
  'resumemind_latest_meta',
  'resumemind_ai_analysis_report',
  'resumemind_created_resumes',
  'resumemind_saved_resumes',
  'resumemind_editor_resume',
  'resumemind_selected_resume',
  'resumemind_edit_resume_id',
  'resumemind_view_report_id',
  'resumemind_selected_template',
  'resumemind_target_selection',
  'resumemind_user_profile'
]

function readObject(key) {
  try {
    const value = JSON.parse(localStorage.getItem(key) || '{}')
    return value && typeof value === 'object' && !Array.isArray(value) ? value : {}
  } catch {
    return {}
  }
}

function readArray(key) {
  try {
    const value = JSON.parse(localStorage.getItem(key) || '[]')
    return Array.isArray(value) ? value : []
  } catch {
    return []
  }
}

export default function SettingsPage() {
  const router = useRouter()
  const [activeTab, setActiveTab] = useState('account')
  const [settings, setSettings] = useState(DEFAULTS)
  const [baseline, setBaseline] = useState(JSON.stringify(DEFAULTS))
  const [user, setUser] = useState(null)
  const [message, setMessage] = useState('')
  const [messageType, setMessageType] = useState('success')
  const [saving, setSaving] = useState(false)
  const [storageOpen, setStorageOpen] = useState(false)
  const [confirmation, setConfirmation] = useState(null)

  const isDirty = JSON.stringify(settings) !== baseline

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged((currentUser) => {
      setUser(currentUser)
      loadSettings(currentUser)
    })
    return () => unsubscribe()
  }, [])

  const loadSettings = (currentUser = auth.currentUser) => {
    const saved = readObject('resumemind_settings')
    const savedUser = readObject('resumemind_user')
    const normalizedPreferences = normalizeWorkflowPreferences(saved)
    const loaded = {
      ...DEFAULTS,
      ...saved,
      ...normalizedPreferences,
      fullName: saved.fullName || currentUser?.displayName || savedUser.displayName || currentUser?.email?.split('@')[0] || 'ResumeMind User',
      email: currentUser?.email || saved.email || savedUser.email || ''
    }
    setSettings(loaded)
    setBaseline(JSON.stringify(loaded))
  }

  useEffect(() => {
    if (!confirmation) return undefined
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setConfirmation(null)
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [confirmation])

  const updateSetting = (key, value) => {
    setSettings((current) => ({ ...current, [key]: value }))
  }

  const showMessage = (text, type = 'success') => {
    setMessage(text)
    setMessageType(type)
    window.setTimeout(() => setMessage(''), 4000)
  }

  const handleSave = async () => {
    if (!settings.fullName.trim()) {
      showMessage('Please enter a valid full name.', 'error')
      return
    }
    setSaving(true)
    try {
      const ownerUid = auth.currentUser?.uid
      if (!ownerUid) throw new Error('No authenticated user')
      await updateProfile(auth.currentUser, { displayName: settings.fullName.trim() })
      if (auth.currentUser?.uid !== ownerUid) throw new Error('Account changed while saving')
      localStorage.setItem('resumemind_settings', JSON.stringify(settings))
      localStorage.setItem('resumemind_user', JSON.stringify({
        uid: ownerUid,
        displayName: settings.fullName.trim(),
        email: auth.currentUser.email || '',
        photoURL: auth.currentUser.photoURL || ''
      }))
      localStorage.setItem('resumemind_target_selection', JSON.stringify({
        company: settings.defaultCompany,
        role: settings.defaultRole,
        selectedAt: new Date().toISOString()
      }))
      setBaseline(JSON.stringify(settings))
      window.dispatchEvent(new Event('resumemind:workspace-updated'))
      showMessage('Settings saved successfully.')
    } catch {
      showMessage('Unable to save settings. Please try again.', 'error')
    } finally {
      setSaving(false)
    }
  }

  const cancelChanges = () => {
    loadSettings()
    showMessage('Unsaved changes discarded.', 'success')
  }

  const resetDefaults = () => {
    setConfirmation({
      title: 'Reset resume defaults?',
      body: 'This restores the documented company, role, tone, and analysis depth values. Cancel leaves your unsaved values unchanged.',
      label: 'Reset defaults',
      danger: false,
      action: () => {
        setSettings((current) => ({
          ...current,
          defaultCompany: DEFAULTS.defaultCompany,
          defaultRole: DEFAULTS.defaultRole,
          resumeTone: DEFAULTS.resumeTone,
          analysisDepth: DEFAULTS.analysisDepth
        }))
        setConfirmation(null)
        showMessage('Resume defaults restored. Save Settings to apply them.')
      }
    })
  }

  const clearAnalysisHistory = () => {
    const ownerUid = auth.currentUser?.uid
    setConfirmation({
      title: 'Clear analysis history?',
      body: 'This removes only the current account’s analysis history, saved reports, and latest analysis records. Created resumes are not removed.',
      label: 'Clear History',
      danger: true,
      action: () => {
        try {
          if (!ownerUid || auth.currentUser?.uid !== ownerUid) throw new Error('Account changed before the action completed')
          ['resumemind_analysis_history', 'resumemind_saved_reports', 'resumemind_latest_analysis', 'resumemind_latest_meta', 'resumemind_view_report_id', 'resumemind_ai_analysis_report'].forEach((key) => localStorage.removeItem(key))
          window.dispatchEvent(new Event('resumemind:workspace-updated'))
          setConfirmation(null)
          showMessage('Analysis history cleared for this account.')
        } catch {
          setConfirmation(null)
          showMessage('Unable to clear analysis history.', 'error')
        }
      }
    })
  }

  const deleteCreatedResumes = () => {
    const ownerUid = auth.currentUser?.uid
    setConfirmation({
      title: 'Delete created resumes?',
      body: 'This removes only the current account’s created and saved resume records. Saved reports and account preferences remain unchanged.',
      label: 'Delete Resumes',
      danger: true,
      action: () => {
        try {
          if (!ownerUid || auth.currentUser?.uid !== ownerUid) throw new Error('Account changed before the action completed')
          ['resumemind_created_resumes', 'resumemind_saved_resumes', 'resumemind_editor_resume', 'resumemind_selected_resume', 'resumemind_edit_resume_id'].forEach((key) => localStorage.removeItem(key))
          window.dispatchEvent(new Event('resumemind:workspace-updated'))
          setConfirmation(null)
          showMessage('Created resumes deleted for this account.')
        } catch {
          setConfirmation(null)
          showMessage('Unable to delete created resumes.', 'error')
        }
      }
    })
  }

  const resetWorkspace = () => {
    const ownerUid = auth.currentUser?.uid
    setConfirmation({
      title: 'Reset workspace?',
      body: 'This resets this account’s settings, analysis history, reports, resumes, editor state, target selection, and roadmap. Your Firebase session and other accounts are not removed.',
      label: 'Reset Workspace',
      danger: true,
      action: () => {
        try {
          if (!ownerUid || auth.currentUser?.uid !== ownerUid) throw new Error('Account changed before the action completed')
          DATA_KEYS.forEach((key) => localStorage.removeItem(key))
          clearRoadmapWorkspace(localStorage, ownerUid)
          setConfirmation(null)
          loadSettings(auth.currentUser)
          window.dispatchEvent(new Event('resumemind:workspace-updated'))
          window.dispatchEvent(new Event('resumemind:workspace-reset'))
          showMessage('Workspace reset for this account.')
        } catch {
          setConfirmation(null)
          showMessage('Unable to reset the workspace.', 'error')
        }
      }
    })
  }

  const exportData = () => {
    const ownerUid = auth.currentUser?.uid
    try {
      if (!ownerUid || auth.currentUser?.uid !== ownerUid) throw new Error('No authenticated account')
      const exportObject = {
        exportedAt: new Date().toISOString(),
        account: {
          uid: ownerUid,
          displayName: settings.fullName,
          email: user?.email || settings.email || '',
          provider: user?.providerData?.[0]?.providerId || null
        },
        settings: readObject('resumemind_settings'),
        workspace: {
          createdResumes: readArray('resumemind_created_resumes'),
          savedResumes: readArray('resumemind_saved_resumes'),
          analysisHistory: readArray('resumemind_analysis_history'),
          savedReports: readArray('resumemind_saved_reports'),
          latestAnalysis: readObject('resumemind_latest_analysis'),
          targetSelection: readObject('resumemind_target_selection')
        }
      }
      const blob = new Blob([JSON.stringify(exportObject, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `resumemind-${ownerUid}.json`
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.setTimeout(() => URL.revokeObjectURL(url), 0)
      showMessage('Account workspace data exported.')
    } catch {
      showMessage('Unable to export account workspace data.', 'error')
    }
  }

  const storageCounts = useMemo(() => ({
    resumes: readArray('resumemind_created_resumes').length + readArray('resumemind_saved_resumes').length,
    reports: readArray('resumemind_saved_reports').length + readArray('resumemind_analysis_history').length,
    preferences: localStorage.getItem('resumemind_settings') ? 1 : 0,
    roadmap: auth.currentUser?.uid ? (localStorage.getItem(`resumemind_roadmap_${auth.currentUser.uid}`) ? 1 : 0) : 0
  }), [storageOpen, user])

  const navItems = [
    ['account', '👤', 'Account', 'Profile and sign-in details'],
    ['resume', '📄', 'Resume Preferences', 'Defaults and analysis options'],
    ['ai', '✨', 'AI Preferences', 'Reports and AI display behavior'],
    ['privacy', '🔐', 'Privacy & Data', 'Export and account storage'],
    ['notifications', '🔔', 'Notifications', 'No notification channels configured'],
    ['appearance', '◐', 'Appearance', 'Dark theme is application-wide'],
    ['advanced', '⚙️', 'Advanced', 'Workspace maintenance actions']
  ]

  return (
    <AuthGuard>
      <main className="page settings-page">
        <div className="glow one"></div><div className="glow two"></div><div className="glow three"></div>
        <div className="container">
          <Navbar />
          <section className="settings-page-shell">
            <div className="settings-hero">
              <div>
                <p className="eyebrow">Workspace Settings</p>
                <h1>Settings</h1>
                <p>Manage your account preferences, resume defaults, privacy data, and AI analysis behavior.</p>
              </div>
              <button type="button" className="secondary-btn" onClick={() => router.push('/dashboard')}>Back to Dashboard</button>
            </div>

            {message ? <div className={`settings-alert ${messageType}`} role={messageType === 'error' ? 'alert' : 'status'}>{message}</div> : null}

            <div className="settings-layout">
              <aside className="settings-sidebar" aria-label="Settings sections">
                {navItems.map(([id, icon, title, description]) => (
                  <button key={id} type="button" className={activeTab === id ? 'active' : ''} aria-pressed={activeTab === id} onClick={() => setActiveTab(id)}>
                    <span className="settings-nav-icon" aria-hidden="true">{icon}</span>
                    <span><strong>{title}</strong><small>{description}</small></span>
                  </button>
                ))}
              </aside>

              <section className="settings-content">
                {activeTab === 'account' ? (
                  <div>
                    <div className="settings-section-header"><div><p className="eyebrow">Account</p><h2>Account & Profile</h2></div><span>Firebase account details</span></div>
                    <div className="settings-account-card">
                      <div className="settings-avatar">{(settings.fullName || user?.email || 'U').charAt(0).toUpperCase()}</div>
                      <div className="settings-account-info">
                        <strong>{settings.fullName || 'ResumeMind User'}</strong>
                        <span>{user?.email || settings.email || 'Email unavailable'}</span>
                        <div className="settings-account-meta">
                          <span>Provider: {user?.providerData?.[0]?.providerId || 'Unavailable'}</span>
                          <span>Status: {user ? 'Signed in' : 'Unavailable'}</span>
                          {user?.metadata?.creationTime ? <span>Created: {new Date(user.metadata.creationTime).toLocaleDateString()}</span> : null}
                        </div>
                      </div>
                    </div>
                    <div className="settings-form-grid">
                      <label>Full Name<input className="settings-input" value={settings.fullName} onChange={(event) => updateSetting('fullName', event.target.value)} maxLength={80} /></label>
                      <label>Email Address<input className="settings-input" value={user?.email || settings.email} disabled /></label>
                    </div>
                  </div>
                ) : null}

                {activeTab === 'resume' ? (
                  <div>
                    <div className="settings-section-header"><div><p className="eyebrow">Resume</p><h2>Resume & Analysis Defaults</h2></div><button type="button" className="text-action-btn" onClick={resetDefaults}>Reset to Default</button></div>
                    <div className="settings-form-grid">
                      <label>Default Target Company<select value={settings.defaultCompany} onChange={(event) => updateSetting('defaultCompany', event.target.value)}>{['Google','Microsoft','Amazon','Meta','Netflix','Infosys','TCS','Wipro','Accenture'].map((value) => <option key={value}>{value}</option>)}</select></label>
                      <label>Default Target Role<select value={settings.defaultRole} onChange={(event) => updateSetting('defaultRole', event.target.value)}>{['Software Engineer','AI/ML Engineer','Data Scientist','Frontend Developer','Backend Developer','Full Stack Developer','Cloud Engineer','DevOps Engineer'].map((value) => <option key={value}>{value}</option>)}</select></label>
                      <label>Resume Tone<select value={settings.resumeTone} onChange={(event) => updateSetting('resumeTone', event.target.value)}>{['Professional','Concise','Technical','Leadership','Student Friendly'].map((value) => <option key={value}>{value}</option>)}</select></label>
                      <label>Analysis Depth<select value={settings.analysisDepth} onChange={(event) => updateSetting('analysisDepth', event.target.value)}>{['Quick','Detailed','Expert'].map((value) => <option key={value}>{value}</option>)}</select></label>
                    </div>
                    <p className="settings-note">Company and role defaults apply to resume analysis. Resume tone is passed to optimized resume generation; analysis depth controls the detail requested from the analysis workflow.</p>
                  </div>
                ) : null}

                {activeTab === 'ai' ? (
                  <div>
                    <div className="settings-section-header"><div><p className="eyebrow">AI</p><h2>AI & Workflow Preferences</h2></div><span>Account-scoped behavior</span></div>
                    <div className="settings-toggle-list">
                      <label className="settings-toggle-row"><div><strong>Auto-save Reports</strong><span>Save generated analysis records to browser history.</span></div><input type="checkbox" checked={settings.autoSaveReports} onChange={(event) => updateSetting('autoSaveReports', event.target.checked)} /></label>
                      <label className="settings-toggle-row"><div><strong>Show AI Suggestions</strong><span>Show or hide AI recommendations in account report views.</span></div><input type="checkbox" checked={settings.showAiSuggestions} onChange={(event) => updateSetting('showAiSuggestions', event.target.checked)} /></label>
                      <label className="settings-toggle-row"><div><strong>Include Skill Roadmap</strong><span>Show or hide skill-gap and roadmap guidance in account reports.</span></div><input type="checkbox" checked={settings.includeSkillRoadmap} onChange={(event) => updateSetting('includeSkillRoadmap', event.target.checked)} /></label>
                      <label className="settings-toggle-row"><div><strong>Store Local History</strong><span>Keep report and analysis history in this account’s browser storage.</span></div><input type="checkbox" checked={settings.storeLocalHistory} onChange={(event) => updateSetting('storeLocalHistory', event.target.checked)} /></label>
                    </div>
                  </div>
                ) : null}

                {activeTab === 'privacy' ? (
                  <div>
                    <div className="settings-section-header"><div><p className="eyebrow">Privacy</p><h2>Privacy & Data</h2></div><span>Browser-local account data</span></div>
                    <div className="settings-danger-grid">
                      <div className="settings-data-card"><span className="settings-data-icon">▦</span><h3>View Storage</h3><p>Review available account-scoped categories and counts.</p><button type="button" className="secondary-btn" onClick={() => setStorageOpen((open) => !open)}>{storageOpen ? 'Hide Storage' : 'View Storage'}</button></div>
                      <div className="settings-data-card"><span className="settings-data-icon">⇩</span><h3>Export My Data</h3><p>Download supported profile, preferences, reports, and resume records as JSON.</p><button type="button" className="secondary-btn" onClick={exportData}>Export Data</button></div>
                      <div className="settings-data-card"><span className="settings-data-icon">⌫</span><h3>Clear Analysis History</h3><p>Remove current account history and saved reports only.</p><button type="button" className="danger-outline-btn" onClick={clearAnalysisHistory}>Clear History</button></div>
                      <div className="settings-data-card"><span className="settings-data-icon">▱</span><h3>Delete Created Resumes</h3><p>Remove resume records associated with this account.</p><button type="button" className="danger-outline-btn" onClick={deleteCreatedResumes}>Delete Resumes</button></div>
                      <div className="settings-data-card settings-data-card-wide"><span className="settings-data-icon">↻</span><h3>Reset Workspace</h3><p>Reset workspace records and supported preferences for this account.</p><button type="button" className="danger-btn" onClick={resetWorkspace}>Reset Workspace</button></div>
                    </div>
                    {storageOpen ? <div className="settings-storage-panel"><strong>Current account storage</strong><div><span>Resumes: {storageCounts.resumes}</span><span>Reports/history: {storageCounts.reports}</span><span>Saved preferences: {storageCounts.preferences}</span><span>Roadmap record: {storageCounts.roadmap}</span></div><p>Counts are browser-local estimates. Firebase authentication credentials and cloud-only account records are not included.</p></div> : null}
                  </div>
                ) : null}

                {activeTab === 'notifications' ? <div className="settings-info-card"><p className="eyebrow">Notifications</p><h2>Notifications</h2><p>No in-app notification channel or email delivery workflow is currently implemented. This page does not send or imply email notifications.</p></div> : null}
                {activeTab === 'appearance' ? <div className="settings-info-card"><p className="eyebrow">Appearance</p><h2>Dark Appearance</h2><p>The application uses its existing dark glass theme consistently. A separate theme selector is not available because no alternate global theme is currently implemented.</p></div> : null}
                {activeTab === 'advanced' ? <div className="settings-info-card"><p className="eyebrow">Advanced</p><h2>Workspace Maintenance</h2><p>Destructive workspace actions are available in Privacy & Data. Each operation requires confirmation and affects only the signed-in account.</p><button type="button" className="secondary-btn" onClick={() => setActiveTab('privacy')}>Open Privacy & Data</button></div> : null}

                <div className="settings-footer-actions"><span className={isDirty ? 'settings-unsaved visible' : 'settings-unsaved'}>{isDirty ? 'Unsaved changes' : 'All changes saved'}</span><button type="button" className="secondary-btn" onClick={cancelChanges} disabled={!isDirty}>Cancel</button><button type="button" className="primary-btn" onClick={handleSave} disabled={saving || !isDirty}>{saving ? 'Saving...' : 'Save Settings'}</button></div>
              </section>
            </div>
          </section>
        </div>
        {confirmation ? <div className="settings-confirm-backdrop" role="presentation"><div className="settings-confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="settings-confirm-title"><p className="eyebrow">Confirm action</p><h2 id="settings-confirm-title">{confirmation.title}</h2><p>{confirmation.body}</p><div><button type="button" className="secondary-btn" onClick={() => setConfirmation(null)}>Cancel</button><button type="button" className={confirmation.danger ? 'danger-btn' : 'primary-btn'} onClick={confirmation.action}>{confirmation.label}</button></div></div></div> : null}
      </main>
    </AuthGuard>
  )
}
