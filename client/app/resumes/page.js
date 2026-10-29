'use client'


import { accountStorage as localStorage } from '../../lib/accountStorage.js'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  FiAlertTriangle,
  FiBarChart2,
  FiCheckCircle,
  FiCopy,
  FiDownload,
  FiEye,
  FiFileText,
  FiMoreVertical,
  FiPlusCircle,
  FiTrash2,
  FiUpload,
  FiX
} from 'react-icons/fi'

import Navbar from '../../components/Navbar'
import AuthGuard from '../../components/AuthGuard'
import UploadBox from '../../components/UploadBox'

const EMPTY_ARRAY = []

function safeArray(value) {
  return Array.isArray(value) ? value : EMPTY_ARRAY
}

function safeParse(value, fallback = EMPTY_ARRAY) {
  try {
    const parsed = JSON.parse(value)
    return parsed ?? fallback
  } catch {
    return fallback
  }
}

function getDateValue(resume) {
  return resume?.updatedAt || resume?.createdAt || 0
}

function getResumeTitle(resume) {
  return (
    resume?.title ||
    resume?.resumeTitle ||
    resume?.name ||
    'Improved Resume'
  )
}

function getResumeRole(resume) {
  return (
    resume?.targetRole ||
    resume?.role ||
    resume?.selectedRole ||
    'Target Role'
  )
}

function getResumeCompany(resume) {
  return (
    resume?.targetCompany ||
    resume?.company ||
    resume?.selectedCompany ||
    'Target Company'
  )
}

function getResumeSkills(resume) {
  if (Array.isArray(resume?.skills)) return resume.skills.filter(Boolean)
  if (Array.isArray(resume?.detectedSkills)) return resume.detectedSkills.filter(Boolean)

  if (typeof resume?.skills === 'string') {
    return resume.skills
      .split(',')
      .map((skill) => skill.trim())
      .filter(Boolean)
  }

  return []
}

function getResumeSummary(resume) {
  return (
    resume?.summary ||
    resume?.profileSummary ||
    resume?.aiSummary ||
    resume?.resumeText?.slice(0, 180) ||
    'No summary available yet.'
  )
}

function getScoreFromResume(resume) {
  const candidates = [
    resume?.atsScore,
    resume?.score,
    resume?.overallScore,
    resume?.analysis?.atsScore,
    resume?.analysis?.score,
    resume?.result?.atsScore,
    resume?.result?.score
  ]

  for (const candidate of candidates) {
    const number = Number(candidate)
    if (Number.isFinite(number) && number > 0) {
      return Math.max(0, Math.min(100, Math.round(number)))
    }
  }

  return null
}

function getCompletion(resume) {
  const fields = [
    resume?.title || resume?.resumeTitle || resume?.name,
    resume?.targetRole || resume?.role || resume?.selectedRole,
    resume?.targetCompany || resume?.company || resume?.selectedCompany,
    resume?.summary || resume?.profileSummary || resume?.aiSummary,
    getResumeSkills(resume).length,
    resume?.experience || resume?.workExperience,
    resume?.projects || resume?.projectDetails,
    resume?.education
  ]

  const completed = fields.filter((value) => {
    if (typeof value === 'number') return value > 0
    return String(value || '').trim().length > 0
  }).length

  return Math.round((completed / fields.length) * 100)
}

function formatDate(value) {
  if (!value) return 'Unknown date'

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Unknown date'

  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  })
}

function relativeUpdated(value) {
  if (!value) return 'Updated recently'

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Updated recently'

  const diff = Date.now() - date.getTime()
  const hours = Math.floor(diff / (1000 * 60 * 60))
  const days = Math.floor(hours / 24)

  if (hours < 1) return 'Updated just now'
  if (hours < 24) return `Updated ${hours}h ago`
  if (days === 1) return 'Updated yesterday'
  if (days < 30) return `Updated ${days}d ago`

  return `Updated ${formatDate(value)}`
}

function getScoreState(score) {
  if (score === null) {
    return {
      label: 'Not analyzed',
      icon: FiBarChart2,
      tone: 'neutral'
    }
  }

  if (score >= 85) {
    return {
      label: 'ATS Score Excellent',
      icon: FiCheckCircle,
      tone: 'success'
    }
  }

  if (score >= 60) {
    return {
      label: 'Needs Optimization',
      icon: FiAlertTriangle,
      tone: 'warning'
    }
  }

  return {
    label: 'Needs Attention',
    icon: FiAlertTriangle,
    tone: 'danger'
  }
}

