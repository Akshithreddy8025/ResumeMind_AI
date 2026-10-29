'use client'


import { accountStorage as localStorage } from '../../../lib/accountStorage.js'
import { useEffect, useState } from 'react'
import Link from 'next/link'

import AuthGuard from '../../../components/AuthGuard'
import Navbar from '../../../components/Navbar'
import UploadBox from '../../../components/UploadBox'

function parseStored(value) {
  try {
    return value ? JSON.parse(value) : null
  } catch (error) {
    console.error('Unable to read the saved analysis:', error)
    return null
  }
}

export default function JobDescriptionAnalysisPage() {
  const [analysis, setAnalysis] = useState(null)
  const [analysisMeta, setAnalysisMeta] = useState({})
  const [reportId, setReportId] = useState('')

  useEffect(() => {
    const latest = parseStored(localStorage.getItem('resumemind_latest_analysis'))
    const meta = parseStored(localStorage.getItem('resumemind_latest_meta'))
    if (latest) {
      setAnalysis(latest.result || latest)
      setAnalysisMeta(meta || latest.meta || {})
      setReportId(latest.id || '')
    }
  }, [])

  const onAnalysisComplete = (report) => {
    setReportId(report?.id || '')
    setAnalysis(report?.result || null)
    setAnalysisMeta(report?.meta || {})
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
            <p className="workspace-route__eyebrow">Job description analysis</p>
            <h1>Compare a resume with a job description</h1>
            <p>
              This flow uses the existing resume-analysis endpoint. Upload a PDF resume and add
              the target job description in the analysis form.
            </p>
          </header>

          <section className="workspace-route__card">
            <UploadBox
              setResult={setAnalysis}
              setAnalysisMeta={setAnalysisMeta}
              onAnalysisComplete={onAnalysisComplete}
            />
          </section>

          {analysis ? (
            <section className="workspace-route__card workspace-route__result">
              <p className="workspace-route__eyebrow">Saved analysis result</p>
              <h2>{analysisMeta.fileName || 'Resume analysis'}</h2>
              <p>
                {analysisMeta.company || 'Company not specified'}
                {' · '}
                {analysisMeta.role || 'Role not specified'}
              </p>
              {analysis.atsScore !== undefined ? <p>ATS score: {analysis.atsScore}%</p> : null}
              {analysis.jdMatchScore !== undefined ? <p>Job description match: {analysis.jdMatchScore}%</p> : null}
              {analysis.summary || analysis.aiSummary ? (
                <p>{analysis.summary || analysis.aiSummary}</p>
              ) : null}
              {reportId ? (
                <Link className="button secondary-btn" href={`/report/${encodeURIComponent(String(reportId))}`}>
                  Open saved report
                </Link>
              ) : null}
            </section>
          ) : null}

          <div className="workspace-route__actions">
            <Link href="/skills" className="button secondary-btn">Back to skills</Link>
            <Link href="/dashboard" className="button secondary-btn">Dashboard</Link>
          </div>
        </div>
      </main>
    </AuthGuard>
  )
}