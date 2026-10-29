'use client'


import { accountStorage as localStorage } from '../../../../lib/accountStorage.js'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'

import AuthGuard from '../../../../components/AuthGuard'
import Navbar from '../../../../components/Navbar'

const resumeKeys = ['resumemind_saved_resumes', 'resumemind_created_resumes']

function readResumes(key) {
  try {
    const parsed = JSON.parse(localStorage.getItem(key) || '[]')
    return Array.isArray(parsed) ? parsed : []
  } catch (error) {
    console.error(`Unable to read ${key}:`, error)
    return []
  }
}

function getResumeFields(record) {
  const data = record?.data && typeof record.data === 'object' ? record.data : record
  return {
    title: record?.title || record?.resumeTitle || data?.resumeTitle || data?.title || '',
    targetRole: record?.targetRole || record?.role || data?.targetRole || data?.role || '',
    targetCompany: record?.targetCompany || record?.company || data?.targetCompany || data?.company || '',
    summary: data?.professionalSummary || data?.summary || data?.profileSummary || record?.summary || ''
  }
}

export default function ResumeEditPage() {
  const params = useParams()
  const [record, setRecord] = useState(null)
  const [fields, setFields] = useState({ title: '', targetRole: '', targetCompany: '', summary: '' })
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    const resumeId = Array.isArray(params.resumeId) ? params.resumeId[0] : params.resumeId
    const resumes = resumeKeys.flatMap(readResumes)
    const selected = resumes.find((item) => String(item?.id) === String(resumeId))
    if (selected) {
      setRecord(selected)
      setFields(getResumeFields(selected))
    }
    setLoading(false)
  }, [params.resumeId])

  const updateField = (field, value) => {
    setFields((current) => ({ ...current, [field]: value }))
    setMessage('')
    setError('')
  }

  const saveResume = (event) => {
    event.preventDefault()
    if (!record) return

    setSaving(true)
    setMessage('')
    setError('')

    try {
      const now = new Date().toISOString()
      const updated = {
        ...record,
        title: fields.title.trim() || record.title || 'Improved Resume',
        targetRole: fields.targetRole.trim(),
        targetCompany: fields.targetCompany.trim(),
        updatedAt: now
      }

      if (record.data && typeof record.data === 'object') {
        updated.data = {
          ...record.data,
          resumeTitle: fields.title.trim() || record.data.resumeTitle || record.title || 'Improved Resume',
          targetRole: fields.targetRole.trim(),
          targetCompany: fields.targetCompany.trim(),
          professionalSummary: fields.summary
        }
      } else {
        updated.summary = fields.summary
      }

      const containingKeys = resumeKeys.filter((key) =>
        readResumes(key).some((item) => String(item?.id) === String(record.id))
      )

      if (!containingKeys.length) {
        throw new Error('This resume is no longer present in saved resume data.')
      }

      for (const key of containingKeys) {
        const next = readResumes(key).map((item) =>
          String(item?.id) === String(record.id) ? updated : item
        )
        localStorage.setItem(key, JSON.stringify(next))
      }

      localStorage.setItem('resumemind_selected_resume', JSON.stringify(updated))
      localStorage.setItem('resumemind_editor_resume', JSON.stringify(updated))
      window.dispatchEvent(new Event('resumemind:workspace-updated'))
      setRecord(updated)
      setMessage('Resume changes saved.')
    } catch (saveError) {
      console.error('Unable to save resume:', saveError)
      setError(saveError.message || 'Unable to save resume changes.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <AuthGuard>
      <main className="page workspace-route">
        <div className="glow one" aria-hidden="true" />
        <div className="glow two" aria-hidden="true" />
        <div className="glow three" aria-hidden="true" />
        <div className="container">
          <Navbar />
          <header className="workspace-route__header">
            <p className="workspace-route__eyebrow">Resume workspace</p>
            <h1>Edit resume</h1>
            <p>Changes are saved to the existing locally stored resume record.</p>
          </header>

          {loading ? (
            <section className="workspace-route__empty" aria-live="polite">Loading saved resume…</section>
          ) : !record ? (
            <section className="workspace-route__empty">
              <h2>Resume not found</h2>
              <p>This resume is not present in the locally saved resume data.</p>
              <Link className="button" href="/resumes">Back to resumes</Link>
            </section>
          ) : (
            <form className="workspace-route__form" onSubmit={saveResume}>
              <label>
                Resume title
                <input value={fields.title} onChange={(event) => updateField('title', event.target.value)} />
              </label>
              <label>
                Target role
                <input value={fields.targetRole} onChange={(event) => updateField('targetRole', event.target.value)} />
              </label>
              <label>
                Target company
                <input value={fields.targetCompany} onChange={(event) => updateField('targetCompany', event.target.value)} />
              </label>
              <label className="workspace-route__full-field">
                Professional summary
                <textarea rows="7" value={fields.summary} onChange={(event) => updateField('summary', event.target.value)} />
              </label>
              {error ? <p className="workspace-route__error" role="alert">{error}</p> : null}
              {message ? <p className="workspace-route__success" role="status">{message}</p> : null}
              <div className="workspace-route__actions">
                <button className="button" type="submit" disabled={saving}>
                  {saving ? 'Saving…' : 'Save changes'}
                </button>
                <Link className="button secondary-btn" href={`/resumes/${encodeURIComponent(String(record.id))}/preview`}>
                  Preview resume
                </Link>
                <Link className="button secondary-btn" href={`/editor?resumeId=${encodeURIComponent(String(record.id))}`}>
                  Open full editor
                </Link>
                <Link className="button secondary-btn" href="/resumes">Back to resumes</Link>
              </div>
            </form>
          )}
        </div>
      </main>
    </AuthGuard>
  )
}