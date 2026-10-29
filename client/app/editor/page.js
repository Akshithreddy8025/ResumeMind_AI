'use client'


import { accountStorage as localStorage } from '../../lib/accountStorage.js'
import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'

import Navbar from '../../components/Navbar'
import AuthGuard from '../../components/AuthGuard'
import ResumeBuilderWizard from '../../components/ResumeBuilderWizard'

const emptyResume = {
  id: '',
  title: '',
  targetRole: '',
  targetCompany: '',
  summary: '',
  skills: '',
  experience: '',
  projects: '',
  education: '',
  certifications: '',
  achievements: '',
  resumeText: '',
  createdAt: '',
  updatedAt: ''
}

function formatEditableText(value) {
  if (value === null || value === undefined) return ''
  if (typeof value === 'string' || typeof value === 'number') return String(value)
  if (Array.isArray(value)) {
    return value.map(formatEditableText).filter(Boolean).join('\n')
  }
  if (typeof value === 'object') {
    return Object.entries(value)
      .map(([key, item]) => {
        const content = formatEditableText(item)
        return content ? `${key}: ${content}` : ''
      })
      .filter(Boolean)
      .join('\n')
  }
  return ''
}

function formatSkills(value) {
  if (Array.isArray(value)) return value.filter(Boolean).join(', ')
  if (value && typeof value === 'object') {
    return Object.values(value)
      .flatMap((group) => Array.isArray(group) ? group : [])
      .filter(Boolean)
      .join(', ')
  }
  return formatEditableText(value)
}

