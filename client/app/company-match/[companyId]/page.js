'use client'


import { accountStorage as localStorage } from '../../../lib/accountStorage.js'
import Link from 'next/link'
import { useParams, useRouter, useSearchParams } from 'next/navigation'

import AuthGuard from '../../../components/AuthGuard'
import Navbar from '../../../components/Navbar'
import { companyRoles } from '../../../data/companyRoles'
import { companySlug } from '../../../lib/workspaceRoutes'

export default function CompanyDetailPage() {
  const params = useParams()
  const searchParams = useSearchParams()
  const router = useRouter()
  const companyId = Array.isArray(params.companyId) ? params.companyId[0] : params.companyId
  const company = companyRoles.find((item) => companySlug(item.company) === companyId)
  const selectedRole = searchParams.get('role') || ''
  const roleIsAvailable = Boolean(company?.roles.includes(selectedRole))

  const selectTarget = () => {
    if (!company || !roleIsAvailable) return

    localStorage.setItem('resumemind_target_selection', JSON.stringify({
      company: company.company,
      role: selectedRole,
      selectedAt: new Date().toISOString()
    }))
    router.push('/dashboard')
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
            <p className="workspace-route__eyebrow">Company + Role Explorer</p>
            <h1>{company ? company.company : 'Company not found'}</h1>
            <p>
              {company
                ? 'Company and role information available in the ResumeMind catalog.'
                : 'This company is not present in the current company and role catalog.'}
            </p>
          </header>

          {!company ? (
            <section className="workspace-route__empty">
              <h2>No company details available</h2>
              <p>Choose a company from the current catalog to view its listed roles.</p>
              <Link className="button" href="/company-match">Back to companies</Link>
            </section>
          ) : (
            <div className="workspace-route__grid">
              <section className="workspace-route__card">
                <p className="workspace-route__eyebrow">Catalog details</p>
                <h2>{company.type}</h2>
                <p>{company.category}</p>
                <p className="workspace-route__muted">Listed location: {company.location}</p>
              </section>

              <section className="workspace-route__card">
                <p className="workspace-route__eyebrow">Available roles</p>
                <h2>{company.roles.length} roles listed</h2>
                <div className="workspace-route__role-list">
                  {company.roles.map((role) => (
                    <Link
                      className={selectedRole === role ? 'is-selected' : ''}
                      href={`/company-match/${companySlug(company.company)}?role=${encodeURIComponent(role)}`}
                      key={role}
                    >
                      {role}
                    </Link>
                  ))}
                </div>
                {selectedRole && !roleIsAvailable ? (
                  <p className="workspace-route__notice" role="status">
                    The selected role is not listed for this company.
                  </p>
                ) : null}
                {roleIsAvailable ? (
                  <button className="button" type="button" onClick={selectTarget}>
                    Analyze for {selectedRole}
                  </button>
                ) : (
                  <p className="workspace-route__muted">
                    Select a listed role to continue to resume analysis.
                  </p>
                )}
              </section>
            </div>
          )}

          <div className="workspace-route__actions">
            <Link href="/company-match" className="button secondary-btn">Back to companies</Link>
          </div>
        </div>
      </main>
    </AuthGuard>
  )
}