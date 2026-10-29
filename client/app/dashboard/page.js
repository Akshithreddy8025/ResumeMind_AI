'use client'


import { accountStorage as localStorage } from '../../lib/accountStorage.js'
import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion'
import {
  FiArrowRight,
  FiAward,
  FiBriefcase,
  FiCheckCircle,
  FiChevronRight,
  FiFileText,
  FiGitBranch,
  FiZap
} from 'react-icons/fi'

import AuthGuard from '../../components/AuthGuard'
import Navbar from '../../components/Navbar'

const ease = [0.22, 1, 0.36, 1]

const clampScore = (value) => {
  const number = Number(value || 0)
  return Math.max(0, Math.min(100, Math.round(number)))
}

const scoreOrNull = (value) => {
  if (
    (typeof value !== 'number' && typeof value !== 'string') ||
    (typeof value === 'string' && value.trim() === '')
  ) return null

  const number = Number(value)
  return Number.isFinite(number)
    ? Math.max(0, Math.min(100, Math.round(number)))
    : null
}

const safeList = (items) => (Array.isArray(items) ? items : [])

const normalize = (value) => String(value || '').toLowerCase().trim()

function AnimatedScore({ value, suffix = '%' }) {
  const target = clampScore(value)
  const motionValue = useMotionValue(0)
  const spring = useSpring(motionValue, {
    stiffness: 100,
    damping: 20,
    mass: 0.7
  })
  const rounded = useTransform(spring, (latest) => Math.round(latest))
  const [display, setDisplay] = useState(0)

  useEffect(() => {
    motionValue.set(target)

    const unsubscribe = rounded.on('change', (latest) => {
      setDisplay(latest)
    })

    return () => unsubscribe()
  }, [motionValue, rounded, target])

  return (
    <>
      {display}
      {suffix}
    </>
  )
}

function getReportScore(item) {
  const result = item?.result && typeof item.result === 'object' && !Array.isArray(item.result)
    ? item.result
    : item && typeof item === 'object' && !Array.isArray(item) ? item : {}
  return scoreOrNull(result.atsScore)
}

