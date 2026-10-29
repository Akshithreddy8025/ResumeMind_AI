'use client'


import { accountStorage as localStorage } from '../../../lib/accountStorage.js'
import { useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import { motion, useReducedMotion } from 'framer-motion'
import {
  FiAlertTriangle,
  FiCheck,
  FiCheckCircle,
  FiFileText,
  FiKey,
  FiEye,
  FiEdit3,
  FiZap,
  FiPlusCircle,
  FiTool,
  FiX,
  FiDownload,
  FiArrowLeft
} from 'react-icons/fi'
import jsPDF from 'jspdf'
import html2canvas from 'html2canvas'

import Navbar from '../../../components/Navbar'
import AuthGuard from '../../../components/AuthGuard'
import { auth } from '../../../lib/firebase'
import { normalizeWorkflowPreferences } from '../../../lib/workflowPreferences.mjs'

const clamp = (value) => Math.max(0, Math.min(100, Math.round(Number(value) || 0)))
const asArray = (value) => (Array.isArray(value) ? value : [])
const scoreValue = (value) => {
  if (
    (typeof value !== 'number' && typeof value !== 'string') ||
    (typeof value === 'string' && value.trim() === '')
  ) return null
  const number = Number(value)
  return Number.isFinite(number) ? clamp(number) : null
}
const formatScore = (value) => value === null ? 'Not available' : `${value}%`

const parseJSON = (value, fallback = []) => {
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

const textOf = (item) => {
  return typeof item === 'string' ? item : firstText(item?.name, item?.title, item?.keyword, item?.text)
}

function AnimatedNumber({ value, duration = 900 }) {
  const [display, setDisplay] = useState(0)

  useEffect(() => {
    const target = clamp(value)
    let frame
    const start = performance.now()

    const tick = (now) => {
      const progress = Math.min(1, (now - start) / duration)
      const eased = 1 - Math.pow(1 - progress, 3)
      setDisplay(Math.round(target * eased))
      if (progress < 1) frame = requestAnimationFrame(tick)
    }

    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [value, duration])

  return <>{display}</>
}

function ScoreRing({ score }) {
  const circumference = 251.2
  const offset = score === null
    ? circumference
    : circumference - (circumference * score) / 100

  return (
    <div
      className="stitch-gauge"
      role="img"
      aria-label={score === null ? 'Overall ATS compatibility unavailable' : `Overall ATS compatibility ${score} percent`}
    >
      <svg viewBox="0 0 100 100" className="stitch-gauge-svg" role="img" aria-hidden="true">
        <circle className="stitch-gauge-track" cx="50" cy="50" r="40" fill="transparent" strokeWidth="8" />
        <motion.circle
          className="stitch-gauge-progress"
          cx="50"
          cy="50"
          r="40"
          fill="transparent"
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 1.15, ease: [0.22, 1, 0.36, 1] }}
        />
      </svg>
      <div className="stitch-gauge-content">
        <strong>{score === null ? '—' : <AnimatedNumber value={score} />}</strong>
        <span>
          {score === null
            ? 'Score unavailable'
            : score >= 85 ? 'Top 5%' : score >= 70 ? 'Strong Fit' : score >= 50 ? 'Needs Tuning' : 'Needs Work'}
        </span>
      </div>
    </div>
  )
}

function Reveal({ children, className = '', delay = 0 }) {
  const reduceMotion = useReducedMotion()

  return (
    <motion.div
      className={className}
      initial={reduceMotion ? false : { opacity: 0, y: 18 }}
      whileInView={reduceMotion ? undefined : { opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={reduceMotion ? undefined : { duration: 0.48, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  )
}

export default function ReportDetailsPage() {
  const params = useParams()
  const router = useRouter()
  const reportRef = useRef(null)

  const [report, setReport] = useState(null)
  const [loading, setLoading] = useState(true)
  const [pdfLoading, setPdfLoading] = useState(false)
  const [toast, setToast] = useState('')
  const [workflowPreferences, setWorkflowPreferences] = useState(normalizeWorkflowPreferences(null))

  const id = params?.id

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged((currentUser) => {
      if (!currentUser) {
        setWorkflowPreferences(normalizeWorkflowPreferences(null))
        return
      }
      try {
        const saved = parseJSON(localStorage.getItem('resumemind_settings') || '{}', {})
        setWorkflowPreferences(normalizeWorkflowPreferences(saved))
      } catch {
        setWorkflowPreferences(normalizeWorkflowPreferences(null))
      }
    })
    return () => unsubscribe()
  }, [])

  useEffect(() => {
    try {
      const history = parseJSON(localStorage.getItem('resumemind_analysis_history') || '[]', [])
      const saved = parseJSON(localStorage.getItem('resumemind_saved_reports') || '[]', [])
      const all = [...saved, ...history].filter(
        (item, index, array) => item && typeof item === 'object' && !Array.isArray(item) && item.id &&
          index === array.findIndex((entry) => String(entry?.id) === String(item.id))
      )
      setReport(all.find((item) => String(item?.id) === String(id)) || null)
    } catch (error) {
      console.error('Failed to load report:', error)
      setReport(null)
    } finally {
      setLoading(false)
    }
  }, [id])

  const result = report?.result && typeof report.result === 'object' && !Array.isArray(report.result)
    ? report.result
    : report && typeof report === 'object' && !Array.isArray(report) ? report : {}
  const meta = report?.meta && typeof report.meta === 'object' && !Array.isArray(report.meta)
    ? report.meta
    : {}

  const company = firstText(meta.company, result.selectedCompany, result.company) || 'Company not specified'
  const role = firstText(meta.role, result.selectedRole, result.role) || 'Role not specified'
  const fileName = firstText(meta.fileName, result.fileName, result.resumeName) || 'Resume Report'
  const generated = [report?.savedAt, report?.createdAt, meta.createdAt]
    .find((value) => typeof value === 'string' || typeof value === 'number')

  const formatDate = (value) => {
    if (!value || (typeof value !== 'string' && typeof value !== 'number')) return 'Unknown date'
    const date = new Date(value)
    if (Number.isNaN(date.getTime())) return 'Unknown date'
    return date.toLocaleString('en-IN', {
      day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
    })
  }

  const readiness = useMemo(() => {
    const scores = [
      result.atsScore,
      result.companyMatch,
      result.projectStrength,
      result.jdMatchScore ?? result.jobDescriptionMatch
    ].map(scoreValue).filter((value) => value !== null)

    return scores.length ? clamp(scores.reduce((sum, value) => sum + value, 0) / scores.length) : null
  }, [result.atsScore, result.companyMatch, result.projectStrength, result.jdMatchScore, result.jobDescriptionMatch])

  const missingKeywords = useMemo(() => asArray(result.missingKeywords).map(textOf).filter(Boolean), [result.missingKeywords])
  const missingSkills = useMemo(() => asArray(result.missingSkills).map(textOf).filter(Boolean), [result.missingSkills])
  const strengths = useMemo(() => asArray(result.strengths).map(textOf).filter(Boolean), [result.strengths])

  const keywordMatch = useMemo(() => {
    const explicit = result.keywordMatch ?? result.keywordMatchScore ?? result.keywordScore
    if (explicit !== undefined && explicit !== null && explicit !== '') return scoreValue(explicit)

    const matched = asArray(result.matchedKeywords).length || asArray(result.matchedSkills).length
    const missing = missingKeywords.length
    if (matched + missing > 0) return scoreValue((matched / (matched + missing)) * 100)

    return scoreValue(result.jdMatchScore ?? result.jobDescriptionMatch)
  }, [result.keywordMatch, result.keywordMatchScore, result.keywordScore, result.matchedKeywords, result.matchedSkills, result.jdMatchScore, result.jobDescriptionMatch, missingKeywords.length])

  const metrics = useMemo(() => [
    { label: 'ATS Structure', value: scoreValue(result.atsStructure ?? result.atsScore), icon: FiFileText, tone: 'blue' },
    { label: 'Keyword Match', value: keywordMatch, icon: FiKey, tone: 'cyan' },
    { label: 'Formatting', value: scoreValue(result.formatting ?? result.formattingScore ?? result.resumeFormattingScore), icon: FiEdit3, tone: 'purple' },
    { label: 'Readability', value: scoreValue(result.readability ?? result.readabilityScore), icon: FiEye, tone: 'coral' }
  ], [result.atsStructure, result.atsScore, result.formatting, result.formattingScore, result.resumeFormattingScore, result.readability, result.readabilityScore, keywordMatch])

  const recommendations = useMemo(() => {
    const raw = [
      ...asArray(result.suggestions || result.aiSuggestions),
      ...asArray(result.weaknesses)
    ]
    return raw.map(textOf).filter(Boolean)
  }, [result.suggestions, result.aiSuggestions, result.weaknesses])

  const peerData = useMemo(() => {
    const average = scoreValue(result.industryAverage ?? result.peerAverage)
    const top10 = scoreValue(result.top10Percent ?? result.topTenPercent ?? result.peerTop10)
    return {
      average,
      top10,
      you: readiness
    }
  }, [result.industryAverage, result.peerAverage, result.top10Percent, result.topTenPercent, result.peerTop10, readiness])

  const showToast = (message) => {
    setToast(message)
    window.setTimeout(() => setToast(''), 2500)
  }

  const saveReportCopy = () => {
    if (!report) return
    const savedReports = parseJSON(localStorage.getItem('resumemind_saved_reports') || '[]', [])
    const copy = { ...report, id: `report_${Date.now()}`, savedAt: new Date().toISOString() }
    localStorage.setItem('resumemind_saved_reports', JSON.stringify([copy, ...asArray(savedReports)]))
    window.dispatchEvent(new Event('resumemind:workspace-updated'))
    showToast('Report copy saved successfully')
  }

  const deleteReport = () => {
    if (!report) return
    if (!window.confirm('Are you sure you want to delete this report?')) return

    const savedReports = parseJSON(localStorage.getItem('resumemind_saved_reports') || '[]', [])
    const history = parseJSON(localStorage.getItem('resumemind_analysis_history') || '[]', [])

    localStorage.setItem('resumemind_saved_reports', JSON.stringify(asArray(savedReports).filter((item) => String(item.id) !== String(report.id))))
    localStorage.setItem('resumemind_analysis_history', JSON.stringify(asArray(history).filter((item) => String(item.id) !== String(report.id))))

    const latest = parseJSON(localStorage.getItem('resumemind_latest_analysis') || 'null', null)
    if (String(latest?.id) === String(report.id)) {
      localStorage.removeItem('resumemind_latest_analysis')
      localStorage.removeItem('resumemind_latest_meta')
    }

    window.dispatchEvent(new Event('resumemind:workspace-updated'))
    router.push('/report')
  }

  const downloadTXT = () => {
    if (!report) return

    const content = [
      'ResumeMind AI — Intelligence Report',
      '',
      `File: ${fileName}`,
      `Company: ${company}`,
      `Role: ${role}`,
      `Generated: ${formatDate(generated)}`,
      '',
      `Overall ATS Compatibility: ${formatScore(readiness)}`,
      `ATS Structure: ${formatScore(metrics[0].value)}`,
      `Keyword Match: ${formatScore(metrics[1].value)}`,
      `Formatting: ${formatScore(metrics[2].value)}`,
      `Readability: ${formatScore(metrics[3].value)}`,
      `Company Match: ${formatScore(scoreValue(result.companyMatch))}`,
      `Project Strength: ${formatScore(scoreValue(result.projectStrength))}`,
      `JD Match: ${formatScore(scoreValue(result.jdMatchScore ?? result.jobDescriptionMatch))}`,
      '',
      'AI Summary:',
      firstText(result.summary, result.aiSummary, result.scoreExplanation) || 'No AI summary available.',
      '',
      ...(workflowPreferences.includeSkillRoadmap ? [
        'Missing High-Value Keywords:',
        missingSkills.join('\n') || missingKeywords.join('\n') || 'None detected.',
        ''
      ] : []),
      'Key Strengths:',
      strengths.join('\n') || 'None available.',
      ...(workflowPreferences.showAiSuggestions ? [
        '',
        'AI Recommendations:',
        recommendations.join('\n') || 'No recommendations available.'
      ] : [])
    ].join('\n')

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `${fileName.replace(/[^a-z0-9]/gi, '-')}-report.txt`
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
    URL.revokeObjectURL(url)
    showToast('TXT report downloaded')
  }

  const downloadPDF = async () => {
    if (!reportRef.current || !report) return

    try {
      setPdfLoading(true)
      const canvas = await html2canvas(reportRef.current, {
        scale: 2,
        useCORS: true,
        backgroundColor: '#0B1023',
        logging: false,
        windowWidth: reportRef.current.scrollWidth
      })

      const image = canvas.toDataURL('image/png')
      const pdf = new jsPDF('p', 'mm', 'a4')
      const pageWidth = pdf.internal.pageSize.getWidth()
      const pageHeight = pdf.internal.pageSize.getHeight()
      const imageHeight = (canvas.height * pageWidth) / canvas.width
      let remaining = imageHeight
      let position = 0

      pdf.addImage(image, 'PNG', 0, position, pageWidth, imageHeight)
      remaining -= pageHeight

      while (remaining > 0) {
        position = remaining - imageHeight
        pdf.addPage()
        pdf.addImage(image, 'PNG', 0, position, pageWidth, imageHeight)
        remaining -= pageHeight
      }

      pdf.save(`${fileName.replace(/[^a-z0-9]/gi, '-')}-report.pdf`)
      showToast('PDF report downloaded')
    } catch (error) {
      console.error('PDF download failed:', error)
      showToast('PDF download failed. Try TXT download.')
    } finally {
      setPdfLoading(false)
    }
  }

  if (loading) {
    return (
      <AuthGuard>
        <main className="stitch-report-page">
          <div className="stitch-report-shell">
            <Navbar />
            <div className="stitch-loading-grid" aria-label="Loading report">
              <div /><div /><div />
            </div>
          </div>
        </main>
      </AuthGuard>
    )
  }

  if (!report) {
    return (
      <AuthGuard>
        <main className="stitch-report-page">
          <div className="stitch-report-shell">
            <Navbar />
            <section className="stitch-empty">
              <FiFileText />
              <h1>Report not found</h1>
              <p>This analysis is no longer available in your workspace.</p>
              <Link href="/report" className="stitch-primary-button">Back to Reports</Link>
            </section>
          </div>
        </main>
      </AuthGuard>
    )
  }

  return (
    <AuthGuard>
      <main className="stitch-report-page">
        <div className="stitch-report-shell">
          <Navbar />

          {toast ? <div className="stitch-toast" role="status">{toast}</div> : null}

          <header className="stitch-report-header">
            <div className="stitch-report-heading">
              <h1>Resume Analysis</h1>
              <p>Analysis details available for this saved report.</p>
              <div className="stitch-report-context">
                <span>{fileName}</span><b>•</b><span>{company}</span><b>•</b><span>{role}</span><b>•</b><span>{formatDate(generated)}</span>
              </div>
            </div>

            <div className="stitch-report-header-actions">
              <button type="button" onClick={() => router.push('/report')}><FiArrowLeft /> Back</button>
              <button type="button" onClick={downloadTXT}><FiDownload /> Download TXT</button>
              <button type="button" className="primary" onClick={downloadPDF} disabled={pdfLoading}>
                <FiDownload /> {pdfLoading ? 'Generating…' : 'Download PDF'}
              </button>
            </div>
          </header>

          <div className="stitch-bento" ref={reportRef}>
            <Reveal className="stitch-surface stitch-overall">
              <h2>Overall ATS Compatibility</h2>
              <ScoreRing score={readiness} />
              <p>Your resume is evaluated across ATS structure, keyword alignment, formatting, readability, and role fit.</p>
              <button type="button" className="stitch-optimize" onClick={() => router.push(`/editor?reportId=${encodeURIComponent(id)}`)}>
                <FiTool /> Auto-Optimize Now
              </button>
            </Reveal>

            <section className="stitch-metrics" aria-label="Resume metrics">
              {metrics.map((metric, index) => {
                const Icon = metric.icon
                return (
                  <Reveal key={metric.label} delay={index * 0.06}>
                    <motion.article className="stitch-metric" whileHover={{ y: -2 }} transition={{ duration: 0.2 }}>
                      <div className={`stitch-metric-icon ${metric.tone}`}><Icon /></div>
                      <div className="stitch-metric-main">
                        <h3>{metric.label}</h3>
                        <div className="stitch-progress" role="img" aria-label={metric.value === null ? `${metric.label} unavailable` : `${metric.label} ${metric.value} percent`}>
                          <motion.span initial={{ width: 0 }} whileInView={{ width: `${metric.value ?? 0}%` }} viewport={{ once: true }} transition={{ duration: 0.8, delay: index * 0.08 }} />
                        </div>
                      </div>
                      <strong>{metric.value === null ? '—' : <><AnimatedNumber value={metric.value} /><small>%</small></>}</strong>
                    </motion.article>
                  </Reveal>
                )
              })}
            </section>

            <Reveal className="stitch-surface stitch-peer" delay={0.08}>
              <h2>Industry Peer Comparison</h2>
              {peerData.average !== null || peerData.top10 !== null ? (
                <div className="stitch-chart">
                  <div className="stitch-axis"><span>100</span><span>50</span><span>0</span></div>
                  <div className="stitch-bars">
                    {peerData.average !== null ? (
                      <div className="stitch-bar-item"><motion.div className="stitch-bar average" initial={{ height: 0 }} whileInView={{ height: `${peerData.average}%` }} viewport={{ once: true }} transition={{ duration: .8 }} /><span>Average</span></div>
                    ) : null}
                    {peerData.top10 !== null ? (
                      <div className="stitch-bar-item"><motion.div className="stitch-bar top10" initial={{ height: 0 }} whileInView={{ height: `${peerData.top10}%` }} viewport={{ once: true }} transition={{ duration: .8, delay: .08 }} /><span>Top 10%</span></div>
                    ) : null}
                    {peerData.you !== null ? (
                      <div className="stitch-bar-item"><motion.div className="stitch-bar you" initial={{ height: 0 }} whileInView={{ height: `${peerData.you}%` }} viewport={{ once: true }} transition={{ duration: .9, delay: .16 }} /><span className="you-label">You</span></div>
                    ) : null}
                  </div>
                </div>
              ) : (
                <p className="stitch-peer-empty" role="status">
                  No industry benchmark data was saved with this report.
                </p>
              )}
            </Reveal>

            {workflowPreferences.showAiSuggestions || workflowPreferences.includeSkillRoadmap ? <Reveal className="stitch-surface stitch-insights" delay={0.12}>
              {workflowPreferences.showAiSuggestions ? <div className="stitch-insight-column">
                <div className="stitch-section-heading"><FiZap className="cyan" /><h2>AI Recommendations</h2></div>
                {recommendations.length ? recommendations.slice(0, 3).map((item, index) => (
                  <motion.div className="stitch-recommendation" key={`${item}-${index}`} initial={{ opacity: 0, x: -10 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ duration: .4, delay: index * .08 }}>
                    {index === 0 ? <FiAlertTriangle className="coral" /> : <FiPlusCircle className="blue" />}
                    <div><h3>{index === 0 ? 'Improve Resume Signal' : 'Strengthen Evidence'}</h3><p>{item}</p></div>
                  </motion.div>
                )) : (
                  <div className="stitch-recommendation"><FiFileText className="blue" /><div><h3>No saved recommendations</h3><p>This report does not contain recommendation data.</p></div></div>
                )}
              </div> : null}

              {workflowPreferences.showAiSuggestions && workflowPreferences.includeSkillRoadmap ? <div className="stitch-insight-divider" /> : null}

              {workflowPreferences.includeSkillRoadmap ? <div className="stitch-insight-column">
                <div className="stitch-section-heading"><FiEye className="purple" /><h2>Semantic Gap Analysis</h2></div>
                <div className="stitch-gap-card">
                  <h3>Missing High-Value Keywords</h3>
                  <div className="stitch-tags missing">
                    {missingKeywords.length ? missingKeywords.slice(0, 10).map((item, index) => <span key={`${item}-${index}`}><FiX />{item}</span>) : <em>No missing keywords detected.</em>}
                  </div>
                  <div className="stitch-gap-separator" />
                  <h3>Key Strengths</h3>
                  <div className="stitch-tags strengths">
                    {strengths.length ? strengths.slice(0, 10).map((item, index) => <span key={`${item}-${index}`}><FiCheck />{item}</span>) : <em>No strengths available.</em>}
                  </div>
                </div>
              </div> : null}
            </Reveal> : null}
          </div>

          <footer className="stitch-report-footer">
            <strong>ResumeMind AI</strong>
            <nav>
              <Link href="/dashboard">Product</Link>
              <Link href="/report">Reports</Link>
              <Link href="/company-match">Company</Link>
              <Link href="/settings">Legal</Link>
            </nav>
            <span>© 2026 ResumeMind AI. All rights reserved.</span>
          </footer>
        </div>
      </main>
    </AuthGuard>
  )
}
