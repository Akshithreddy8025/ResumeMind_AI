'use client'


import { accountStorage as localStorage } from '../../../lib/accountStorage.js'
import { useEffect, useState } from 'react'
import Link from 'next/link'

import AuthGuard from '../../../components/AuthGuard'
import Navbar from '../../../components/Navbar'
import { skillSlug } from '../../../lib/workspaceRoutes'

function parseStored(key, fallback) {
  try {
    const value = localStorage.getItem(key)
    return value ? JSON.parse(value) : fallback
  } catch (error) {
    console.error(`Unable to read ${key}:`, error)
    return fallback
  }
}

function asList(value) {
  if (Array.isArray(value)) {
    return value.map((item) => {
      if (typeof item === 'string') return item
      return item?.name || item?.skill || item?.keyword || item?.title || ''
    }).filter(Boolean)
  }

  if (typeof value === 'string') {
    return value.split(',').map((item) => item.trim()).filter(Boolean)
  }

  return []
}

export default function RecommendedLearningPage() {
  const [analysis, setAnalysis] = useState(null)
  const [missingSkills, setMissingSkills] = useState([])
  const [suggestions, setSuggestions] = useState([])

  useEffect(() => {
    const latest = parseStored('resumemind_latest_analysis', null)
    const history = parseStored('resumemind_analysis_history', [])
    const savedReports = parseStored('resumemind_saved_reports', [])
    const records = [
      ...(latest && typeof latest === 'object' ? [latest] : []),
      ...(Array.isArray(history) ? history : []),
      ...(Array.isArray(savedReports) ? savedReports : [])
    ].filter((item, index, list) =>
      index === list.findIndex((entry) => String(entry?.id || '') === String(item?.id || ''))
    )
    const record = records[0]
    const result = record?.result || record || null

    if (!result) return

    setAnalysis({
      result,
      meta: parseStored('resumemind_latest_meta', null) || record?.meta || {}
    })
    setMissingSkills(asList(result.missingSkills || result.skillGaps))
    setSuggestions(asList(
      result.suggestions ||
      result.aiSuggestions ||
      result.improvementSuggestions ||
      result.recommendations
    ))
  }, [])

  return (
    <AuthGuard>
      <main className="page workspace-route">
        <div className="glow one" aria-hidden="true" />
        <div className="glow two" aria-hidden="true" />
        <div className="glow three" aria-hidden="true" />
        <div className="container">
          <Navbar />
          <header className="workspace-route__header">
            <p className="workspace-route__eyebrow">Learning recommendations</p>
            <h1>Recommended Learning</h1>
            <p>
              Recommendations are drawn from skills and suggestions in your saved analysis.
              No courses or external resources are added unless they are present in that data.
            </p>
          </header>

          {!analysis ? (
            <section className="workspace-route__empty">
              <h2>No analysis data available</h2>
              <p>Analyze a resume to see skill gaps and recommendations here.</p>
              <Link className="button" href="/dashboard">Analyze a resume</Link>
            </section>
          ) : (
            <>
              <p className="workspace-route__context">
                Current target: {analysis.meta?.company || 'Not specified'} / {analysis.meta?.role || 'Not specified'}
              </p>
              <div className="workspace-route__grid">
                <section className="workspace-route__card">
                  <p className="workspace-route__eyebrow">Skills to focus on</p>
                  <h2>Identified skill gaps</h2>
                  {missingSkills.length ? (
                    <ul className="workspace-route__list">
                      {missingSkills.map((skill) => (
                        <li key={skill}>
                          <span>{skill}</span>
                          <Link href={`/skills/${skillSlug(skill)}/learning-path`}>
                            View available learning data
                          </Link>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="workspace-route__muted">
                      This analysis does not contain missing-skill data.
                    </p>
                  )}
                </section>

                <section className="workspace-route__card">
                  <p className="workspace-route__eyebrow">Saved analysis</p>
                  <h2>Existing recommendations</h2>
                  {suggestions.length ? (
                    <ul className="workspace-route__list">
                      {suggestions.map((suggestion, index) => (
                        <li key={`${suggestion}-${index}`}>{suggestion}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="workspace-route__muted">
                      No learning or improvement suggestions were included in this analysis.
                    </p>
                  )}
                </section>
              </div>
            </>
          )}
          <div className="workspace-route__actions">
            <Link href="/roadmap" className="button secondary-btn">Back to roadmap</Link>
            <Link href="/skills" className="button secondary-btn">Skill intelligence</Link>
          </div>
        </div>
      </main>
    </AuthGuard>
  )
}