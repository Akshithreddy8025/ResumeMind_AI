'use client'


import { accountStorage as localStorage } from '../../../../lib/accountStorage.js'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'

import AuthGuard from '../../../../components/AuthGuard'
import Navbar from '../../../../components/Navbar'
import { skillSlug } from '../../../../lib/workspaceRoutes'

function parseStored(key, fallback) {
  try {
    const value = localStorage.getItem(key)
    return value ? JSON.parse(value) : fallback
  } catch (error) {
    console.error(`Unable to read ${key}:`, error)
    return fallback
  }
}

function list(value) {
  if (Array.isArray(value)) {
    return value.map((item) => {
      if (typeof item === 'string') return item
      return item?.name || item?.skill || item?.keyword || ''
    }).filter(Boolean)
  }
  if (typeof value === 'string') return value.split(',').map((item) => item.trim()).filter(Boolean)
  return []
}

export default function SkillLearningPathPage() {
  const params = useParams()
  const [skill, setSkill] = useState('')
  const [steps, setSteps] = useState([])
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    const skillId = Array.isArray(params.skillId) ? params.skillId[0] : params.skillId
    const latest = parseStored('resumemind_latest_analysis', null)
    const history = parseStored('resumemind_analysis_history', [])
    const savedReports = parseStored('resumemind_saved_reports', [])
    const records = [
      ...(latest && typeof latest === 'object' ? [latest] : []),
      ...(Array.isArray(history) ? history : []),
      ...(Array.isArray(savedReports) ? savedReports : [])
    ].filter((item, index, all) =>
      index === all.findIndex((entry) => String(entry?.id || '') === String(item?.id || ''))
    )
    const matching = records.map((record) => {
      const result = record?.result || record || {}
      const skills = [
        ...list(result.missingSkills),
        ...list(result.detectedSkills),
        ...list(result.matchedSkills),
        ...list(result.skills),
        ...list(result.extraSkills)
      ]
      const matchedSkill = skills.find((item) => skillSlug(item) === skillId)
      if (!matchedSkill) return null

      const roadmap = result.roadmap ||
        result.careerRoadmap ||
        result.learningRoadmap ||
        result.roleRoadmap ||
        []
      const relatedSteps = (Array.isArray(roadmap) ? roadmap : [])
        .filter((step) => {
          const stepSkills = list(typeof step === 'string' ? [step] : step?.skills || step?.skill)
          return stepSkills.some((item) => skillSlug(item) === skillId) ||
            skillSlug(typeof step === 'string' ? step : step?.title || step?.name) === skillId
        })
        .map((step) => typeof step === 'string'
          ? { title: step, description: '', resources: [] }
          : {
              title: step?.title || step?.name || step?.step || matchedSkill,
              description: step?.description || step?.details || step?.reason || '',
              resources: Array.isArray(step?.resources || step?.recommendedResources)
                ? (step.resources || step.recommendedResources)
                : []
            })

      return { skill: matchedSkill, steps: relatedSteps }
    }).find(Boolean)

    if (matching) {
      setSkill(matching.skill)
      setSteps(matching.steps)
    }
    setLoaded(true)
  }, [params.skillId])

  return (
    <AuthGuard>
      <main className="page workspace-route">
        <div className="glow one" aria-hidden="true" />
        <div className="glow two" aria-hidden="true" />
        <div className="glow three" aria-hidden="true" />
        <div className="container">
          <Navbar />
          {skill ? (
            <>
              <header className="workspace-route__header">
                <p className="workspace-route__eyebrow">Skill learning data</p>
                <h1>{skill}</h1>
                <p>Learning steps and resources shown here are taken from your saved analysis.</p>
              </header>
              {steps.length ? (
                <div className="workspace-route__grid">
                  {steps.map((step, index) => (
                    <section className="workspace-route__card" key={`${step.title}-${index}`}>
                      <p className="workspace-route__eyebrow">Saved roadmap step {index + 1}</p>
                      <h2>{step.title}</h2>
                      {step.description ? <p>{step.description}</p> : null}
                      {step.resources.length ? (
                        <ul className="workspace-route__list">
                          {step.resources.map((resource, resourceIndex) => (
                            <li key={`${resource?.title || resource?.name || resource}-${resourceIndex}`}>
                              {typeof resource === 'string'
                                ? resource
                                : resource?.url
                                  ? <a href={resource.url} target="_blank" rel="noreferrer">{resource.title || resource.name || resource.url}</a>
                                  : resource?.title || resource?.name || 'Saved learning resource'}
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="workspace-route__muted">No resource links were saved for this step.</p>
                      )}
                    </section>
                  ))}
                </div>
              ) : (
                <section className="workspace-route__empty">
                  <h2>No skill-specific learning resources saved</h2>
                  <p>The analysis identifies this skill but does not include matching roadmap steps or resource links.</p>
                </section>
              )}
            </>
          ) : loaded ? (
            <section className="workspace-route__empty">
              <h1>Skill data unavailable</h1>
              <p>This skill was not found in the locally saved analysis data.</p>
            </section>
          ) : (
            <section className="workspace-route__empty" aria-live="polite">Loading saved skill data…</section>
          )}
          <div className="workspace-route__actions">
            <Link href="/learning/recommended" className="button secondary-btn">Recommended learning</Link>
            <Link href="/skills" className="button secondary-btn">Back to skills</Link>
          </div>
        </div>
      </main>
    </AuthGuard>
  )
}