function formatRelativeDate(dateValue) {
  if (!dateValue) return '—'

  const date = new Date(dateValue)
  if (Number.isNaN(date.getTime())) return '—'

  const diff = Date.now() - date.getTime()
  const minutes = Math.floor(diff / 60000)

  if (minutes < 1) return 'Just now'
  if (minutes < 60) return `${minutes}m ago`

  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`

  const days = Math.floor(hours / 24)
  if (days < 7) return `${days}d ago`

  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  })
}

function getGreeting() {
  const hour = new Date().getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 18) return 'Good afternoon'
  return 'Good evening'
}

export default function Dashboard() {
  const [result, setResult] = useState(null)
  const [analysisMeta, setAnalysisMeta] = useState({
    company: '',
    role: '',
    jobDescription: ''
  })
  const [recentReports, setRecentReports] = useState([])
  const [userName, setUserName] = useState('')

  useEffect(() => {
    const loadDashboardData = () => {
      const readJSON = (key, fallback) => {
        try {
          return JSON.parse(localStorage.getItem(key) || JSON.stringify(fallback))
        } catch {
          console.error(`Unable to parse dashboard workspace data for ${key}.`)
          return fallback
        }
      }

      try {
        const history = readJSON('resumemind_analysis_history', [])
        const validHistory = Array.isArray(history)
          ? history.filter((item) => item && typeof item === 'object' && !Array.isArray(item) && item.id)
          : []
        setRecentReports(validHistory.slice(0, 3))

        const latest = readJSON('resumemind_latest_analysis', null)
        const latestMeta = readJSON('resumemind_latest_meta', null)
        const latestResult = latest?.result && typeof latest.result === 'object' && !Array.isArray(latest.result)
          ? latest.result
          : null
        const reportMeta = latest?.meta && typeof latest.meta === 'object' && !Array.isArray(latest.meta)
          ? latest.meta
          : latestMeta && typeof latestMeta === 'object' && !Array.isArray(latestMeta) ? latestMeta : {}
        setResult(latestResult)
        setAnalysisMeta({
          company: typeof reportMeta.company === 'string' ? reportMeta.company : '',
          role: typeof reportMeta.role === 'string' ? reportMeta.role : '',
          jobDescription: typeof reportMeta.jobDescription === 'string' ? reportMeta.jobDescription : ''
        })

        const storedUser = readJSON('resumemind_user', null)
        const storedProfile = readJSON('resumemind_user_profile', null)
        const user = storedUser && typeof storedUser === 'object' && !Array.isArray(storedUser)
          ? storedUser
          : storedProfile && typeof storedProfile === 'object' && !Array.isArray(storedProfile)
            ? storedProfile
            : {}

        const name =
          (typeof user.displayName === 'string' ? user.displayName.trim() : '') ||
          (typeof user.name === 'string' ? user.name.trim() : '') ||
          (typeof user.email === 'string' ? user.email.split('@')[0] : '') ||
          ''

        setUserName(name)
      } catch (error) {
        console.error('Failed to load dashboard data:', error)
      }
    }

    loadDashboardData()

    const handleStorage = () => loadDashboardData()
    window.addEventListener('storage', handleStorage)
    window.addEventListener('focus', handleStorage)
    window.addEventListener('resumemind:workspace-updated', handleStorage)

    return () => {
      window.removeEventListener('storage', handleStorage)
      window.removeEventListener('focus', handleStorage)
      window.removeEventListener('resumemind:workspace-updated', handleStorage)
    }
  }, [])

  const metrics = useMemo(() => {
    const detectedSkills = [
      ...safeList(result?.detectedSkills),
      ...safeList(result?.matchedSkills),
      ...safeList(result?.skills)
    ]

    const uniqueSkills = new Set(
      detectedSkills
        .map((skill) => {
          if (typeof skill === 'string') return skill.trim()
          return String(skill?.name || '').trim()
        })
        .filter(Boolean)
        .map(normalize)
    )

    const ats = scoreOrNull(result?.atsScore)
    const company = scoreOrNull(result?.companyMatch)
    const explicitResumeScore = scoreOrNull(
      result?.resumeScore ?? result?.overallScore ?? result?.combinedScore
    )

    return {
      ats,
      resumeScore: explicitResumeScore,
      company,
      skills: uniqueSkills.size
    }
  }, [result])

  const insights = useMemo(() => {
    const suggestions = safeList(result?.suggestions || result?.aiSuggestions)

    if (suggestions.length) {
      return suggestions.slice(0, 2).map((item, index) => {
        const text =
          typeof item === 'string'
            ? item
            : item?.action || item?.message || item?.text || 'Review your resume against the target role.'
        const details = [
          typeof item?.impact === 'string' && item.impact.trim()
            ? `Impact: ${item.impact.trim()}`
            : '',
          typeof item?.category === 'string' && item.category.trim()
            ? item.category.trim()
            : ''
        ].filter(Boolean)

        return {
          text,
          meta: details.join(' • ') || 'AI-generated recommendation',
          icon: index === 0 ? <FiAward /> : <FiZap />
        }
      })
    }

    return [
      {
        text: result
          ? 'No recommendations were saved with this analysis.'
          : 'Analyze a resume to view AI-generated recommendations.',
        meta: result ? 'Not available in this report' : 'Available after analysis',
        icon: <FiZap />
      }
    ]
  }, [result])

  const companyMatches = useMemo(() => {
    if (!result) return []

    const selectedCompany = analysisMeta.company || result.selectedCompany || result.company
    if (typeof selectedCompany !== 'string' || !selectedCompany.trim()) return []
    return [{ name: selectedCompany, score: scoreOrNull(result.companyMatch) }]
  }, [analysisMeta.company, result])

  const missingSkills = useMemo(() => {
    return safeList(result?.missingSkills)
      .map((skill) => (typeof skill === 'string' ? skill : skill?.name))
      .filter(Boolean)
      .slice(0, 8)
  }, [result])

  const roadmap = useMemo(() => {
    const raw = result?.roadmap || result?.careerRoadmap || result?.learningRoadmap || result?.roleRoadmap
    const parsed = typeof raw === 'string'
      ? (() => {
          try {
            return JSON.parse(raw)
          } catch {
            return []
          }
        })()
      : raw

    return safeList(parsed)
      .map((item) => {
        if (typeof item === 'string') return { title: item, status: '' }
        if (!item || typeof item !== 'object' || Array.isArray(item)) return null
        const title = [item.title, item.name, item.skill, item.topic]
          .find((value) => typeof value === 'string' && value.trim())
        return title
          ? {
              title: title.trim(),
              status: typeof item.status === 'string' ? item.status : ''
            }
          : null
      })
      .filter(Boolean)
  }, [result])

  return (
    <AuthGuard>
      <div className="rm-dashboard">
        <Navbar />

        <main className="rm-dashboard-main">
          <motion.header
            className="rm-dashboard-header"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease }}
          >
            <div>
              <h1>
                {getGreeting()}
                {userName ? `, ${userName}` : ''}
              </h1>
              <p>Your resume intelligence overview.</p>
            </div>

            <Link href="/resumes" className="rm-analyze-button">
              Analyze New Resume
              <FiArrowRight />
            </Link>
          </motion.header>

          <motion.section
            className="rm-metrics-grid"
            initial="hidden"
            animate="visible"
            variants={{
              hidden: {},
              visible: { transition: { staggerChildren: 0.07 } }
            }}
          >
            <MetricCard
              label="ATS SCORE"
              value={result ? metrics.ats : null}
              icon={<FiAward />}
              tone="cyan"
            />

            <MetricCard
              label="RESUME SCORE"
              value={result ? metrics.resumeScore : null}
              icon={<FiFileText />}
              tone="purple"
            />

            <MetricCard
              label="COMPANY MATCH"
              value={result ? metrics.company : null}
              icon={<FiBriefcase />}
              tone="blue"
            />

            <MetricCard
              label="SKILLS IDENTIFIED"
              value={result ? metrics.skills : null}
              icon={<FiZap />}
              suffix=""
              tone="white"
            />
          </motion.section>

          <section className="rm-middle-grid">
            <motion.article
              className="rm-panel rm-insights-panel"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.18, duration: 0.5, ease }}
            >
              <div className="rm-panel-title">
                <div>
                  <FiZap className="rm-title-icon cyan" />
                  <h2>AI Insights &amp; Recommendations</h2>
                </div>
              </div>

              <div className="rm-insight-list">
                {insights.map((item, index) => (
                  <div className="rm-insight-row" key={`${item.text}-${index}`}>
                    <div className="rm-insight-icon">{item.icon}</div>
                    <div>
                      <p>{item.text}</p>
                      <span>{item.meta}</span>
                    </div>
                  </div>
                ))}
              </div>
            </motion.article>

            <motion.article
              className="rm-panel rm-company-panel"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.25, duration: 0.5, ease }}
            >
              <div className="rm-panel-title">
                <h2>Target Company Match</h2>
              </div>

              <div className="rm-company-list">
                  {companyMatches.length ? companyMatches.map((company) => (
                  <div className="rm-company-row" key={company.name}>
                    <div className="rm-company-label">
                      <span>{company.name}</span>
                        <strong>{company.score === null ? 'Not available' : `${company.score}%`}</strong>
                    </div>
                    <div className="rm-progress">
                        <span style={{ width: `${company.score ?? 0}%` }} />
                    </div>
                  </div>
                  )) : <p className="rm-empty-state">Analyze a resume to view an available company match score.</p>}
              </div>

              <Link href="/company-match" className="rm-small-link">
                View company match <FiChevronRight />
              </Link>
            </motion.article>
          </section>

          <section className="rm-bottom-grid">
            <motion.article
              className="rm-panel rm-documents-panel"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.32, duration: 0.5, ease }}
            >
              <div className="rm-panel-heading">
                <h2>Recent Documents</h2>
                <Link href="/report">View All</Link>
              </div>

              {recentReports.length ? (
                <div className="rm-document-table">
                  <div className="rm-table-head">
                    <span>Name</span>
                    <span>Role</span>
                    <span>ATS</span>
                    <span>Updated</span>
                  </div>

                  {recentReports.map((item) => (
                    <Link
                      className="rm-table-row"
                      href={`/report/${item.id}`}
                      key={item.id}
                    >
                      <span className="rm-file-name">
                        <FiFileText />
                        {item?.meta?.filename ||
                          item?.meta?.fileName ||
                          item?.result?.fileName ||
                          item?.meta?.resumeName ||
                          'Resume Analysis'}
                      </span>
                      <span>{item?.meta?.role || 'Role not specified'}</span>
                      <span className="rm-score-cyan">
                        {getReportScore(item) === null ? '—' : `${getReportScore(item)}%`}
                      </span>
                      <span>{formatRelativeDate(item?.savedAt)}</span>
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="rm-empty">
                  <FiFileText />
                  <strong>No analyzed resumes yet</strong>
                  <p>Upload your first resume to start building your intelligence history.</p>
                  <Link href="/resumes">Analyze a resume <FiArrowRight /></Link>
                </div>
              )}
            </motion.article>

            <motion.article
              className="rm-panel rm-roadmap-panel"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.39, duration: 0.5, ease }}
            >
              <div className="rm-panel-heading">
                <h2>Career Roadmap</h2>
                <Link href="/roadmap">View</Link>
              </div>

              {roadmap.length ? (
                <div className="rm-roadmap">
                  {roadmap.slice(0, 3).map((step, index) => (
                    <div
                      className={`rm-roadmap-step ${/^(in progress|active)$/i.test(step.status) ? 'active' : ''}`}
                      key={`${step.title}-${index}`}
                    >
                      <span className="rm-roadmap-dot" />
                      <div>
                        <strong>{step.title}</strong>
                        {step.status ? <small>{step.status}</small> : null}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="rm-skill-empty">
                  <span>No learning roadmap is included in the saved analysis.</span>
                </div>
              )}
            </motion.article>

            <motion.article
              className="rm-panel rm-skills-panel"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.46, duration: 0.5, ease }}
            >
              <div className="rm-panel-heading">
                <h2>Skill Gap Analysis</h2>
                <Link href="/skills">View</Link>
              </div>

              <p className="rm-skills-description">
                Recommended to add based on target roles:
              </p>

              {missingSkills.length ? (
                <div className="rm-skill-chips">
                  {missingSkills.map((skill) => (
                    <span key={skill}>{skill} <b>+</b></span>
                  ))}
                </div>
              ) : (
                <div className="rm-skill-empty">
                  <FiCheckCircle />
                  <span>
                    {result
                      ? 'No missing skills identified from the current analysis.'
                      : 'Analyze a resume to identify your role-specific skill gaps.'}
                  </span>
                </div>
              )}
            </motion.article>
          </section>
        </main>

        <footer className="rm-dashboard-footer">
          <strong>ResumeMind AI</strong>
          <div>
            <Link href="/templates">Product</Link>
            <Link href="/skills">Resources</Link>
            <Link href="/company-match">Company</Link>
            <Link href="/settings">Legal</Link>
          </div>
          <span>© 2024 ResumeMind AI. All rights reserved.</span>
        </footer>

        <style dangerouslySetInnerHTML={{__html: `\n
          .rm-dashboard {
            --bg: #050816;
            --surface: #0B1023;
            --surface-low: #0F1630;
            --surface-high: #121A35;
            --surface-variant: #202A4A;
            --text: #FFFFFF;
            --muted: #CBD5E1;
            --subtle: #94A3B8;
            --outline: #475569;
            --outline-variant: #334155;
            --primary: #8B5CF6;
            --primary-blue: #3B82F6;
            --cyan: #22D3EE;
            --green: #22C55E;
            min-height: 100vh;
            box-sizing: border-box;
            background:
              radial-gradient(circle at 15% 0%, rgba(59,130,246,.13), transparent 30%),
              radial-gradient(circle at 85% 8%, rgba(139,92,246,.12), transparent 28%),
              #050816;
            color: var(--text);
            font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
            color-scheme: dark;
          }

          .rm-dashboard * { box-sizing: border-box; }

          .rm-dashboard-main {
            position: relative;
            z-index: 1;
            width: min(1324px, calc(100% - 48px));
            margin: 0 auto;
            padding: 146px 0 72px;
          }

          .rm-dashboard-header {
            display: flex;
            align-items: flex-end;
            justify-content: space-between;
            gap: 24px;
            margin-bottom: 28px;
          }

          .rm-dashboard-header h1 {
            margin: 0;
            color: #fff;
            font-size: clamp(30px, 3.1vw, 42px);
            line-height: 1.15;
            font-weight: 750;
            letter-spacing: -.025em;
          }

          .rm-dashboard-header p {
            margin: 8px 0 0;
            color: #94A3B8;
            font-size: 15px;
            line-height: 1.6;
          }

          .rm-analyze-button {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            gap: 10px;
            min-height: 44px;
            padding: 0 18px;
            border: 1px solid rgba(139,92,246,.55);
            border-radius: 8px;
            background: linear-gradient(135deg, #3B82F6 0%, #7C3AED 100%);
            color: #fff;
            text-decoration: none;
            font-size: 13px;
            font-weight: 700;
            box-shadow: 0 10px 30px rgba(59,130,246,.16), 0 0 22px rgba(139,92,246,.12);
            transition: transform .18s ease, filter .18s ease, box-shadow .18s ease;
          }

          .rm-analyze-button:hover {
            transform: translateY(-2px);
            filter: brightness(1.08);
            box-shadow: 0 14px 34px rgba(59,130,246,.22), 0 0 28px rgba(139,92,246,.18);
          }

          .rm-metrics-grid {
            display: grid;
            grid-template-columns: repeat(4, minmax(0, 1fr));
            gap: 14px;
            margin-bottom: 14px;
          }

          .rm-metric {
            position: relative;
            min-height: 132px;
            padding: 19px;
            overflow: hidden;
            border: 1px solid rgba(71,85,105,.58);
            border-radius: 12px;
            background:
              linear-gradient(145deg, rgba(18,26,53,.98), rgba(11,16,35,.98));
            box-shadow: inset 0 1px 0 rgba(255,255,255,.035), 0 12px 30px rgba(0,0,0,.18);
          }

          .rm-metric::before {
            content: "";
            position: absolute;
            width: 120px;
            height: 120px;
            right: -55px;
            top: -55px;
            border-radius: 50%;
            background: rgba(139,92,246,.10);
            filter: blur(25px);
            pointer-events: none;
          }

          .rm-metric-top {
            position: relative;
            z-index: 1;
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 12px;
          }

          .rm-metric-top span:first-child {
            color: #94A3B8;
            font-size: 11px;
            line-height: 1;
            font-weight: 700;
            letter-spacing: .09em;
          }

          .rm-metric-icon {
            display: grid;
            place-items: center;
            width: 32px;
            height: 32px;
            border: 1px solid rgba(139,92,246,.22);
            border-radius: 8px;
            background: rgba(139,92,246,.08);
            color: #A78BFA;
          }

          .rm-metric-icon.cyan { color: #22D3EE; background: rgba(34,211,238,.08); border-color: rgba(34,211,238,.20); }
          .rm-metric-icon.purple { color: #A78BFA; }
          .rm-metric-icon.blue { color: #60A5FA; background: rgba(59,130,246,.08); border-color: rgba(59,130,246,.20); }
          .rm-metric-icon.white { color: #E2E8F0; background: rgba(255,255,255,.05); border-color: rgba(255,255,255,.10); }

          .rm-metric-value {
            position: relative;
            z-index: 1;
            display: flex;
            align-items: baseline;
            gap: 4px;
            margin-top: 17px;
            color: #fff;
            font-size: 38px;
            line-height: 1;
            font-weight: 750;
            letter-spacing: -.035em;
          }

          .rm-metric-value.cyan { color: #22D3EE; }
          .rm-metric-value.purple { color: #A78BFA; }
          .rm-metric-value.blue { color: #60A5FA; }
          .rm-metric-value.white { color: #F8FAFC; }

          .rm-metric-value small {
            font-size: 15px;
            font-weight: 600;
            opacity: .72;
          }

          .rm-middle-grid {
            display: grid;
            grid-template-columns: minmax(0, 2fr) minmax(300px, 1fr);
            gap: 14px;
            margin-bottom: 14px;
          }

          .rm-panel {
            position: relative;
            box-sizing: border-box;
            padding: 20px;
            border: 1px solid rgba(71,85,105,.52);
            border-radius: 12px;
            background:
              linear-gradient(145deg, rgba(18,26,53,.96), rgba(11,16,35,.98));
            box-shadow: inset 0 1px 0 rgba(255,255,255,.025), 0 12px 32px rgba(0,0,0,.15);
            overflow: hidden;
          }

          .rm-insights-panel { border-color: rgba(34,211,238,.25); }

          .rm-insights-panel::after {
            content: "";
            position: absolute;
            width: 250px;
            height: 250px;
            right: -110px;
            top: -130px;
            border-radius: 50%;
            background: rgba(34,211,238,.065);
            filter: blur(48px);
            pointer-events: none;
          }

          .rm-panel-title > div {
            display: flex;
            align-items: center;
            gap: 10px;
          }

          .rm-panel-title h2,
          .rm-panel-heading h2 {
            margin: 0;
            color: #F8FAFC;
            font-size: 19px;
            line-height: 1.35;
            font-weight: 700;
            letter-spacing: -.01em;
          }

          .rm-title-icon { font-size: 20px; }
          .cyan { color: #22D3EE; }

          .rm-insight-list {
            position: relative;
            z-index: 1;
            display: grid;
            gap: 9px;
            margin-top: 18px;
          }

          .rm-insight-row {
            display: grid;
            grid-template-columns: 28px 1fr;
            gap: 12px;
            padding: 14px;
            border: 1px solid rgba(71,85,105,.34);
            border-radius: 8px;
            background: rgba(5,8,22,.62);
          }

          .rm-insight-icon {
            display: grid;
            place-items: center;
            width: 28px;
            height: 28px;
            border-radius: 7px;
            background: rgba(34,211,238,.07);
            color: #22D3EE;
          }

          .rm-insight-row p {
            margin: 0;
            color: #E2E8F0;
            font-size: 14px;
            line-height: 1.5;
          }

          .rm-insight-row span {
            display: block;
            margin-top: 5px;
            color: #94A3B8;
            font-size: 12px;
            line-height: 1.4;
          }

          .rm-company-list {
            display: grid;
            gap: 17px;
            margin-top: 20px;
          }

          .rm-company-row { display: grid; gap: 7px; }

          .rm-company-label {
            display: flex;
            justify-content: space-between;
            gap: 16px;
            color: #E2E8F0;
            font-size: 14px;
          }

          .rm-company-label strong { color: #60A5FA; font-weight: 700; }

          .rm-progress {
            height: 7px;
            border-radius: 999px;
            background: #202A4A;
            overflow: hidden;
          }

          .rm-progress span {
            display: block;
            height: 100%;
            border-radius: inherit;
            background: linear-gradient(90deg, #22D3EE, #3B82F6, #8B5CF6);
            box-shadow: 0 0 12px rgba(59,130,246,.35);
            transition: width .7s cubic-bezier(.22,1,.36,1);
          }

          .rm-small-link,
          .rm-panel-heading a {
            display: inline-flex;
            align-items: center;
            gap: 4px;
            color: #60A5FA;
            text-decoration: none;
            font-size: 12px;
            font-weight: 600;
          }

          .rm-small-link { margin-top: 20px; }
          .rm-small-link:hover,
          .rm-panel-heading a:hover { color: #22D3EE; text-decoration: underline; }

          .rm-bottom-grid {
            display: grid;
            grid-template-columns: minmax(0, 2fr) minmax(230px, 1fr) minmax(230px, 1fr);
            gap: 14px;
          }

          .rm-panel-heading {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 16px;
            margin-bottom: 18px;
          }

          .rm-document-table { display: grid; }

          .rm-table-head,
          .rm-table-row {
            display: grid;
            grid-template-columns: minmax(170px, 1.6fr) minmax(100px, 1fr) 58px 76px;
            align-items: center;
            column-gap: 12px;
          }

          .rm-table-head {
            padding: 0 0 10px;
            border-bottom: 1px solid rgba(71,85,105,.45);
            color: #94A3B8;
            font-size: 11px;
            font-weight: 700;
            letter-spacing: .06em;
            text-transform: uppercase;
          }

          .rm-table-row {
            min-height: 44px;
            border-bottom: 1px solid rgba(71,85,105,.22);
            color: #CBD5E1;
            text-decoration: none;
            font-size: 13px;
            transition: background .15s ease;
          }

          .rm-table-row:last-child { border-bottom: 0; }
          .rm-table-row:hover { background: rgba(59,130,246,.055); }

          .rm-file-name {
            display: flex;
            align-items: center;
            gap: 7px;
            min-width: 0;
            color: #F8FAFC;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
          }

          .rm-file-name svg { flex: 0 0 auto; color: #60A5FA; }
          .rm-score-cyan { color: #22D3EE; font-weight: 700; }

          .rm-roadmap {
            position: relative;
            margin-left: 8px;
            padding-left: 18px;
            border-left: 1px solid rgba(71,85,105,.6);
            display: grid;
            gap: 18px;
          }

          .rm-roadmap-step {
            position: relative;
            display: grid;
            gap: 2px;
          }

          .rm-roadmap-dot {
            position: absolute;
            left: -24px;
            top: 3px;
            width: 11px;
            height: 11px;
            border-radius: 50%;
            box-sizing: border-box;
            background: #202A4A;
            border: 1px solid #475569;
          }

          .rm-roadmap-step.active .rm-roadmap-dot {
            background: #22D3EE;
            border-color: #22D3EE;
            box-shadow: 0 0 12px rgba(34,211,238,.55);
          }

          .rm-roadmap-step strong {
            color: #F8FAFC;
            font-size: 14px;
            font-weight: 600;
          }

          .rm-roadmap-step small { color: #94A3B8; font-size: 12px; }

          .rm-skills-description {
            margin: 0 0 12px;
            color: #94A3B8;
            font-size: 13px;
            line-height: 1.5;
          }

          .rm-skill-chips {
            display: flex;
            flex-wrap: wrap;
            gap: 7px;
          }

          .rm-skill-chips span {
            padding: 6px 9px;
            border: 1px solid rgba(34,211,238,.42);
            border-radius: 6px;
            color: #67E8F9;
            background: rgba(34,211,238,.045);
            font-size: 12px;
            line-height: 1.2;
          }

          .rm-skill-chips b { font-weight: 800; }

          .rm-skill-empty {
            display: flex;
            gap: 8px;
            align-items: flex-start;
            color: #94A3B8;
            font-size: 13px;
            line-height: 1.5;
          }

          .rm-skill-empty svg { flex: 0 0 auto; margin-top: 2px; color: #22D3EE; }

          .rm-empty {
            min-height: 150px;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            gap: 7px;
            text-align: center;
            color: #94A3B8;
          }

          .rm-empty > svg { color: #64748B; font-size: 22px; }
          .rm-empty strong { color: #F8FAFC; font-size: 14px; }
          .rm-empty p { max-width: 380px; margin: 0; font-size: 12px; line-height: 1.5; }

          .rm-empty a {
            display: inline-flex;
            align-items: center;
            gap: 6px;
            margin-top: 6px;
            color: #60A5FA;
            font-size: 12px;
            text-decoration: none;
          }

          .rm-dashboard-footer {
            position: relative;
            z-index: 1;
            min-height: 112px;
            padding: 24px max(24px, calc((100vw - 1324px) / 2));
            display: grid;
            grid-template-columns: 1fr auto 1fr;
            align-items: center;
            gap: 24px;
            border-top: 1px solid rgba(71,85,105,.22);
            background: #0B1023;
          }

          .rm-dashboard-footer strong { color: #F8FAFC; font-size: 16px; }
          .rm-dashboard-footer div { display: flex; gap: 26px; }
          .rm-dashboard-footer a {
            color: #94A3B8;
            text-decoration: none;
            font-size: 14px;
          }

          .rm-dashboard-footer a:hover { color: #fff; }
          .rm-dashboard-footer > span {
            justify-self: end;
            color: #22D3EE;
            font-size: 13px;
          }

          @media (max-width: 1100px) {
            .rm-dashboard-main { width: min(100% - 32px, 1000px); }
            .rm-metrics-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
            .rm-bottom-grid { grid-template-columns: 1fr 1fr; }
            .rm-documents-panel { grid-column: 1 / -1; }
          }

          @media (max-width: 760px) {
            .rm-dashboard-main {
              width: min(100% - 24px, 620px);
              padding-top: 118px;
            }

            .rm-dashboard-header {
              align-items: flex-start;
              flex-direction: column;
              margin-bottom: 24px;
            }

            .rm-analyze-button { width: 100%; }
            .rm-metrics-grid,
            .rm-middle-grid,
            .rm-bottom-grid { grid-template-columns: 1fr; }

            .rm-documents-panel { grid-column: auto; }
            .rm-table-head,
            .rm-table-row {
              grid-template-columns: minmax(150px, 1.5fr) minmax(90px, 1fr) 52px;
            }

            .rm-table-head span:last-child,
            .rm-table-row span:last-child { display: none; }

            .rm-dashboard-footer {
              grid-template-columns: 1fr;
              gap: 14px;
              text-align: center;
              padding: 24px;
            }

            .rm-dashboard-footer div {
              justify-content: center;
              flex-wrap: wrap;
              gap: 16px;
            }

            .rm-dashboard-footer > span { justify-self: center; }
          }

          @media (max-width: 440px) {
            .rm-metrics-grid { grid-template-columns: 1fr; }
            .rm-panel { padding: 15px; }
            .rm-table-head,
            .rm-table-row {
              grid-template-columns: minmax(130px, 1.5fr) 60px 46px;
              column-gap: 8px;
            }

            .rm-table-head span:nth-child(2),
            .rm-table-row span:nth-child(2) { display: none; }
          }

          @media (prefers-reduced-motion: reduce) {
            .rm-analyze-button,
            .rm-progress span { transition: none; }

            .rm-analyze-button:hover { transform: none; }
          }
\n        `}} />
      </div>
    </AuthGuard>
  )
}

function MetricCard({ label, value, icon, tone = 'white', suffix = '%' }) {
  return (
    <motion.div
      className="rm-metric"
      variants={{
        hidden: { opacity: 0, y: 10 },
        visible: {
          opacity: 1,
          y: 0,
          transition: { duration: 0.42, ease }
        }
      }}
    >
      <div className="rm-metric-top">
        <span>{label}</span>
        <span className={`rm-metric-icon ${tone}`}>{icon}</span>
      </div>

      <div className={`rm-metric-value ${tone}`}>
        {value == null ? '—' : <AnimatedScore value={value} suffix={suffix} />}
      </div>
    </motion.div>
  )
}