export default function ResumeEditorPage() {
  const [resume, setResume] = useState(emptyResume)
  const [savedResumes, setSavedResumes] = useState([])
  const [toast, setToast] = useState(null)
  const [activeTab, setActiveTab] = useState('summary')
  const [isDirty, setIsDirty] = useState(false)
  const [builderContext, setBuilderContext] = useState(null)
  const [routeModeResolved, setRouteModeResolved] = useState(false)
  const [editorLoadError, setEditorLoadError] = useState('')
  const [saveError, setSaveError] = useState('')

  useEffect(() => {
    loadEditorResume()
    loadSavedResumes()
  }, [])

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const reportId = params.get('reportId')
    if (params.get('mode') !== 'wizard' && !reportId) {
      setRouteModeResolved(true)
      return
    }

    const readArray = (key) => {
      try {
        const value = JSON.parse(localStorage.getItem(key) || '[]')
        return Array.isArray(value) ? value.filter((item) => item && typeof item === 'object') : []
      } catch (error) {
        console.error(`Unable to load ${key} for resume building:`, error)
        return []
      }
    }

    let report = null
    if (reportId) {
      const reports = [
        ...readArray('resumemind_saved_reports'),
        ...readArray('resumemind_analysis_history')
      ]
      report = reports.find((item) => String(item.id) === reportId) || null
    } else {
      try {
        const latest = JSON.parse(localStorage.getItem('resumemind_latest_analysis') || 'null')
        report = latest && typeof latest === 'object' && !Array.isArray(latest) ? latest : null
      } catch (error) {
        console.error('Unable to load the latest analysis for resume building:', error)
      }
    }

    setBuilderContext({ reportId, report })
    setRouteModeResolved(true)
  }, [])

  const safeArray = (value) => {
    return Array.isArray(value) ? value : []
  }

  const showToast = (message, type = 'success') => {
    setToast({ message, type })

    setTimeout(() => {
      setToast(null)
    }, 2600)
  }

  const normalizeResume = (item = {}) => {
    const data = item.data && typeof item.data === 'object' ? item.data : item
    const skillsValue = formatSkills(data.skills || item.skills || item.detectedSkills)

    return {
      ...item,
      id: item.id || '',
      title: item.title || item.resumeTitle || data.resumeTitle || data.title || item.name || '',
      targetRole:
        item.targetRole ||
        item.role ||
        item.selectedRole ||
        data.targetRole ||
        data.role ||
        '',
      targetCompany:
        item.targetCompany ||
        item.company ||
        item.selectedCompany ||
        data.targetCompany ||
        data.company ||
        '',
      summary:
        data.professionalSummary ||
        data.summary ||
        data.profileSummary ||
        item.summary ||
        item.profileSummary ||
        item.aiSummary ||
        '',
      skills: skillsValue,
      experience: formatEditableText(data.experience || item.experience || item.workExperience),
      projects: formatEditableText(data.projects || item.projects || item.projectDetails),
      education: formatEditableText(data.education || item.education),
      certifications: formatEditableText(data.certifications || item.certifications),
      achievements: formatEditableText(data.achievements || item.achievements),
      resumeText:
        data.resumeText ||
        data.fullResume ||
        item.resumeText ||
        item.fullResume ||
        '',
      createdAt:
        item.createdAt ||
        new Date().toISOString(),
      updatedAt:
        item.updatedAt ||
        new Date().toISOString()
    }
  }

  const loadEditorResume = () => {
    try {
      const params = new URLSearchParams(window.location.search)
      if (params.get('mode') === 'wizard' || params.has('reportId')) return

      const resumeId = params.get('resumeId')
      if (resumeId) {
        const stored = [
          ...JSON.parse(localStorage.getItem('resumemind_saved_resumes') || '[]'),
          ...JSON.parse(localStorage.getItem('resumemind_created_resumes') || '[]')
        ]
        if (!Array.isArray(stored)) {
          throw new Error('Saved resume data is invalid.')
        }
        const selected = stored.find((item) => String(item?.id) === resumeId)
        if (!selected) {
          setResume({ ...emptyResume, id: resumeId })
          setEditorLoadError('This resume is no longer available in the saved workspace.')
          return
        }
        setResume(normalizeResume(selected))
        return
      }

      const editorResume = JSON.parse(
        localStorage.getItem('resumemind_editor_resume') || 'null'
      )

      const selectedResume = JSON.parse(
        localStorage.getItem('resumemind_selected_resume') || 'null'
      )

      const latestAnalysis = JSON.parse(
        localStorage.getItem('resumemind_latest_analysis') || 'null'
      )

      const latestMeta = JSON.parse(
        localStorage.getItem('resumemind_latest_meta') || 'null'
      )

      if (editorResume) {
        setResume(normalizeResume(editorResume))
        return
      }

      if (selectedResume) {
        setResume(normalizeResume(selectedResume))
        return
      }

      if (latestAnalysis) {
        const result = latestAnalysis.result || latestAnalysis

        const generatedResume = {
          id: `resume_${Date.now()}`,
          title: `${latestMeta?.role || result.role || 'Improved'} Resume`,
          targetRole: latestMeta?.role || result.role || '',
          targetCompany: latestMeta?.company || result.company || '',
          summary:
            result.improvedSummary ||
            result.summary ||
            result.aiSummary ||
            '',
          skills: [
            ...(Array.isArray(result.matchedSkills) ? result.matchedSkills : []),
            ...(Array.isArray(result.skills) ? result.skills : [])
          ].join(', '),
          experience:
            result.improvedExperience ||
            result.experience ||
            '',
          projects:
            result.improvedProjects ||
            result.projects ||
            '',
          education: result.education || '',
          certifications: result.certifications || '',
          achievements: result.achievements || '',
          resumeText:
            result.improvedResume ||
            result.resumeText ||
            '',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        }

        setResume(normalizeResume(generatedResume))
        return
      }

      setResume({
        ...emptyResume,
        id: `resume_${Date.now()}`,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      })
    } catch (error) {
      console.error('Failed to load editor resume:', error)
      setEditorLoadError('Saved resume data could not be loaded. Please return to the resume workspace.')

      setResume({
        ...emptyResume,
        id: `resume_${Date.now()}`,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      })
    }
  }

  const loadSavedResumes = () => {
    try {
      const saved = JSON.parse(
        localStorage.getItem('resumemind_saved_resumes') || '[]'
      )

      const created = JSON.parse(
        localStorage.getItem('resumemind_created_resumes') || '[]'
      )

      const combined = [
        ...safeArray(saved),
        ...safeArray(created)
      ]

      const unique = combined.filter((item, index, array) => {
        return index === array.findIndex((entry) => entry.id === item.id)
      })

      setSavedResumes(unique)
    } catch (error) {
      console.error('Failed to load saved resumes:', error)
      setSavedResumes([])
    }
  }

  const updateField = (field, value) => {
    setResume((previous) => ({
      ...previous,
      [field]: value,
      updatedAt: new Date().toISOString()
    }))

    setIsDirty(true)
  }

  const getSkillsArray = (value = resume.skills) => {
    if (Array.isArray(value)) return value

    return String(value || '')
      .split(',')
      .map((skill) => skill.trim())
      .filter(Boolean)
  }

  const getResumeTitle = () => {
    return resume.title || 'Untitled Resume'
  }

  const buildResumeRecord = (id, createdAt, updatedAt) => {
    const record = {
      ...resume,
      id,
      title: resume.title || 'Improved Resume',
      skills: getSkillsArray(),
      createdAt: createdAt || resume.createdAt || updatedAt,
      updatedAt
    }

    if (resume.data && typeof resume.data === 'object') {
      record.data = {
        ...resume.data,
        resumeTitle: record.title,
        targetRole: record.targetRole,
        targetCompany: record.targetCompany,
        professionalSummary: record.summary,
        skills: record.skills,
        experience: record.experience,
        projects: record.projects,
        education: record.education,
        certifications: record.certifications,
        achievements: record.achievements,
        resumeText: record.resumeText
      }
    }

    return record
  }

  const saveResumeToStorage = (items) => {
    localStorage.setItem(
      'resumemind_saved_resumes',
      JSON.stringify(items)
    )


    setSavedResumes(items)
    window.dispatchEvent(new Event('resumemind:workspace-updated'))
  }

  const saveResume = () => {
    try {
      const now = new Date().toISOString()
      const resumeToSave = buildResumeRecord(resume.id || `resume_${Date.now()}`, resume.createdAt || now, now)
      const existing = savedResumes.filter((item) => item.id !== resumeToSave.id)
      const updatedResumes = [resumeToSave, ...existing]

      saveResumeToStorage(updatedResumes)
      localStorage.setItem('resumemind_editor_resume', JSON.stringify(resumeToSave))
      setResume(normalizeResume(resumeToSave))
      setIsDirty(false)
      setEditorLoadError('')
      setSaveError('')
      showToast('Resume saved successfully')
    } catch (error) {
      console.error('Unable to save resume:', error)
      setSaveError('Unable to save this resume in browser storage. Check available storage and try again.')
    }
  }

  const saveAsNewVersion = () => {
    try {
      const now = new Date().toISOString()
      const newVersion = buildResumeRecord(`resume_${Date.now()}`, now, now)
      newVersion.title = `${resume.title || 'Improved Resume'} Version`
      if (newVersion.data && typeof newVersion.data === 'object') {
        newVersion.data = { ...newVersion.data, resumeTitle: newVersion.title }
      }

      const updatedResumes = [newVersion, ...savedResumes]
      saveResumeToStorage(updatedResumes)
      localStorage.setItem('resumemind_editor_resume', JSON.stringify(newVersion))
      setResume(normalizeResume(newVersion))
      setIsDirty(false)
      setSaveError('')
      showToast('New resume version saved')
    } catch (error) {
      console.error('Unable to save resume version:', error)
      setSaveError('Unable to save a new resume version in browser storage. Check available storage and try again.')
    }
  }

  const clearEditor = () => {
    const confirmClear = window.confirm(
      'Clear the editor? Unsaved changes will be lost.'
    )

    if (!confirmClear) return

    const freshResume = {
      ...emptyResume,
      id: `resume_${Date.now()}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }

    localStorage.removeItem('resumemind_editor_resume')
    localStorage.removeItem('resumemind_selected_resume')

    setResume(freshResume)
    setIsDirty(false)
    showToast('Editor cleared')
  }

  const downloadResume = () => {
    const content = `
${getResumeTitle()}

Target Role: ${resume.targetRole || 'Not selected'}
Target Company: ${resume.targetCompany || 'Not selected'}

SUMMARY
${resume.summary || 'No summary added.'}

SKILLS
${getSkillsArray().join(', ') || 'No skills added.'}

EXPERIENCE
${resume.experience || 'No experience added.'}

PROJECTS
${resume.projects || 'No projects added.'}

EDUCATION
${resume.education || 'No education added.'}

CERTIFICATIONS
${resume.certifications || 'No certifications added.'}

ACHIEVEMENTS
${resume.achievements || 'No achievements added.'}

FULL RESUME TEXT
${resume.resumeText || 'No resume text added.'}
`

    const blob = new Blob([content.trim()], {
      type: 'text/plain;charset=utf-8'
    })

    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')

    link.href = url
    link.download = `${getResumeTitle().replace(/[^a-z0-9]/gi, '-')}.txt`
    link.click()

    URL.revokeObjectURL(url)

    showToast('Resume downloaded successfully')
  }

  const resumeCompleteness = useMemo(() => {
    const fields = [
      resume.title,
      resume.targetRole,
      resume.targetCompany,
      resume.summary,
      resume.skills,
      resume.experience,
      resume.projects,
      resume.education
    ]

    const completed = fields.filter((field) => String(field || '').trim()).length

    return Math.round((completed / fields.length) * 100)
  }, [resume])

  const editorStats = useMemo(() => {
    const skillsCount = getSkillsArray().length

    const wordCount = [
      resume.summary,
      resume.experience,
      resume.projects,
      resume.education,
      resume.certifications,
      resume.achievements,
      resume.resumeText
    ]
      .join(' ')
      .trim()
      .split(/\s+/)
      .filter(Boolean).length

    return {
      skillsCount,
      wordCount,
      completeness: resumeCompleteness
    }
  }, [resume, resumeCompleteness])

  const tabs = [
    {
      id: 'summary',
      label: 'Summary'
    },
    {
      id: 'skills',
      label: 'Skills'
    },
    {
      id: 'experience',
      label: 'Experience'
    },
    {
      id: 'projects',
      label: 'Projects'
    },
    {
      id: 'extra',
      label: 'Extra'
    },
    {
      id: 'preview',
      label: 'Preview'
    }
  ]

  if (!routeModeResolved) {
    return (
      <AuthGuard>
        <main className="page workspace-route" aria-busy="true">
          <div className="container">
            <Navbar />
            <section className="workspace-route__empty" role="status">
              <p>Loading resume editor...</p>
            </section>
          </div>
        </main>
      </AuthGuard>
    )
  }

  if (builderContext) {
    const report = builderContext.report
    const result = report?.result && typeof report.result === 'object'
      ? report.result
      : report || {}
    const meta = report?.meta && typeof report.meta === 'object' ? report.meta : {}

    if (builderContext.reportId && !report) {
      return (
        <AuthGuard>
          <main className="page workspace-route">
            <div className="container">
              <Navbar />
              <section className="workspace-route__empty">
                <h1>Analysis report not found</h1>
                <p>This report is no longer available, so the AI builder cannot use its analysis.</p>
                <div className="workspace-route__actions">
                  <Link className="button" href="/report">Back to reports</Link>
                  <Link className="button secondary-btn" href="/resumes">Resume workspace</Link>
                </div>
              </section>
            </div>
          </main>
        </AuthGuard>
      )
    }

    if (editorLoadError) {
      return (
        <AuthGuard>
          <main className="page workspace-route">
            <div className="container">
              <Navbar />
              <section className="workspace-route__empty" role="alert">
                <h1>Resume unavailable</h1>
                <p>{editorLoadError}</p>
                <div className="workspace-route__actions">
                  <Link className="button" href="/resumes">Back to resumes</Link>
                </div>
              </section>
            </div>
          </main>
        </AuthGuard>
      )
    }

    return (
      <AuthGuard>
        <main className="page workspace-route resume-builder-workspace">
          <div className="glow one" aria-hidden="true" />
          <div className="glow two" aria-hidden="true" />
          <div className="glow three" aria-hidden="true" />
          <div className="container">
            <Navbar />
            <header className="workspace-route__header">
              <p className="workspace-route__eyebrow">Resume workspace</p>
              <h1>AI Resume Builder</h1>
              <p>
                Add only details you can verify. Generated resumes are saved in this browser’s local workspace.
              </p>
              <div className="workspace-route__actions">
                {builderContext.reportId ? (
                  <Link className="button secondary-btn" href={`/report/${encodeURIComponent(builderContext.reportId)}`}>
                    Back to report
                  </Link>
                ) : null}
                <Link className="button secondary-btn" href="/resumes">Back to resumes</Link>
                <Link className="button secondary-btn" href="/editor">Open manual editor</Link>
              </div>
            </header>
            <ResumeBuilderWizard
              analysis={result}
              oldResumeText={result.resumeText || result.originalResumeText || ''}
              targetRole={meta.role || result.selectedRole || result.role || ''}
              targetCompany={meta.company || result.selectedCompany || result.company || ''}
              jobDescription={meta.jobDescription || result.jobDescription || ''}
            />
          </div>
        </main>
      </AuthGuard>
    )
  }

  return (
    <AuthGuard>
      <main className="page">
        <div className="glow one"></div>
        <div className="glow two"></div>
        <div className="glow three"></div>

        <div className="container">
          <Navbar />

          {toast ? (
            <div className={`toast ${toast.type}`}>
              {toast.message}
            </div>
          ) : null}
          {saveError ? <p className="workspace-route__error" role="alert">{saveError}</p> : null}

          <section className="editor-hero">
            <div>
              <span className="eyebrow">
                Resume Editor
              </span>

              <h1>
                Build and improve your resume
              </h1>

              <p>
                Edit your AI-improved resume, save multiple versions, and export a clean resume draft.
              </p>
            </div>

            <div className="hero-actions">
              <Link href="/resumes" className="button secondary-btn">
                Saved Resumes
              </Link>

              <button
                type="button"
                className="button secondary-btn"
                onClick={downloadResume}
              >
                Download TXT
              </button>

              <button
                type="button"
                className="button"
                onClick={saveResume}
              >
                Save Resume
              </button>
            </div>
          </section>

          <section className="editor-stats-grid">
            <div className="card editor-stat-card">
              <span>📄</span>
              <p>Completeness</p>
              <h3>{editorStats.completeness}%</h3>
            </div>

            <div className="card editor-stat-card">
              <span>🧠</span>
              <p>Skills Added</p>
              <h3>{editorStats.skillsCount}</h3>
            </div>

            <div className="card editor-stat-card">
              <span>✍️</span>
              <p>Word Count</p>
              <h3>{editorStats.wordCount}</h3>
            </div>

            <div className="card editor-stat-card">
              <span>💾</span>
              <p>Saved Versions</p>
              <h3>{savedResumes.length}</h3>
            </div>
          </section>

          <section className="editor-layout">
            <aside className="card editor-sidebar">
              <div className="editor-progress">
                <div className="progress-top">
                  <span>Resume completion</span>
                  <strong>{resumeCompleteness}%</strong>
                </div>

                <div className="progress-track">
                  <div
                    className="progress-fill"
                    style={{ width: `${resumeCompleteness}%` }}
                  ></div>
                </div>
              </div>

              <div className="editor-tabs">
                {tabs.map((tab) => (
                  <button
                    type="button"
                    key={tab.id}
                    className={activeTab === tab.id ? 'active' : ''}
                    onClick={() => setActiveTab(tab.id)}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="editor-side-actions">
                <button
                  type="button"
                  onClick={saveResume}
                >
                  Save Current
                </button>

                <button
                  type="button"
                  onClick={saveAsNewVersion}
                >
                  Save New Version
                </button>

                <button
                  type="button"
                  onClick={clearEditor}
                  className="danger-btn"
                >
                  Clear Editor
                </button>
              </div>

              {isDirty ? (
                <p className="editor-unsaved">
                  Unsaved changes detected.
                </p>
              ) : (
                <p className="editor-saved">
                  All changes saved.
                </p>
              )}
            </aside>

            <section className="card editor-panel">
              <div className="editor-basic-grid">
                <div className="form-group">
                  <label>
                    Resume Title
                  </label>

                  <input
                    type="text"
                    placeholder="Example: AI/ML Engineer Resume"
                    value={resume.title}
                    onChange={(event) => updateField('title', event.target.value)}
                  />
                </div>

                <div className="form-group">
                  <label>
                    Target Role
                  </label>

                  <input
                    type="text"
                    placeholder="Example: AIML Engineer"
                    value={resume.targetRole}
                    onChange={(event) => updateField('targetRole', event.target.value)}
                  />
                </div>

                <div className="form-group">
                  <label>
                    Target Company
                  </label>

                  <input
                    type="text"
                    placeholder="Example: Google, Microsoft, Walmart"
                    value={resume.targetCompany}
                    onChange={(event) => updateField('targetCompany', event.target.value)}
                  />
                </div>
              </div>

              {activeTab === 'summary' ? (
                <div className="editor-section">
                  <h2>
                    Professional Summary
                  </h2>

                  <p>
                    Write a short, impact-focused summary for the target role.
                  </p>

                  <textarea
                    rows="10"
                    placeholder="Example: AI/ML Engineer skilled in machine learning, deep learning, NLP, and production-ready model deployment..."
                    value={resume.summary}
                    onChange={(event) => updateField('summary', event.target.value)}
                  />
                </div>
              ) : null}

              {activeTab === 'skills' ? (
                <div className="editor-section">
                  <h2>
                    Skills
                  </h2>

                  <p>
                    Add comma-separated skills. Keep the most role-relevant skills first.
                  </p>

                  <textarea
                    rows="8"
                    placeholder="Python, Machine Learning, Deep Learning, NLP, TensorFlow, PyTorch, SQL..."
                    value={resume.skills}
                    onChange={(event) => updateField('skills', event.target.value)}
                  />

                  <div className="workspace-tags">
                    {getSkillsArray().length > 0 ? (
                      getSkillsArray().map((skill, index) => (
                        <span key={`${skill}-${index}`}>
                          {skill}
                        </span>
                      ))
                    ) : (
                      <span>
                        No skills added yet
                      </span>
                    )}
                  </div>
                </div>
              ) : null}

              {activeTab === 'experience' ? (
                <div className="editor-section">
                  <h2>
                    Experience
                  </h2>

                  <p>
                    Add internships, work experience, responsibilities, and measurable impact.
                  </p>

                  <textarea
                    rows="14"
                    placeholder={`Example:
AI/ML Intern — Company Name
- Built a resume analysis model using NLP and scoring logic.
- Improved keyword matching accuracy by 30%.
- Deployed a Next.js dashboard with Firebase authentication.`}
                    value={resume.experience}
                    onChange={(event) => updateField('experience', event.target.value)}
                  />
                </div>
              ) : null}

              {activeTab === 'projects' ? (
                <div className="editor-section">
                  <h2>
                    Projects
                  </h2>

                  <p>
                    Add strong project bullets with tech stack, problem, solution, and result.
                  </p>

                  <textarea
                    rows="14"
                    placeholder={`Example:
ResumeMind AI
- Built an AI-powered resume analyzer with ATS scoring, company matching, and skill gap detection.
- Used Next.js, Firebase Auth, localStorage workflow, and AI-generated suggestions.
- Added report management, resume editor, and downloadable reports.`}
                    value={resume.projects}
                    onChange={(event) => updateField('projects', event.target.value)}
                  />
                </div>
              ) : null}

              {activeTab === 'extra' ? (
                <div className="editor-section">
                  <h2>
                    Education, Certifications & Achievements
                  </h2>

                  <div className="stacked-fields">
                    <div className="form-group">
                      <label>
                        Education
                      </label>

                      <textarea
                        rows="5"
                        placeholder="Degree, college, year, CGPA..."
                        value={resume.education}
                        onChange={(event) => updateField('education', event.target.value)}
                      />
                    </div>

                    <div className="form-group">
                      <label>
                        Certifications
                      </label>

                      <textarea
                        rows="5"
                        placeholder="AWS, Google Cloud, Coursera, Udemy, NPTEL..."
                        value={resume.certifications}
                        onChange={(event) => updateField('certifications', event.target.value)}
                      />
                    </div>

                    <div className="form-group">
                      <label>
                        Achievements
                      </label>

                      <textarea
                        rows="5"
                        placeholder="Hackathons, awards, publications, leadership..."
                        value={resume.achievements}
                        onChange={(event) => updateField('achievements', event.target.value)}
                      />
                    </div>
                  </div>
                </div>
              ) : null}

              {activeTab === 'preview' ? (
                <div className="editor-section">
                  <h2>
                    Resume Preview
                  </h2>

                  <p>
                    This preview is what gets downloaded as your resume draft.
                  </p>

                  <pre className="editor-preview">
{`${getResumeTitle()}

Target Role: ${resume.targetRole || 'Not selected'}
Target Company: ${resume.targetCompany || 'Not selected'}

SUMMARY
${resume.summary || 'No summary added.'}

SKILLS
${getSkillsArray().join(', ') || 'No skills added.'}

EXPERIENCE
${resume.experience || 'No experience added.'}

PROJECTS
${resume.projects || 'No projects added.'}

EDUCATION
${resume.education || 'No education added.'}

CERTIFICATIONS
${resume.certifications || 'No certifications added.'}

ACHIEVEMENTS
${resume.achievements || 'No achievements added.'}

FULL RESUME TEXT
${resume.resumeText || 'No resume text added.'}`}
                  </pre>
                </div>
              ) : null}
            </section>
          </section>
        </div>
      </main>
    </AuthGuard>
  )
}