'use client'


import { accountStorage as localStorage } from '../../lib/accountStorage.js'
import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'

import Navbar from '../../components/Navbar'
import AuthGuard from '../../components/AuthGuard'

const fallbackSkillPlan = [
  {
    title: 'Strengthen core technical skills',
    description:
      'Improve the most important skills required for your selected role.',
    priority: 'High'
  },
  {
    title: 'Add missing ATS keywords',
    description:
      'Include role-specific keywords naturally inside summary, skills, and projects.',
    priority: 'High'
  },
  {
    title: 'Improve project impact',
    description:
      'Rewrite project bullets with tools, metrics, and measurable outcomes.',
    priority: 'Medium'
  },
  {
    title: 'Align resume with target company',
    description:
      'Customize your resume for the company and job role before applying.',
    priority: 'Medium'
  }
]

export default function SkillIntelligencePage() {
  const [analysis, setAnalysis] = useState(null)
  const [history, setHistory] = useState([])
  const [selectedReportId, setSelectedReportId] = useState('')
  const [toast, setToast] = useState(null)

  useEffect(() => {
    loadSkillData()
  }, [])

  const safeParse = (value, fallback = null) => {
    try {
      return JSON.parse(value)
    } catch {
      return fallback
    }
  }

  const safeArray = (value) => {
    return Array.isArray(value) ? value : []
  }

  const normalizeList = (value) => {
    if (Array.isArray(value)) {
      return value
        .map((item) => {
          if (typeof item === 'string') return item
          return item?.name || item?.skill || item?.keyword || ''
        })
        .filter(Boolean)
    }

    if (typeof value === 'string') {
      return value
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean)
    }

    return []
  }

  const normalizeScore = (value) => {
    const numberValue = Number(value)

    if (Number.isNaN(numberValue)) {
      return 0
    }

    return Math.max(0, Math.min(100, numberValue))
  }

  const showToast = (message, type = 'success') => {
    setToast({
      message,
      type
    })

    setTimeout(() => {
      setToast(null)
    }, 2600)
  }

  const loadSkillData = () => {
    if (typeof window === 'undefined') return

    const latestAnalysis = safeParse(
      localStorage.getItem('resumemind_latest_analysis'),
      null
    )

    const latestMeta = safeParse(
      localStorage.getItem('resumemind_latest_meta'),
      null
    )

    const analysisHistory = safeParse(
      localStorage.getItem('resumemind_analysis_history') || '[]',
      []
    )

    const savedReports = safeParse(
      localStorage.getItem('resumemind_saved_reports') || '[]',
      []
    )

    const combinedHistory = [
      ...safeArray(analysisHistory),
      ...safeArray(savedReports)
    ].filter((item, index, array) => {
      return index === array.findIndex((entry) => entry.id === item.id)
    })

    setHistory(combinedHistory)

    if (latestAnalysis) {
      setAnalysis({
        id: latestAnalysis.id || 'latest',
        result: latestAnalysis.result || latestAnalysis,
        meta: latestMeta || latestAnalysis.meta || {}
      })

      setSelectedReportId(latestAnalysis.id || 'latest')
      return
    }

    if (combinedHistory.length > 0) {
      const firstReport = combinedHistory[0]

      setAnalysis({
        id: firstReport.id,
        result: firstReport.result || firstReport,
        meta: firstReport.meta || {}
      })

      setSelectedReportId(firstReport.id)
    }
  }

  const handleReportChange = (event) => {
    const value = event.target.value

    setSelectedReportId(value)

    if (value === 'latest') {
      const latestAnalysis = safeParse(
        localStorage.getItem('resumemind_latest_analysis'),
        null
      )

      const latestMeta = safeParse(
        localStorage.getItem('resumemind_latest_meta'),
        null
      )

      if (latestAnalysis) {
        setAnalysis({
          id: latestAnalysis.id || 'latest',
          result: latestAnalysis.result || latestAnalysis,
          meta: latestMeta || latestAnalysis.meta || {}
        })
      }

      return
    }

    const selected = history.find(
      (item) => String(item.id) === String(value)
    )

    if (selected) {
      setAnalysis({
        id: selected.id,
        result: selected.result || selected,
        meta: selected.meta || {}
      })
    }
  }

  const skillData = useMemo(() => {
    const result = analysis?.result || {}

    const matchedSkills = normalizeList(
      result.matchedSkills ||
        result.skills ||
        result.detectedSkills ||
        result.presentSkills
    )

    const missingSkills = normalizeList(
      result.missingSkills ||
        result.skillGaps ||
        result.requiredMissingSkills
    )

    const missingKeywords = normalizeList(
      result.missingKeywords ||
        result.keywordGaps ||
        result.requiredKeywords
    )

    const suggestions = normalizeList(
      result.suggestions ||
        result.aiSuggestions ||
        result.improvementSuggestions ||
        result.recommendations
    )

    const detectedSkills = normalizeList(
      result.detectedSkills ||
        result.skills ||
        result.extractedSkills ||
        matchedSkills
    )

    const extraSkills = normalizeList(
      result.extraSkills ||
        result.additionalSkills ||
        result.resumeOnlySkills
    )

    const atsScore = normalizeScore(
      result.atsScore ||
        result.resumeHealthScore ||
        result.score
    )

    const jdMatchScore = normalizeScore(
      result.jdMatchScore ||
        result.jobMatchScore ||
        result.roleMatchScore
    )

    const companyMatch = normalizeScore(
      result.companyMatch ||
        result.companyMatchScore
    )

    const skillMatchScore = normalizeScore(
      result.skillMatchScore ||
        result.skillsMatchScore ||
        result.skillScore ||
        (
          matchedSkills.length + missingSkills.length > 0
            ? (matchedSkills.length /
                (matchedSkills.length + missingSkills.length)) *
              100
            : 0
        )
    )

    const keywordScore = normalizeScore(
      result.keywordScore ||
        result.keywordMatchScore ||
        (
          missingKeywords.length === 0
            ? 100
            : Math.max(0, 100 - missingKeywords.length * 5)
        )
    )

    const readinessScore = Math.round(
      (
        atsScore +
        jdMatchScore +
        companyMatch +
        skillMatchScore +
        keywordScore
      ) / 5
    )

    const priorityPlan = [
      ...missingSkills.slice(0, 5).map((skill) => ({
        title: `Learn or improve ${skill}`,
        description:
          `Add ${skill} through projects, certifications, or practical implementation.`,
        priority: 'High'
      })),

      ...missingKeywords.slice(0, 5).map((keyword) => ({
        title: `Add keyword: ${keyword}`,
        description:
          `Use ${keyword} naturally in your summary, skills, experience, or projects.`,
        priority: 'Medium'
      })),

      ...suggestions.slice(0, 4).map((suggestion) => ({
        title: suggestion,
        description:
          'Apply this recommendation to improve resume strength and role alignment.',
        priority: 'Medium'
      }))
    ]

    return {
      matchedSkills,
      missingSkills,
      missingKeywords,
      suggestions,
      detectedSkills,
      extraSkills,
      atsScore,
      jdMatchScore,
      companyMatch,
      skillMatchScore,
      keywordScore,
      readinessScore,
      priorityPlan:
        priorityPlan.length > 0 ? priorityPlan : fallbackSkillPlan
    }
  }, [analysis])

  const getScoreLabel = (score) => {
    if (score >= 85) return 'Excellent'
    if (score >= 70) return 'Strong'
    if (score >= 50) return 'Improving'
    return 'Needs Work'
  }

  const getScoreTone = (score) => {
    if (score >= 85) return 'excellent'
    if (score >= 70) return 'strong'
    if (score >= 50) return 'improving'
    return 'needs-work'
  }

  const exportSkillPlan = () => {
    const meta = analysis?.meta || {}

    const content = `
ResumeMind AI - Skill Intelligence Plan

Target Company: ${meta.company || 'Not selected'}
Target Role: ${meta.role || 'Not selected'}

ROLE READINESS SCORE
${skillData.readinessScore}%

ATS SCORE
${skillData.atsScore}%

JD MATCH
${skillData.jdMatchScore}%

COMPANY MATCH
${skillData.companyMatch}%

SKILL MATCH
${skillData.skillMatchScore}%

KEYWORD COVERAGE
${skillData.keywordScore}%

MATCHED SKILLS
${skillData.matchedSkills.join(', ') || 'No matched skills found.'}

MISSING SKILLS
${skillData.missingSkills.join(', ') || 'No missing skills found.'}

MISSING KEYWORDS
${skillData.missingKeywords.join(', ') || 'No missing keywords found.'}

DETECTED SKILLS
${skillData.detectedSkills.join(', ') || 'No detected skills found.'}

EXTRA SKILLS
${skillData.extraSkills.join(', ') || 'No extra skills found.'}

PRIORITY PLAN
${skillData.priorityPlan
  .map((item, index) => {
    return `${index + 1}. [${item.priority}] ${item.title}
   ${item.description}`
  })
  .join('\n\n')}
`

    const blob = new Blob([content.trim()], {
      type: 'text/plain;charset=utf-8'
    })

    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')

    link.href = url
    link.download = `skill-intelligence-plan-${Date.now()}.txt`

    document.body.appendChild(link)
    link.click()
    link.remove()

    URL.revokeObjectURL(url)

    showToast('Skill plan exported successfully')
  }

  const meta = analysis?.meta || {}

  return (
    <AuthGuard>
      <main className="skills-page">
        <div className="skills-bg-orb skills-bg-orb-one" />
        <div className="skills-bg-orb skills-bg-orb-two" />

        <div className="skills-container">
          <Navbar />

          {toast ? (
            <div className={`skills-toast ${toast.type}`}>
              {toast.message}
            </div>
          ) : null}

          {/* HERO */}
          <section className="skills-header">
            <div className="skills-header-copy">
              <span className="skills-eyebrow">
                SKILL INTELLIGENCE
              </span>

              <h1>
                Understand your <span>skill gaps.</span>
              </h1>

              <p>
                See which skills strengthen your target role, where your
                resume is falling short, and what to improve next.
              </p>

              {analysis ? (
                <div className="skills-target">
                  <span>Current target</span>
                  <strong>
                    {meta.company || 'Target Company'}
                    <b> • </b>
                    {meta.role || 'Target Role'}
                  </strong>
                </div>
              ) : null}
            </div>

            <div className="skills-header-actions">
              <Link href="/dashboard" className="skills-button secondary">
                Dashboard
              </Link>

              <Link href="/editor" className="skills-button secondary">
                Resume Editor
              </Link>

              <button
                type="button"
                className="skills-button primary"
                onClick={exportSkillPlan}
                disabled={!analysis}
              >
                Export Plan
              </button>
            </div>
          </section>

          {!analysis ? (
            <section className="skills-empty">
              <div className="skills-empty-icon">✦</div>

              <span className="skills-eyebrow">
                SKILL INTELLIGENCE
              </span>

              <h2>No skill data available yet</h2>

              <p>
                Analyze a resume first to generate skill intelligence,
                missing keywords, role readiness, and personalized
                improvement recommendations.
              </p>

              <Link href="/dashboard" className="skills-button primary">
                Analyze Resume
              </Link>
            </section>
          ) : (
            <>
              {/* REPORT SELECTOR */}
              <section className="skills-toolbar">
                <div>
                  <span className="skills-eyebrow">
                    ANALYSIS
                  </span>

                  <h2>
                    {meta.company || 'Target Company'}
                    <span> • </span>
                    {meta.role || 'Target Role'}
                  </h2>
                </div>

                <div className="skills-select-wrap">
                  <label htmlFor="skills-report">
                    Select report
                  </label>

                  <select
                    id="skills-report"
                    value={selectedReportId}
                    onChange={handleReportChange}
                  >
                    <option value="latest">
                      Latest Analysis
                    </option>

                    {history.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.meta?.company || 'Company'} —{' '}
                        {item.meta?.role || 'Role'}
                      </option>
                    ))}
                  </select>
                </div>
              </section>

              {/* READINESS */}
              <section className="skills-readiness">
                <div
                  className={`readiness-ring ${getScoreTone(
                    skillData.readinessScore
                  )}`}
                  style={{
                    '--readiness': `${skillData.readinessScore}%`
                  }}
                >
                  <div className="readiness-ring-inner">
                    <strong>{skillData.readinessScore}%</strong>
                    <span>Readiness</span>
                  </div>
                </div>

                <div className="readiness-content">
                  <span className="skills-eyebrow">
                    ROLE READINESS
                  </span>

                  <h2>
                    {getScoreLabel(skillData.readinessScore)}
                  </h2>

                  <p>
                    Your overall readiness based on ATS compatibility,
                    role alignment, company match, skills, and keywords.
                  </p>

                  <div className="readiness-bar">
                    <div
                      style={{
                        width: `${skillData.readinessScore}%`
                      }}
                    />
                  </div>
                </div>
              </section>

              {/* SCORE CARDS */}
              <section className="skills-overview">
                <div className="skills-overview-card primary">
                  <span>ATS SCORE</span>
                  <strong>{skillData.atsScore}%</strong>
                  <small>{getScoreLabel(skillData.atsScore)}</small>
                </div>

                <div className="skills-overview-card">
                  <span>JD MATCH</span>
                  <strong>{skillData.jdMatchScore}%</strong>
                  <small>{getScoreLabel(skillData.jdMatchScore)}</small>
                </div>

                <div className="skills-overview-card">
                  <span>COMPANY MATCH</span>
                  <strong>{skillData.companyMatch}%</strong>
                  <small>{getScoreLabel(skillData.companyMatch)}</small>
                </div>

                <div className="skills-overview-card">
                  <span>SKILL MATCH</span>
                  <strong>{skillData.skillMatchScore}%</strong>
                  <small>{getScoreLabel(skillData.skillMatchScore)}</small>
                </div>

                <div className="skills-overview-card">
                  <span>KEYWORD COVERAGE</span>
                  <strong>{skillData.keywordScore}%</strong>
                  <small>{getScoreLabel(skillData.keywordScore)}</small>
                </div>
              </section>

              {/* SKILLS */}
              <section className="skills-grid">
                {/* MATCHED */}
                <div className="skill-card matched">
                  <div className="skill-card-header">
                    <div>
                      <span className="skills-eyebrow">
                        YOUR STRENGTHS
                      </span>
                      <h2>Matched Skills</h2>
                    </div>

                    <span className="skill-count">
                      {skillData.matchedSkills.length}
                    </span>
                  </div>

                  <p className="skill-card-description">
                    Skills already aligned with your selected role and
                    target.
                  </p>

                  <div className="skill-tags">
                    {skillData.matchedSkills.length > 0 ? (
                      skillData.matchedSkills.map((skill, index) => (
                        <span key={`${skill}-${index}`}>
                          {skill}
                        </span>
                      ))
                    ) : (
                      <span className="empty-tag">
                        No matched skills found
                      </span>
                    )}
                  </div>
                </div>

                {/* MISSING */}
                <div className="skill-card missing">
                  <div className="skill-card-header">
                    <div>
                      <span className="skills-eyebrow">
                        PRIORITY GAP
                      </span>
                      <h2>Missing Skills</h2>
                    </div>

                    <span className="skill-count">
                      {skillData.missingSkills.length}
                    </span>
                  </div>

                  <p className="skill-card-description">
                    Skills that could improve your role alignment and
                    competitiveness.
                  </p>

                  <div className="skill-tags">
                    {skillData.missingSkills.length > 0 ? (
                      skillData.missingSkills.map((skill, index) => (
                        <span key={`${skill}-${index}`}>
                          + {skill}
                        </span>
                      ))
                    ) : (
                      <span className="success-tag">
                        ✓ No missing skills identified
                      </span>
                    )}
                  </div>
                </div>

                {/* KEYWORDS */}
                <div className="skill-card keywords">
                  <div className="skill-card-header">
                    <div>
                      <span className="skills-eyebrow">
                        ATS OPTIMIZATION
                      </span>
                      <h2>Missing Keywords</h2>
                    </div>

                    <span className="skill-count">
                      {skillData.missingKeywords.length}
                    </span>
                  </div>

                  <p className="skill-card-description">
                    Important terms that may improve ATS matching when
                    naturally supported by your experience.
                  </p>

                  <div className="skill-tags">
                    {skillData.missingKeywords.length > 0 ? (
                      skillData.missingKeywords.map((keyword, index) => (
                        <span key={`${keyword}-${index}`}>
                          {keyword}
                        </span>
                      ))
                    ) : (
                      <span className="success-tag">
                        ✓ No missing keywords detected
                      </span>
                    )}
                  </div>
                </div>

                {/* DETECTED */}
                <div className="skill-card detected">
                  <div className="skill-card-header">
                    <div>
                      <span className="skills-eyebrow">
                        DETECTED
                      </span>
                      <h2>Detected Skills</h2>
                    </div>

                    <span className="skill-count">
                      {skillData.detectedSkills.length}
                    </span>
                  </div>

                  <p className="skill-card-description">
                    Skills identified from your resume content.
                  </p>

                  <div className="skill-tags compact">
                    {skillData.detectedSkills.length > 0 ? (
                      skillData.detectedSkills
                        .slice(0, 20)
                        .map((skill, index) => (
                          <span key={`${skill}-${index}`}>
                            {skill}
                          </span>
                        ))
                    ) : (
                      <span className="empty-tag">
                        No detected skills found
                      </span>
                    )}
                  </div>
                </div>

                {/* EXTRA */}
                <div className="skill-card extra">
                  <div className="skill-card-header">
                    <div>
                      <span className="skills-eyebrow">
                        ADDITIONAL
                      </span>
                      <h2>Extra Skills</h2>
                    </div>

                    <span className="skill-count">
                      {skillData.extraSkills.length}
                    </span>
                  </div>

                  <p className="skill-card-description">
                    Skills present in your resume that are outside the
                    strongest target-role matches.
                  </p>

                  <div className="skill-tags compact">
                    {skillData.extraSkills.length > 0 ? (
                      skillData.extraSkills
                        .slice(0, 20)
                        .map((skill, index) => (
                          <span key={`${skill}-${index}`}>
                            {skill}
                          </span>
                        ))
                    ) : (
                      <span className="empty-tag">
                        No additional skills detected
                      </span>
                    )}
                  </div>
                </div>

                {/* AI SUGGESTIONS */}
                <div className="skill-card suggestions">
                  <div className="skill-card-header">
                    <div>
                      <span className="skills-eyebrow">
                        AI INSIGHTS
                      </span>
                      <h2>AI Suggestions</h2>
                    </div>

                    <span className="skill-count">
                      {skillData.suggestions.length}
                    </span>
                  </div>

                  <p className="skill-card-description">
                    Practical improvements based on your current resume
                    analysis.
                  </p>

                  <div className="suggestion-list">
                    {skillData.suggestions.length > 0 ? (
                      skillData.suggestions
                        .slice(0, 6)
                        .map((suggestion, index) => (
                          <div
                            className="suggestion-item"
                            key={`${suggestion}-${index}`}
                          >
                            <span>{String(index + 1).padStart(2, '0')}</span>

                            <p>{suggestion}</p>
                          </div>
                        ))
                    ) : (
                      <p className="muted">
                        No additional suggestions available for this
                        analysis.
                      </p>
                    )}
                  </div>
                </div>
              </section>

              {/* BOTTOM GRID */}
              <section className="skills-bottom-grid">
                {/* COMPANY FIT */}
                <div className="skills-side-card">
                  <span className="skills-eyebrow">
                    COMPANY FIT
                  </span>

                  <div className="side-score">
                    <strong>{skillData.companyMatch}%</strong>
                    <span>
                      {getScoreLabel(skillData.companyMatch)}
                    </span>
                  </div>

                  <p>
                    Alignment between your resume and the selected
                    company target.
                  </p>

                  <div className="mini-progress">
                    <div
                      style={{
                        width: `${skillData.companyMatch}%`
                      }}
                    />
                  </div>
                </div>

                {/* KEYWORD COVERAGE */}
                <div className="skills-side-card">
                  <span className="skills-eyebrow">
                    KEYWORD COVERAGE
                  </span>

                  <div className="side-score">
                    <strong>{skillData.keywordScore}%</strong>
                    <span>
                      {getScoreLabel(skillData.keywordScore)}
                    </span>
                  </div>

                  <p>
                    Estimated keyword coverage based on missing keyword
                    signals in this analysis.
                  </p>

                  <div className="mini-progress">
                    <div
                      style={{
                        width: `${skillData.keywordScore}%`
                      }}
                    />
                  </div>
                </div>

                {/* NEXT STEP */}
                <div className="skills-action-card">
                  <span className="skills-eyebrow">
                    NEXT STEP
                  </span>

                  <h2>Turn gaps into progress.</h2>

                  <p>
                    Use your missing skills to build a focused learning
                    plan for your target role.
                  </p>

                  <Link href="/learning/recommended">
                    Open Learning Path →
                  </Link>
                </div>

                {/* JD */}
                <div className="skills-action-card">
                  <span className="skills-eyebrow">
                    JOB DESCRIPTION
                  </span>

                  <h2>Go deeper into role requirements.</h2>

                  <p>
                    Review the job description signals behind your skill
                    and keyword gaps.
                  </p>

                  <Link href="/skills/job-description">
                    View Job Description →
                  </Link>
                </div>
              </section>

              {/* ROADMAP */}
              <section className="skills-roadmap">
                <div className="roadmap-heading">
                  <div>
                    <span className="skills-eyebrow">
                      PRIORITY ROADMAP
                    </span>

                    <h2>What to improve next</h2>

                    <p>
                      A practical learning and resume improvement plan
                      based on your analysis.
                    </p>
                  </div>
                </div>

                <div className="roadmap-list">
                  {skillData.priorityPlan.map((item, index) => (
                    <div
                      className="roadmap-item"
                      key={`${item.title}-${index}`}
                    >
                      <div className="roadmap-number">
                        {index + 1}
                      </div>

                      <div className="roadmap-content">
                        <span
                          className={`priority-pill ${String(
                            item.priority
                          ).toLowerCase()}`}
                        >
                          {item.priority}
                        </span>

                        <h3>{item.title}</h3>

                        <p>{item.description}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </>
          )}

          <footer className="skills-footer">
            <span>ResumeMind AI</span>
            <span>Skill Intelligence</span>
          </footer>
        </div>
      </main>
    </AuthGuard>
  )
}