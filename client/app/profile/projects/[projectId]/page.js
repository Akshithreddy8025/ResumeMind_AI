'use client'


import { accountStorage as localStorage } from '../../../../lib/accountStorage.js'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'

import AuthGuard from '../../../../components/AuthGuard'
import Navbar from '../../../../components/Navbar'
import { parseProjectRouteId } from '../../../../lib/workspaceRoutes'

function readArray(key) {
  try {
    const value = JSON.parse(localStorage.getItem(key) || '[]')
    return Array.isArray(value) ? value : []
  } catch (error) {
    console.error(`Unable to read ${key}:`, error)
    return []
  }
}

function projectText(value) {
  if (value === null || value === undefined || value === '') return ''
  if (typeof value === 'string' || typeof value === 'number') return String(value)
  if (Array.isArray(value)) return value.map(projectText).filter(Boolean).join(', ')
  return Object.values(value).map(projectText).filter(Boolean).join(' · ')
}

export default function ProjectDetailPage() {
  const params = useParams()
  const [record, setRecord] = useState(null)
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    const route = parseProjectRouteId(params.projectId)
    if (!route || route.resumeId === undefined || !Number.isInteger(route.projectIndex)) {
      setLoaded(true)
      return
    }

    const resumes = [
      ...readArray('resumemind_saved_resumes'),
      ...readArray('resumemind_created_resumes')
    ]
    const resume = resumes.find((item) => String(item?.id) === String(route.resumeId))
    const data = resume?.data && typeof resume.data === 'object' ? resume.data : resume
    const projects = Array.isArray(data?.projects) ? data.projects : []
    const project = projects[route.projectIndex]

    if (project) {
      setRecord({
        resumeTitle: resume.title || resume.resumeTitle || resume.name || 'Saved resume',
        project: typeof project === 'string' ? { name: project } : project
      })
    }
    setLoaded(true)
  }, [params.projectId])

  const project = record?.project
  const details = project
    ? [
        ['Technology', projectText(project.techStack || project.technologies)],
        ['Problem solved', projectText(project.problemSolved || project.description)],
        ['Role', projectText(project.userRole || project.role)],
        ['Features', projectText(project.features)],
        ['Dataset or API', projectText(project.datasetOrApi)],
        ['Impact', projectText(project.impact)],
        ['GitHub', projectText(project.githubLink)],
        ['Deployment', projectText(project.deploymentLink)]
      ].filter(([, value]) => value)
    : []

  return (
    <AuthGuard>
      <main className="page workspace-route">
        <div className="glow one" aria-hidden="true" />
        <div className="glow two" aria-hidden="true" />
        <div className="glow three" aria-hidden="true" />
        <div className="container">
          <Navbar />
          {record ? (
            <>
              <header className="workspace-route__header">
                <p className="workspace-route__eyebrow">Saved project</p>
                <h1>{project.name || project.title || 'Project details'}</h1>
                <p>From {record.resumeTitle}</p>
              </header>
              <section className="workspace-route__card">
                {details.length ? (
                  <dl className="workspace-route__details">
                    {details.map(([label, value]) => (
                      <div key={label}>
                        <dt>{label}</dt>
                        <dd>{value}</dd>
                      </div>
                    ))}
                  </dl>
                ) : (
                  <p className="workspace-route__muted">No additional project details were saved.</p>
                )}
              </section>
            </>
          ) : loaded ? (
            <section className="workspace-route__empty">
              <h1>Project not found</h1>
              <p>This project is not present in the locally saved resume data.</p>
            </section>
          ) : (
            <section className="workspace-route__empty" aria-live="polite">Loading saved project…</section>
          )}
          <div className="workspace-route__actions">
            <Link href="/profile" className="button secondary-btn">Back to profile</Link>
            <Link href="/resumes" className="button secondary-btn">My resumes</Link>
          </div>
        </div>
      </main>
    </AuthGuard>
  )
}