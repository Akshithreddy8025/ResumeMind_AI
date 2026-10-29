import Link from 'next/link'

import Navbar from './Navbar'

export default function InfoPage({ eyebrow, title, description, children }) {
  return (
    <main className="page workspace-route">
      <div className="glow one" aria-hidden="true" />
      <div className="glow two" aria-hidden="true" />
      <div className="glow three" aria-hidden="true" />
      <div className="container">
        <Navbar />
        <header className="workspace-route__header">
          <p className="workspace-route__eyebrow">{eyebrow}</p>
          <h1>{title}</h1>
          <p>{description}</p>
        </header>
        <section className="workspace-route__card workspace-route__info-content">
          {children}
        </section>
        <div className="workspace-route__actions">
          <Link className="button secondary-btn" href="/">Home</Link>
        </div>
      </div>
    </main>
  )
}
