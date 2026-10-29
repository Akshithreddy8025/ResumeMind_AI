'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'

import Navbar from '../../components/Navbar'
import AuthGuard from '../../components/AuthGuard'
import { companyRoles } from '../../data/companyRoles'
import { companySlug } from '../../lib/workspaceRoutes'

export default function CompanyMatch() {
  const [searchTerm, setSearchTerm] = useState('')
  const [roleSearchTerm, setRoleSearchTerm] = useState('')
  const [selectedType, setSelectedType] = useState('All')

  const companyTypes = useMemo(() => {
    return ['All', ...Array.from(new Set(companyRoles.map((item) => item.type).filter(Boolean)))]
  }, [])

  const filteredCompanies = useMemo(() => {
    const companyQuery = searchTerm.toLowerCase().trim()
    const roleQuery = roleSearchTerm.toLowerCase().trim()

    return companyRoles.filter((item) => {
      const companyText = `${item.company} ${item.category} ${item.location}`.toLowerCase()
      const matchesCompany = !companyQuery || companyText.includes(companyQuery)
      const matchesRole = !roleQuery || item.roles.some((role) => role.toLowerCase().includes(roleQuery))
      const matchesType = selectedType === 'All' || item.type === selectedType

      return matchesCompany && matchesRole && matchesType
    })
  }, [searchTerm, roleSearchTerm, selectedType])

  return (
    <AuthGuard>
      <div className="page">
        <div className="glow one"></div>
        <div className="glow two"></div>
        <div className="glow three"></div>
        <div className="container">
          <Navbar />
          <section className="company-hero">
            <div>
              <span className="eyebrow">
                Company + Role Explorer
              </span>
              <h1>
                Search companies and explore available roles
              </h1>
              <p>
                Browse the company and role catalog available in this workspace.
              </p>
              <div className="hero-actions">
                <Link
                  href="/dashboard#analyzer"
                  className="button"
                >
                  Analyze Resume
                </Link>
                <Link
                  href="/templates"
                  className="button secondary-btn"
                >
                  Browse Templates
                </Link>
              </div>
            </div>
          </section>

          <section className="workspace-route" aria-label="Company directory">
            <div className="workspace-route__toolbar">
              <label>
                Search companies
                <input
                  type="search"
                  value={searchTerm}
                  onChange={(event) => setSearchTerm(event.target.value)}
                  placeholder="Company, category, or location"
                />
              </label>
              <label>
                Search roles
                <input
                  type="search"
                  value={roleSearchTerm}
                  onChange={(event) => setRoleSearchTerm(event.target.value)}
                  placeholder="Role title"
                />
              </label>
              <label>
                Company type
                <select
                  value={selectedType}
                  onChange={(event) => setSelectedType(event.target.value)}
                >
                  {companyTypes.map((type) => (
                    <option key={type} value={type}>{type}</option>
                  ))}
                </select>
              </label>
            </div>

            {filteredCompanies.length ? (
              <div className="workspace-route__grid">
                {filteredCompanies.map((company) => {
                  const slug = companySlug(company.company)
                  const roles = company.roles.filter((role) =>
                    role.toLowerCase().includes(roleSearchTerm.toLowerCase().trim())
                  )

                  return (
                    <article className="workspace-route__card" key={company.company}>
                      <p className="workspace-route__eyebrow">{company.type}</p>
                      <h2>{company.company}</h2>
                      <p>{company.category}</p>
                      <p className="workspace-route__muted">{company.location}</p>
                      <div className="workspace-route__tags">
                        {roles.slice(0, 4).map((role) => (
                          <span key={role}>{role}</span>
                        ))}
                        {roles.length > 4 ? <span>+{roles.length - 4} more</span> : null}
                      </div>
                      <Link className="button secondary-btn" href={`/company-match/${slug}`}>
                        View company and roles
                      </Link>
                    </article>
                  )
                })}
              </div>
            ) : (
              <div className="workspace-route__empty">
                <h2>No matching companies</h2>
                <p>Try a different company, role, or company type.</p>
              </div>
            )}
          </section>
        </div>
      </div>
    </AuthGuard>
  )
}