'use client'


import { accountStorage as localStorage } from '../../lib/accountStorage.js'
import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'

import Navbar from '../../components/Navbar'
import AuthGuard from '../../components/AuthGuard'

export default function ReportsPage() {
  const router = useRouter()

  const [reports, setReports] = useState([])
  const [search, setSearch] = useState('')
  const [filterCompany, setFilterCompany] = useState('All')
  const [filterRole, setFilterRole] = useState('All')
  const [toast, setToast] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadReports()
    const refresh = () => loadReports()
    window.addEventListener('storage', refresh)
    window.addEventListener('focus', refresh)
    window.addEventListener('resumemind:workspace-updated', refresh)
    return () => {
      window.removeEventListener('storage', refresh)
      window.removeEventListener('focus', refresh)
      window.removeEventListener('resumemind:workspace-updated', refresh)
    }
  }, [])

  const safeArray = (value) => {
    return Array.isArray(value) ? value : []
  }

  const safeList = (items) => {
    return Array.isArray(items) ? items : []
  }

  const safeParse = (value, fallback = []) => {
    try {
      return JSON.parse(value)
    } catch {
      return fallback
    }
  }

  const textValue = (value) => {
    if (typeof value === 'string' && value.trim()) return value
    if (typeof value === 'number' && Number.isFinite(value)) return String(value)
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      return textValue(value.name || value.title || value.text || value.value)
    }
    return ''
  }

  const firstText = (...values) => values.map(textValue).find(Boolean) || ''

  const loadReports = () => {
    try {
      const analysisHistory = safeParse(
        localStorage.getItem('resumemind_analysis_history') || '[]',
        []
      )

      const savedReports = safeParse(
        localStorage.getItem('resumemind_saved_reports') || '[]',
        []
      )

      const combinedReports = [
        ...safeArray(savedReports),
        ...safeArray(analysisHistory)
      ].filter((report) => report && typeof report === 'object' && !Array.isArray(report) && report.id)

      const uniqueReports = combinedReports.filter((report, index, array) => {
        return index === array.findIndex((item) => String(item.id) === String(report.id))
      })

      const sortedReports = uniqueReports.sort((a, b) => {
        const dateA = new Date(a.savedAt || a.createdAt || a?.meta?.createdAt || 0).getTime() || 0
        const dateB = new Date(b.savedAt || b.createdAt || b?.meta?.createdAt || 0).getTime() || 0

        return dateB - dateA
      })

      setReports(sortedReports)
    } catch (error) {
      console.error('Failed to load reports:', error)
      setReports([])
    } finally {
      setLoading(false)
    }
  }

  const showToast = (message, type = 'success') => {
    setToast({ message, type })

    setTimeout(() => {
      setToast(null)
    }, 2500)
  }

  const getResult = (report) => {
    if (report?.result && typeof report.result === 'object' && !Array.isArray(report.result)) {
      return report.result
    }
    return report && typeof report === 'object' && !Array.isArray(report) ? report : {}
  }

  const getMeta = (report) => {
    return report?.meta && typeof report.meta === 'object' && !Array.isArray(report.meta)
      ? report.meta
      : {}
  }

  const getCompany = (report) => {
    const result = getResult(report)
    const meta = getMeta(report)

    return firstText(
      meta.company,
      result.selectedCompany,
      result.company
    ) || 'Company not specified'
  }

  const getRole = (report) => {
    const result = getResult(report)
    const meta = getMeta(report)

    return firstText(
      meta.role,
      result.selectedRole,
      result.role
    ) || 'Role not specified'
  }

  const getFileName = (report) => {
    const result = getResult(report)
    const meta = getMeta(report)

    return firstText(
      meta.fileName,
      result.fileName,
      result.resumeName
    ) || 'Resume Report'
  }

  const getReportDate = (report) => {
    return [report?.savedAt, report?.createdAt, report?.meta?.createdAt]
      .find((value) => typeof value === 'string' || typeof value === 'number') || null
  }

  const clampScore = (score) => {
    const value = Number(score || 0)

    if (value < 0) return 0
    if (value > 100) return 100

    return Math.round(value)
  }

  const getReadinessScore = (report) => {
    const result = getResult(report)
    const scores = [result.atsScore, result.companyMatch, result.projectStrength]
      .filter((value) =>
        (typeof value === 'number' && Number.isFinite(value)) ||
        (typeof value === 'string' && value.trim() !== '' && Number.isFinite(Number(value)))
      )
      .map(Number)

    return scores.length
      ? clampScore(scores.reduce((total, score) => total + score, 0) / scores.length)
      : null
  }

  const getScoreLabel = (score) => {
    if (score === null) return 'Score unavailable'
    if (score >= 85) return 'Excellent'
    if (score >= 70) return 'Good'
    if (score >= 50) return 'Average'
    return 'Needs Work'
  }

  const formatDate = (dateValue) => {
    if (!dateValue) return 'Unknown date'

    const date = new Date(dateValue)
    if (Number.isNaN(date.getTime())) return 'Unknown date'

    return date.toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }) || 'Unknown date'
  }

  const displayScore = (value) => {
    const score = (
      (typeof value === 'number' && Number.isFinite(value)) ||
      (typeof value === 'string' && value.trim() !== '' && Number.isFinite(Number(value)))
    ) ? clampScore(Number(value)) : null
    return score === null ? '—' : `${score}%`
  }

  const companies = useMemo(() => {
    const uniqueCompanies = Array.from(
      new Set(
        reports
          .map((report) => getCompany(report))
          .filter(Boolean)
      )
    )

    return ['All', ...uniqueCompanies]
  }, [reports])

  const roles = useMemo(() => {
    const uniqueRoles = Array.from(
      new Set(
        reports
          .map((report) => getRole(report))
          .filter(Boolean)
      )
    )

    return ['All', ...uniqueRoles]
  }, [reports])

  const filteredReports = useMemo(() => {
    return reports.filter((report) => {
      const result = getResult(report)

      const searchText = `
        ${getFileName(report)}
        ${getCompany(report)}
        ${getRole(report)}
        ${textValue(result.atsScore)}
        ${textValue(result.companyMatch)}
        ${textValue(result.projectStrength)}
      `.toLowerCase()

      const matchesSearch = searchText.includes(search.toLowerCase())
      const matchesCompany =
        filterCompany === 'All' || getCompany(report) === filterCompany
      const matchesRole =
        filterRole === 'All' || getRole(report) === filterRole

      return matchesSearch && matchesCompany && matchesRole
    })
  }, [reports, search, filterCompany, filterRole])

  const reportStats = useMemo(() => {
    const totalReports = reports.length

    const atsScores = reports
      .map((report) => getResult(report).atsScore)
      .filter((value) =>
        (typeof value === 'number' && Number.isFinite(value)) ||
        (typeof value === 'string' && value.trim() !== '' && Number.isFinite(Number(value)))
      )
      .map(Number)
    const readinessScores = reports
      .map(getReadinessScore)
      .filter((score) => score !== null)
    const bestATS = atsScores.length ? clampScore(Math.max(...atsScores)) : null
    const averageReadiness = readinessScores.length
      ? clampScore(readinessScores.reduce((total, score) => total + score, 0) / readinessScores.length)
      : null

    const totalMissingSkills = Array.from(
      new Set(
        reports
          .flatMap((report) => safeList(getResult(report).missingSkills))
          .map(textValue)
          .filter(Boolean)
      )
    ).length

    return {
      totalReports,
      bestATS,
      averageReadiness,
      totalMissingSkills
    }
  }, [reports])

  const openReportOnDashboard = (report) => {
    localStorage.setItem(
      'resumemind_latest_analysis',
      JSON.stringify(report)
    )

    localStorage.setItem(
      'resumemind_latest_meta',
      JSON.stringify({
        ...getMeta(report),
        company: getCompany(report),
        role: getRole(report),
        fileName: getFileName(report),
        savedAt: getReportDate(report) || new Date().toISOString()
      })
    )

    window.dispatchEvent(new Event('resumemind:workspace-updated'))
    router.push('/dashboard')
  }

  const saveReportCopy = (report) => {
    const savedReports = safeParse(
      localStorage.getItem('resumemind_saved_reports') || '[]',
      []
    )

    const copy = {
      ...report,
      id: `report_${Date.now()}`,
      savedAt: new Date().toISOString()
    }

    const updatedSavedReports = [
      copy,
      ...safeArray(savedReports)
    ]

    localStorage.setItem(
      'resumemind_saved_reports',
      JSON.stringify(updatedSavedReports)
    )
    window.dispatchEvent(new Event('resumemind:workspace-updated'))

    const updatedCombinedReports = [
      ...updatedSavedReports,
      ...reports
    ].filter((item, index, array) => {
      return index === array.findIndex((entry) => String(entry.id) === String(item.id))
    })

    const sortedReports = updatedCombinedReports.sort((a, b) => {
      const dateA = new Date(a.savedAt || a.createdAt || a?.meta?.createdAt || 0).getTime()
      const dateB = new Date(b.savedAt || b.createdAt || b?.meta?.createdAt || 0).getTime()

      return dateB - dateA
    })

    setReports(sortedReports)

    showToast('Report copy saved successfully')
  }

  const deleteReport = (id) => {
    const confirmDelete = window.confirm(
      'Are you sure you want to delete this report?'
    )

    if (!confirmDelete) return

    const savedReports = safeParse(
      localStorage.getItem('resumemind_saved_reports') || '[]',
      []
    )

    const analysisHistory = safeParse(
      localStorage.getItem('resumemind_analysis_history') || '[]',
      []
    )

    const updatedSavedReports = safeArray(savedReports).filter((report) => {
      return String(report.id) !== String(id)
    })

    const updatedAnalysisHistory = safeArray(analysisHistory).filter((report) => {
      return String(report.id) !== String(id)
    })

    localStorage.setItem(
      'resumemind_saved_reports',
      JSON.stringify(updatedSavedReports)
    )

    localStorage.setItem(
      'resumemind_analysis_history',
      JSON.stringify(updatedAnalysisHistory)
    )

    const updatedCombinedReports = [
      ...updatedSavedReports,
      ...updatedAnalysisHistory
    ].filter((item, index, array) => {
      return index === array.findIndex((entry) => String(entry.id) === String(item.id))
    })

    const sortedReports = updatedCombinedReports.sort((a, b) => {
      const dateA = new Date(a.savedAt || a.createdAt || a?.meta?.createdAt || 0).getTime()
      const dateB = new Date(b.savedAt || b.createdAt || b?.meta?.createdAt || 0).getTime()

      return dateB - dateA
    })

    setReports(sortedReports)

    const latestAnalysis = safeParse(
      localStorage.getItem('resumemind_latest_analysis') || 'null',
      null
    )

    if (String(latestAnalysis?.id) === String(id)) {
      localStorage.removeItem('resumemind_latest_analysis')
      localStorage.removeItem('resumemind_latest_meta')
    }

    window.dispatchEvent(new Event('resumemind:workspace-updated'))
    showToast('Report deleted successfully')
  }

  const downloadReport = (report) => {
    const result = getResult(report)

    const content = `
ResumeMind AI Report

File: ${getFileName(report)}
Company: ${getCompany(report)}
Role: ${getRole(report)}
Generated: ${formatDate(getReportDate(report))}

ATS Score: ${displayScore(result.atsScore)}
Company Match: ${displayScore(result.companyMatch)}
Project Strength: ${displayScore(result.projectStrength)}
Readiness Score: ${getReadinessScore(report) ?? 'Not available'}${getReadinessScore(report) !== null ? '%' : ''}
Hiring Probability: ${result.hiringProbability || 'Not available'}

AI Summary:
${firstText(result.summary, result.aiSummary) || 'No AI summary available.'}

Score Explanation:
${textValue(result.scoreExplanation) || 'No score explanation available.'}

Missing Skills:
${safeList(result.missingSkills).map(textValue).filter(Boolean).join('\n') || 'No missing skills detected.'}

Missing Keywords:
${safeList(result.missingKeywords).map(textValue).filter(Boolean).join('\n') || 'No missing keywords detected.'}

Matched Skills:
${safeList(result.matchedSkills).map(textValue).filter(Boolean).join('\n') || 'No matched skills available.'}

Strengths:
${safeList(result.strengths).map(textValue).filter(Boolean).join('\n') || 'No strengths available.'}

Weaknesses:
${safeList(result.weaknesses).map(textValue).filter(Boolean).join('\n') || 'No weaknesses available.'}

AI Suggestions:
${safeList(result.suggestions || result.aiSuggestions).map(textValue).filter(Boolean).join('\n') || 'No suggestions available.'}
`

    const blob = new Blob([content.trim()], {
      type: 'text/plain;charset=utf-8'
    })

    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')

    link.href = url
    link.download = `${getFileName(report).replace(/[^a-z0-9]/gi, '-')}-report.txt`
    link.click()

    URL.revokeObjectURL(url)

    showToast('Report downloaded successfully')
  }

  const clearAllReports = () => {
    const confirmClear = window.confirm(
      'Are you sure you want to clear all reports? This cannot be undone.'
    )

    if (!confirmClear) return

    localStorage.removeItem('resumemind_saved_reports')
    localStorage.removeItem('resumemind_analysis_history')
    localStorage.removeItem('resumemind_latest_analysis')
    localStorage.removeItem('resumemind_latest_meta')

    setReports([])
    window.dispatchEvent(new Event('resumemind:workspace-updated'))
    showToast('All reports cleared successfully')
  }

  return (
    <AuthGuard>
      <main className="reports-page">
        <div className="glow one"></div>
        <div className="glow two"></div>
        <div className="glow three"></div>

        <div className="reports-shell">
          <Navbar />

          {toast ? (
            <div className={`toast ${toast.type}`}>
              {toast.message}
            </div>
          ) : null}

          <section className="reports-hero">
            <div>
              <span className="eyebrow">
                Report Workspace
              </span>

              <h1>
                Resume Reports
              </h1>

              <p>
                Manage all resume analysis reports, compare readiness scores, reopen reports,
                and download professional summaries.
              </p>
            </div>

            <div className="reports-hero-actions">
              <Link href="/dashboard" className="reports-button">
                Analyze Resume
              </Link>

              {reports.length > 0 ? (
                <button
                  type="button"
                  className="reports-button reports-button-secondary"
                  onClick={clearAllReports}
                >
                  Clear All
                </button>
              ) : null}
            </div>
          </section>

          {loading ? (
            <section className="reports-skeleton-grid">
              <div className="reports-skeleton-card"></div>
              <div className="reports-skeleton-card"></div>
              <div className="reports-skeleton-card"></div>
              <div className="reports-skeleton-card"></div>
            </section>
          ) : (
            <>
              <section className="reports-stats-grid">
                <div className="reports-stat-card">
                  <span>📊</span>
                  <p>Total Reports</p>
                  <h3>{reportStats.totalReports}</h3>
                </div>

                <div className="reports-stat-card">
                  <span>🏆</span>
                  <p>Best ATS Score</p>
                  <h3>{reportStats.bestATS === null ? '—' : `${reportStats.bestATS}%`}</h3>
                </div>

                <div className="reports-stat-card">
                  <span>🎯</span>
                  <p>Avg Readiness</p>
                  <h3>{reportStats.averageReadiness === null ? '—' : `${reportStats.averageReadiness}%`}</h3>
                </div>

                <div className="reports-stat-card">
                  <span>🧩</span>
                  <p>Unique Missing Skills</p>
                  <h3>{reportStats.totalMissingSkills}</h3>
                </div>
              </section>

              <section className="reports-toolbar">
                <div className="reports-search">
                  <label htmlFor="reports-search">
                    Search reports
                  </label>

                  <input
                    id="reports-search"
                    type="text"
                    placeholder="Search by file, company, role, or score..."
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                  />
                </div>

                <div className="reports-filter">
                  <label htmlFor="reports-company-filter">
                    Company
                  </label>

                  <select
                    id="reports-company-filter"
                    value={filterCompany}
                    onChange={(event) => setFilterCompany(event.target.value)}
                  >
                    {companies.map((company) => (
                      <option key={company} value={company}>
                        {company}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="reports-filter">
                  <label htmlFor="reports-role-filter">
                    Role
                  </label>

                  <select
                    id="reports-role-filter"
                    value={filterRole}
                    onChange={(event) => setFilterRole(event.target.value)}
                  >
                    {roles.map((role) => (
                      <option key={role} value={role}>
                        {role}
                      </option>
                    ))}
                  </select>
                </div>
              </section>

              {filteredReports.length > 0 ? (
                <section className="reports-grid">
                  {filteredReports.map((report) => {
                    const result = getResult(report)
                    const readiness = getReadinessScore(report)

                    return (
                      <article className="report-card" key={report.id}>
                        <div className="report-card-top">
                          <div>
                            <span className="report-status">
                              {getScoreLabel(readiness)}
                            </span>

                            <h2>
                              {getFileName(report)}
                            </h2>

                            <p>
                              {getCompany(report)} • {getRole(report)}
                            </p>
                          </div>

                          <div className="report-readiness">
                            {readiness === null ? '—' : `${readiness}%`}
                          </div>
                        </div>

                        <div className="report-score-row">
                          <div>
                            <span>ATS</span>
                            <strong>{displayScore(result.atsScore)}</strong>
                          </div>

                          <div>
                            <span>Company</span>
                            <strong>{displayScore(result.companyMatch)}</strong>
                          </div>

                          <div>
                            <span>Project</span>
                            <strong>{displayScore(result.projectStrength)}</strong>
                          </div>
                        </div>

                        <p className="report-preview">
                          {firstText(result.summary, result.aiSummary, result.scoreExplanation) ||
                            'No summary available for this report.'}
                        </p>

                        <div className="report-meta">
                          <span>
                            Generated: {formatDate(getReportDate(report))}
                          </span>
                        </div>

                        <div className="report-tags">
                          {safeList(result.missingSkills)
                            .map(textValue)
                            .filter(Boolean)
                            .slice(0, 6)
                            .map((skill, index) => (
                              <span key={`${skill}-${index}`}>
                                {skill}
                              </span>
                            ))}
                        </div>

                        <div className="report-actions">
                          <Link href={`/report/${encodeURIComponent(String(report.id))}`}>
                            View Report
                          </Link>

                          <button
                            type="button"
                            onClick={() => openReportOnDashboard(report)}
                          >
                            Open Dashboard
                          </button>

                          <button
                            type="button"
                            onClick={() => saveReportCopy(report)}
                          >
                            Save Copy
                          </button>

                          <button
                            type="button"
                            onClick={() => downloadReport(report)}
                          >
                            Download TXT
                          </button>

                          <button
                            type="button"
                            className="reports-danger"
                            onClick={() => deleteReport(report.id)}
                          >
                            Delete
                          </button>
                        </div>
                      </article>
                    )
                  })}
                </section>
              ) : (
                <section className="reports-empty">
                  <span>📊</span>

                  <h2>
                    No reports found
                  </h2>

                  <p>
                    Analyze a resume from your dashboard. Your ATS score, company match,
                    skill gaps, and AI suggestions will appear here as professional reports.
                  </p>

                  <div className="reports-empty-actions">
                    <Link href="/dashboard" className="reports-button">
                      Analyze Resume
                    </Link>

                    <Link href="/report/history" className="reports-button reports-button-secondary">
                      View History
                    </Link>
                  </div>
                </section>
              )}
            </>
          )}
        </div>
      </main>
    </AuthGuard>
  )
}