function ScoreGauge({ score }) {
  const value = score ?? 0
  const circumference = 2 * Math.PI * 15.9155
  const dash = (value / 100) * circumference

  return (
    <div className={`resume-score-gauge ${score === null ? 'is-empty' : ''}`}>
      <svg viewBox="0 0 36 36" aria-hidden="true">
        <circle
          className="resume-gauge-track"
          cx="18"
          cy="18"
          r="15.9155"
          fill="none"
          strokeWidth="3"
        />
        <circle
          className="resume-gauge-value"
          cx="18"
          cy="18"
          r="15.9155"
          fill="none"
          strokeWidth="3"
          strokeDasharray={`${dash} ${circumference}`}
        />
      </svg>
      <span>{score === null ? '—' : score}</span>
    </div>
  )
}

export default function ResumesPage() {
  const router = useRouter()
  const [resumes, setResumes] = useState([])
  const [analysisHistory, setAnalysisHistory] = useState([])
  const [openMenu, setOpenMenu] = useState(null)
  const [showUpload, setShowUpload] = useState(false)
  const [toast, setToast] = useState(null)
  const [analysisMeta, setAnalysisMeta] = useState({
    company: '',
    role: '',
    jobDescription: ''
  })

  const loadResumes = () => {
    try {
      const saved = safeArray(
        safeParse(localStorage.getItem('resumemind_saved_resumes') || '[]')
      )
      const created = safeArray(
        safeParse(localStorage.getItem('resumemind_created_resumes') || '[]')
      )

      const unique = [...saved, ...created].filter((resume, index, all) => {
        const id = resume?.id || `${getResumeTitle(resume)}-${index}`
        return index === all.findIndex((item, itemIndex) => {
          const itemId = item?.id || `${getResumeTitle(item)}-${itemIndex}`
          return itemId === id
        })
      })

      unique.sort((a, b) => {
        return new Date(getDateValue(b)).getTime() - new Date(getDateValue(a)).getTime()
      })

      setResumes(unique)
    } catch (error) {
      console.error('Failed to load resumes:', error)
      setResumes([])
    }
  }

  useEffect(() => {
    loadResumes()
    loadAnalysisHistory()

    const sync = () => {
      loadResumes()
      loadAnalysisHistory()
    }
    window.addEventListener('storage', sync)
    window.addEventListener('focus', sync)

    return () => {
      window.removeEventListener('storage', sync)
      window.removeEventListener('focus', sync)
    }
  }, [])

  const loadAnalysisHistory = () => {
    try {
      const history = safeArray(
        safeParse(localStorage.getItem('resumemind_analysis_history') || '[]')
      )
      setAnalysisHistory(history)
    } catch (error) {
      console.error('Failed to load analysis history:', error)
      setAnalysisHistory([])
    }
  }

  const showToast = (message, type = 'success') => {
    setToast({ message, type })
    window.setTimeout(() => setToast(null), 2400)
  }

  const reports = analysisHistory

  const getResumeScore = (resume) => {
    const direct = getScoreFromResume(resume)
    if (direct !== null) return direct

    const title = getResumeTitle(resume).toLowerCase()
    const role = getResumeRole(resume).toLowerCase()
    const company = getResumeCompany(resume).toLowerCase()

    const matchingReport = reports.find((report) => {
      const result = report?.result || report || {}
      const meta = report?.meta || {}
      const reportTitle = String(
        meta.fileName || result.fileName || result.title || ''
      ).toLowerCase()
      const reportRole = String(
        meta.role || result.role || result.selectedRole || ''
      ).toLowerCase()
      const reportCompany = String(
        meta.company || result.company || result.selectedCompany || ''
      ).toLowerCase()

      return (
        (reportTitle && (reportTitle === title || reportTitle.includes(title) || title.includes(reportTitle))) ||
        (reportRole === role && reportCompany === company)
      )
    })

    if (!matchingReport) return null
    return getScoreFromResume(matchingReport?.result || matchingReport)
  }

  const persistResumes = (nextResumes) => {
    localStorage.setItem('resumemind_saved_resumes', JSON.stringify(nextResumes))
    localStorage.setItem('resumemind_created_resumes', JSON.stringify(nextResumes))
    setResumes(nextResumes)
    window.dispatchEvent(new Event('resumemind:workspace-updated'))
  }

  const openEditor = (resume) => {
    localStorage.setItem('resumemind_selected_resume', JSON.stringify(resume))
    localStorage.setItem('resumemind_editor_resume', JSON.stringify(resume))
    router.push(`/resumes/${encodeURIComponent(String(resume.id))}/edit`)
  }

  const duplicateResume = (resume) => {
    const now = new Date().toISOString()
    const copy = {
      ...resume,
      id: `resume_${Date.now()}`,
      title: `${getResumeTitle(resume)} Copy`,
      createdAt: now,
      updatedAt: now
    }

    persistResumes([copy, ...resumes])
    setOpenMenu(null)
    showToast('Resume duplicated successfully')
  }

  const deleteResume = (resume) => {
    const title = getResumeTitle(resume)
    const confirmed = window.confirm(`Delete “${title}”? This action cannot be undone.`)
    if (!confirmed) return

    const next = resumes.filter((item) => item.id !== resume.id)
    persistResumes(next)
    setOpenMenu(null)
    showToast('Resume deleted successfully')
  }

  const downloadResume = (resume) => {
    const skills = getResumeSkills(resume)
    const content = `
${getResumeTitle(resume)}

Target Role: ${getResumeRole(resume)}
Target Company: ${getResumeCompany(resume)}
Created: ${formatDate(resume.createdAt)}
Updated: ${formatDate(resume.updatedAt)}

SUMMARY
${getResumeSummary(resume)}

SKILLS
${skills.length ? skills.join(', ') : 'No skills added.'}

EXPERIENCE
${resume.experience || resume.workExperience || 'No experience added.'}

PROJECTS
${resume.projects || resume.projectDetails || 'No projects added.'}

EDUCATION
${resume.education || 'No education added.'}

CERTIFICATIONS
${resume.certifications || 'No certifications added.'}

ACHIEVEMENTS
${resume.achievements || 'No achievements added.'}

RESUME TEXT
${resume.resumeText || resume.fullResume || 'No resume text available.'}
`

    const blob = new Blob([content.trim()], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `${getResumeTitle(resume).replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '') || 'resume'}.txt`
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)

    showToast('Resume downloaded successfully')
  }

  const handleAnalyze = (resume) => {
    localStorage.setItem('resumemind_selected_resume', JSON.stringify(resume))
    setOpenMenu(null)
    setShowUpload(true)
  }

  return (
    <AuthGuard>
      <div className="resumes-page">
        <Navbar />

        {toast ? (
          <div className={`resumes-toast ${toast.type}`} role="status">
            {toast.message}
          </div>
        ) : null}

        <main className="resumes-main">
          <header className="resumes-header">
            <div>
              <h1>My Resumes</h1>
              <p>Manage and analyze your tailored resumes.</p>
            </div>

            <div className="resumes-header-actions">
              <button
                type="button"
                className="resumes-btn resumes-btn-secondary"
                onClick={() => setShowUpload(true)}
              >
                <FiUpload aria-hidden="true" />
                Upload Resume
              </button>

              <Link href="/editor" className="resumes-btn resumes-btn-primary">
                <FiPlusCircle aria-hidden="true" />
                Create Resume
              </Link>

              <Link href="/editor?mode=wizard" className="resumes-btn resumes-btn-secondary">
                Build with AI
              </Link>
            </div>
          </header>

          {resumes.length > 0 ? (
            <section className="resumes-grid" aria-label="Saved resumes">
              {resumes.map((resume) => {
                const score = getResumeScore(resume)
                const state = getScoreState(score)
                const StateIcon = state.icon
                const completion = getCompletion(resume)
                const skills = getResumeSkills(resume)

                return (
                  <article
                    className={`resume-card ${score !== null && score >= 85 ? 'resume-card-highlight' : ''}`}
                    key={resume.id || getResumeTitle(resume)}
                  >
                    {score !== null && score >= 85 ? (
                      <span className="resume-card-accent" aria-hidden="true" />
                    ) : null}

                    <div className="resume-card-top">
                      <div className="resume-card-title-wrap">
                        <h2>{getResumeTitle(resume)}</h2>
                        <p>Target: {getResumeCompany(resume)} / {getResumeRole(resume)}</p>
                      </div>

                      <div className="resume-menu-wrap">
                        <button
                          type="button"
                          className="resume-icon-button"
                          aria-label={`More actions for ${getResumeTitle(resume)}`}
                          aria-expanded={openMenu === resume.id}
                          onClick={() => setOpenMenu(openMenu === resume.id ? null : resume.id)}
                        >
                          <FiMoreVertical aria-hidden="true" />
                        </button>

                        {openMenu === resume.id ? (
                          <div className="resume-menu">
                            <button type="button" onClick={() => openEditor(resume)}>
                              <FiEye /> Open editor
                            </button>
                            <button
                              type="button"
                              onClick={() => router.push(`/resumes/${encodeURIComponent(String(resume.id))}/preview`)}
                            >
                              <FiFileText /> Preview
                            </button>
                            <button type="button" onClick={() => duplicateResume(resume)}>
                              <FiCopy /> Duplicate
                            </button>
                            <button type="button" onClick={() => downloadResume(resume)}>
                              <FiDownload /> Download
                            </button>
                            <button type="button" className="danger" onClick={() => deleteResume(resume)}>
                              <FiTrash2 /> Delete
                            </button>
                          </div>
                        ) : null}
                      </div>
                    </div>

                    <div className="resume-score-row">
                      <ScoreGauge score={score} />

                      <div className="resume-score-copy">
                        <div className={`resume-status ${state.tone}`}>
                          <StateIcon aria-hidden="true" />
                          <span>{state.label}</span>
                        </div>
                        <p>
                          {completion}% Completion <span>•</span> {relativeUpdated(getDateValue(resume))}
                        </p>
                      </div>
                    </div>

                    {skills.length > 0 ? (
                      <div className="resume-card-skills" aria-label="Resume skills">
                        {skills.slice(0, 4).map((skill, index) => (
                          <span key={`${skill}-${index}`}>{skill}</span>
                        ))}
                        {skills.length > 4 ? <span>+{skills.length - 4}</span> : null}
                      </div>
                    ) : null}

                    <div className="resume-card-actions">
                      <button type="button" onClick={() => openEditor(resume)}>
                        <FiEye aria-hidden="true" />
                        <span>Open</span>
                      </button>
                      <button type="button" className="analyze-action" onClick={() => handleAnalyze(resume)}>
                        <FiBarChart2 aria-hidden="true" />
                        <span>Analyze</span>
                      </button>
                      <button type="button" onClick={() => downloadResume(resume)}>
                        <FiDownload aria-hidden="true" />
                        <span>Download</span>
                      </button>
                      <button type="button" className="delete-action" onClick={() => deleteResume(resume)}>
                        <FiTrash2 aria-hidden="true" />
                        <span>Delete</span>
                      </button>
                    </div>
                  </article>
                )
              })}

              <button
                type="button"
                className="create-resume-card"
                onClick={() => router.push('/editor')}
              >
                <span className="create-resume-icon">
                  <FiPlusCircle aria-hidden="true" />
                </span>
                <strong>Create New Resume</strong>
                <span>Start from scratch or import your LinkedIn profile.</span>
              </button>
            </section>
          ) : (
            <section className="resumes-empty">
              <div className="resumes-empty-icon">
                <FiFileText aria-hidden="true" />
              </div>
              <h2>No resumes yet</h2>
              <p>Upload a resume for AI analysis or create an ATS-friendly resume from scratch.</p>
              <div className="resumes-empty-actions">
                <button type="button" className="resumes-btn resumes-btn-secondary" onClick={() => setShowUpload(true)}>
                  <FiUpload /> Upload Resume
                </button>
                <Link href="/editor" className="resumes-btn resumes-btn-primary">
                  <FiPlusCircle /> Create Resume
                </Link>
              </div>
            </section>
          )}
        </main>

        <footer className="resumes-footer">
          <div className="resumes-footer-inner">
            <div className="resumes-footer-brand">
              <strong>ResumeMind AI</strong>
              <span>© 2024 ResumeMind AI. All rights reserved.</span>
            </div>

            <div>
              <Link href="/dashboard">Dashboard</Link>
              <Link href="/templates">Templates</Link>
              <Link href="/company-match">Match</Link>
            </div>
            <div>
              <Link href="/report">Reports</Link>
              <Link href="/report/history">History</Link>
              <Link href="/skills">Skills</Link>
            </div>
            <div>
              <Link href="/roadmap">Roadmap</Link>
              <Link href="/profile">Profile</Link>
              <Link href="/settings">Settings</Link>
            </div>
            <div>
              <Link href="/">About</Link>
              <Link href="/">Privacy</Link>
              <Link href="/">Terms</Link>
            </div>
          </div>
        </footer>

        {showUpload ? (
          <div
            className="resumes-modal-backdrop"
            role="presentation"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) setShowUpload(false)
            }}
          >
            <div className="resumes-upload-modal" role="dialog" aria-modal="true" aria-labelledby="resumes-upload-title">
              <div className="resumes-upload-modal-head">
                <div>
                  <span>Resume Analysis</span>
                  <h2 id="resumes-upload-title">Upload & Analyze Resume</h2>
                  <p>Upload a PDF and choose the target company and role for your AI analysis.</p>
                </div>
                <button type="button" className="resume-icon-button" aria-label="Close upload dialog" onClick={() => setShowUpload(false)}>
                  <FiX />
                </button>
              </div>

              <div className="resumes-upload-modal-body">
                <UploadBox
                  setResult={() => {}}
                  setAnalysisMeta={setAnalysisMeta}
                  analysisMeta={analysisMeta}
                  onAnalysisComplete={(report) => {
                    setShowUpload(false)
                    loadResumes()
                    if (report?.id) router.push(`/report/${report.id}`)
                  }}
                />
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </AuthGuard>
  )
}
