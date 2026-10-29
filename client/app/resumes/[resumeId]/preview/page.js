'use client'


import { accountStorage as localStorage } from '../../../../lib/accountStorage.js'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'

import AuthGuard from '../../../../components/AuthGuard'
import Navbar from '../../../../components/Navbar'

function readResumes(key) {
  try {
    const parsed = JSON.parse(localStorage.getItem(key) || '[]')
    return Array.isArray(parsed) ? parsed : []
  } catch (error) {
    console.error(`Unable to read ${key}:`, error)
    return []
  }
}

function textValue(value) {
  if (value === null || value === undefined || value === '') return ''
  if (typeof value === 'string' || typeof value === 'number') return String(value)
  if (Array.isArray(value)) return value.map(textValue).filter(Boolean).join('\n')
  return Object.entries(value)
    .map(([key, item]) => `${key}: ${textValue(item)}`)
    .filter((line) => !line.endsWith(': '))
    .join('\n')
}

export default function ResumePreviewPage() {
  const params = useParams()
  const [resume, setResume] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const resumeId = Array.isArray(params.resumeId) ? params.resumeId[0] : params.resumeId
    const resumes = [
      ...readResumes('resumemind_saved_resumes'),
      ...readResumes('resumemind_created_resumes')
    ]
    setResume(resumes.find((item) => String(item?.id) === String(resumeId)) || null)
    setLoading(false)
  }, [params.resumeId])

  const data = resume?.data && typeof resume.data === 'object' ? resume.data : resume
  const sections = resume ? [
    ['Professional summary', data?.professionalSummary || data?.summary || data?.profileSummary || resume.summary],
    ['Skills', data?.skills || resume.skills || resume.detectedSkills],
    ['Projects', data?.projects || resume.projects || resume.projectDetails],
    ['Experience', data?.experience || resume.experience || resume.workExperience],
    ['Education', data?.education || resume.education],
    ['Certifications', data?.certifications || resume.certifications],
    ['Achievements', data?.achievements || resume.achievements],
    ['Resume text', data?.resumeText || data?.fullResume || resume.resumeText || resume.fullResume]
  ].map(([title, value]) => [title, textValue(value)]).filter(([, value]) => value) : []

  return (
    <AuthGuard>
      <main className="page workspace-route">
        <div className="glow one" aria-hidden="true" />
        <div className="glow two" aria-hidden="true" />
        <div className="glow three" aria-hidden="true" />
        <div className="container">
          <Navbar />
          {loading ? (
            <section className="workspace-route__empty" aria-live="polite">Loading saved resume…</section>
          ) : !resume ? (
            <section className="workspace-route__empty">
              <h1>Resume not found</h1>
              <p>This resume is not present in the locally saved resume data.</p>
              <Link className="button" href="/resumes">Back to resumes</Link>
            </section>
          ) : (
            <>
              <header className="workspace-route__header">
                <p className="workspace-route__eyebrow">Resume preview</p>
                <h1>{resume.title || resume.resumeTitle || data?.resumeTitle || resume.name || 'Saved resume'}</h1>
                <p>
                  {[
                    resume.targetRole || resume.role || data?.targetRole || data?.role,
                    resume.targetCompany || resume.company || data?.targetCompany || data?.company
                  ]
                    .filter(Boolean)
                    .join(' · ') || 'No target role or company saved'}
                </p>
              </header>
              <article className="workspace-route__preview">
                {sections.length ? sections.map(([title, content]) => (
                  <section key={title}>
                    <h2>{title}</h2>
                    <p>{content}</p>
                  </section>
                )) : (
                  <p className="workspace-route__muted">No resume content was saved for preview.</p>
                )}
              </article>
              <div className="workspace-route__actions">
                <Link className="button" href={`/resumes/${encodeURIComponent(String(resume.id))}/edit`}>Edit resume</Link>
                <Link className="button secondary-btn" href="/resumes">Back to resumes</Link>
              </div>
            </>
          )}
        </div>
      </main>
    </AuthGuard>
  )
}