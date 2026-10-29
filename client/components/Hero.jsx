import Link from 'next/link'
import {
  HiSparkles,
  HiArrowRight,
  HiCheckCircle,
  HiBriefcase,
  HiDocumentText,
  HiCpuChip,
} from 'react-icons/hi2'

const stats = [
  { label: 'Company Match', value: '96%' },
  { label: 'Resume Score', value: '92%' },
  { label: 'Skills', value: '28' },
]

export default function Hero() {
  return (
    <section className="rm-home-hero">
      <div className="rm-home-hero__container">
        <div className="rm-home-hero__content">
          <span className="rm-home-hero__badge">
            <HiSparkles />
            AI Powered Resume Intelligence
          </span>

          <h1>
            Build a Resume
            <span>Recruiters Love.</span>
          </h1>

          <p className="rm-home-hero__description">
            ResumeMind AI analyzes your resume, improves ATS compatibility,
            identifies missing skills, and matches your profile with top
            companies using Artificial Intelligence.
          </p>

          <div className="rm-home-hero__actions">
            <Link href="/signup" className="rm-home-hero__primary">
              Analyze Resume
              <HiArrowRight />
            </Link>
            <Link href="/signup" className="rm-home-hero__secondary">
              Get started
            </Link>
          </div>

          <div className="rm-home-hero__trust">
            <div className="rm-home-hero__avatars" aria-hidden="true">
              <span>A</span>
              <span>K</span>
              <span>R</span>
              <span>+</span>
            </div>
            <p>
              Trusted by <strong>50,000+</strong> students and professionals.
            </p>
          </div>
        </div>

        <div className="rm-home-hero__visual">
          <article className="rm-home-hero__dashboard">
            <div className="rm-home-hero__dashboard-top">
              <div>
                <small>Resume Status</small>
                <h2>ResumeMind AI</h2>
              </div>
              <span className="rm-home-hero__status">
                <HiCheckCircle />
                Ready
              </span>
            </div>

            <div className="rm-home-hero__score">
              <div className="rm-home-hero__ring">
                <div>
                  <strong>92%</strong>
                  <span>ATS Score</span>
                </div>
              </div>
            </div>

            <div className="rm-home-hero__stats">
              {stats.map((item) => (
                <div key={item.label} className="rm-home-hero__stat">
                  <span>{item.label}</span>
                  <strong>{item.value}</strong>
                </div>
              ))}
            </div>

            <div className="rm-home-hero__skills">
              <h3>Missing Skills</h3>
              <div>
                <span><HiCpuChip /> Docker</span>
                <span><HiDocumentText /> Kubernetes</span>
                <span><HiBriefcase /> System Design</span>
              </div>
            </div>

            <div className="rm-home-hero__completion">
              <div>
                <span>Resume Completion</span>
                <strong>94%</strong>
              </div>
              <div className="rm-home-hero__progress">
                <i />
              </div>
            </div>
          </article>
        </div>
      </div>

      <style jsx>{`
        .rm-home-hero {
          position: relative !important;
          z-index: 1;
          width: 100% !important;
          min-height: auto !important;
          margin: 0 !important;
          padding: 150px 24px 72px !important;
          box-sizing: border-box !important;
          overflow: visible !important;
          background: transparent !important;
        }

        .rm-home-hero__container {
          width: min(1300px, 100%) !important;
          margin: 0 auto !important;
          display: grid !important;
          grid-template-columns: minmax(0, 1.04fr) minmax(430px, 0.96fr) !important;
          align-items: center !important;
          gap: clamp(42px, 5vw, 76px) !important;
        }

        .rm-home-hero__content,
        .rm-home-hero__visual {
          min-width: 0 !important;
          width: 100% !important;
          box-sizing: border-box !important;
        }

        .rm-home-hero__content {
          display: flex !important;
          flex-direction: column !important;
          align-items: flex-start !important;
        }

        .rm-home-hero__badge {
          display: inline-flex !important;
          align-items: center !important;
          gap: 8px !important;
          width: fit-content !important;
          margin: 0 0 22px !important;
          padding: 8px 13px !important;
          border: 1px solid rgba(139, 92, 246, .22) !important;
          border-radius: 999px !important;
          background: rgba(59, 130, 246, .08) !important;
          color: #cbd5e1 !important;
          font-size: 12px !important;
          font-weight: 700 !important;
          line-height: 1 !important;
          letter-spacing: .02em !important;
        }

        .rm-home-hero__badge :global(svg) {
          width: 15px !important;
          height: 15px !important;
          color: #8b5cf6 !important;
        }

        .rm-home-hero h1 {
          width: 100% !important;
          max-width: 700px !important;
          margin: 0 !important;
          padding: 0 !important;
          color: #fff !important;
          font-size: clamp(54px, 5.4vw, 82px) !important;
          font-weight: 800 !important;
          line-height: .98 !important;
          letter-spacing: -.055em !important;
          text-align: left !important;
        }

        .rm-home-hero h1 span {
          display: block !important;
          margin: 5px 0 0 !important;
          color: #5b6cff !important;
          background: linear-gradient(90deg, #3b82f6 0%, #7c3aed 100%) !important;
          -webkit-background-clip: text !important;
          background-clip: text !important;
          -webkit-text-fill-color: transparent !important;
        }

        .rm-home-hero__description {
          width: 100% !important;
          max-width: 650px !important;
          margin: 28px 0 0 !important;
          color: #aebbd0 !important;
          font-size: 17px !important;
          font-weight: 400 !important;
          line-height: 1.75 !important;
          text-align: left !important;
        }

        .rm-home-hero__actions {
          display: flex !important;
          align-items: center !important;
          gap: 14px !important;
          margin-top: 30px !important;
          flex-wrap: wrap !important;
        }

        .rm-home-hero__actions a {
          box-sizing: border-box !important;
          min-height: 58px !important;
          padding: 0 28px !important;
          border-radius: 16px !important;
          display: inline-flex !important;
          align-items: center !important;
          justify-content: center !important;
          gap: 10px !important;
          text-decoration: none !important;
          font-size: 15px !important;
          font-weight: 700 !important;
          transition: transform .2s ease, border-color .2s ease !important;
        }

        .rm-home-hero__primary {
          color: #fff !important;
          background: linear-gradient(135deg, #7c3aed, #2563eb) !important;
          border: 1px solid rgba(139, 92, 246, .35) !important;
          box-shadow: 0 14px 34px rgba(59, 130, 246, .18) !important;
        }

        .rm-home-hero__secondary {
          color: #e2e8f0 !important;
          background: rgba(18, 26, 53, .72) !important;
          border: 1px solid rgba(148, 163, 184, .16) !important;
        }

        .rm-home-hero__actions a:hover {
          transform: translateY(-2px) !important;
        }

        .rm-home-hero__trust {
          display: flex !important;
          align-items: center !important;
          gap: 16px !important;
          margin-top: 42px !important;
        }

        .rm-home-hero__trust p {
          margin: 0 !important;
          color: #94a3b8 !important;
          font-size: 14px !important;
          line-height: 1.5 !important;
        }

        .rm-home-hero__trust strong {
          color: #f8fafc !important;
        }

        .rm-home-hero__avatars {
          display: flex !important;
          padding-left: 0 !important;
        }

        .rm-home-hero__avatars span {
          width: 40px !important;
          height: 40px !important;
          margin-left: -7px !important;
          display: grid !important;
          place-items: center !important;
          border: 2px solid #0b1023 !important;
          border-radius: 50% !important;
          background: linear-gradient(145deg, #6d5dfc, #2563eb) !important;
          color: #fff !important;
          font-size: 13px !important;
          font-weight: 800 !important;
        }

        .rm-home-hero__avatars span:first-child {
          margin-left: 0 !important;
        }

        .rm-home-hero__visual {
          display: flex !important;
          align-items: center !important;
          justify-content: center !important;
        }

        .rm-home-hero__dashboard {
          width: min(100%, 520px) !important;
          margin: 0 auto !important;
          padding: 34px !important;
          box-sizing: border-box !important;
          border: 1px solid rgba(148, 163, 184, .12) !important;
          border-radius: 30px !important;
          background: linear-gradient(145deg, rgba(30, 41, 59, .86), rgba(10, 16, 34, .96)) !important;
          box-shadow: 0 28px 70px rgba(0, 0, 0, .28) !important;
        }

        .rm-home-hero__dashboard-top {
          display: flex !important;
          align-items: flex-start !important;
          justify-content: space-between !important;
          gap: 18px !important;
        }

        .rm-home-hero__dashboard-top small {
          display: block !important;
          margin: 0 0 8px !important;
          color: #94a3b8 !important;
          font-size: 13px !important;
        }

        .rm-home-hero__dashboard-top h2 {
          margin: 0 !important;
          color: #fff !important;
          font-size: 22px !important;
          line-height: 1.2 !important;
          letter-spacing: -.02em !important;
        }

        .rm-home-hero__status {
          display: inline-flex !important;
          align-items: center !important;
          gap: 7px !important;
          padding: 9px 13px !important;
          border: 1px solid rgba(34, 197, 94, .18) !important;
          border-radius: 999px !important;
          background: rgba(34, 197, 94, .08) !important;
          color: #4ade80 !important;
          font-size: 12px !important;
          font-weight: 700 !important;
          white-space: nowrap !important;
        }

        .rm-home-hero__status :global(svg) {
          width: 14px !important;
          height: 14px !important;
        }

        .rm-home-hero__score {
          display: grid !important;
          place-items: center !important;
          margin: 30px 0 !important;
        }

        .rm-home-hero__ring {
          width: 190px !important;
          height: 190px !important;
          padding: 14px !important;
          box-sizing: border-box !important;
          display: grid !important;
          place-items: center !important;
          border-radius: 50% !important;
          background: conic-gradient(#7c3aed 0deg, #2563eb 230deg, #22c55e 331deg, rgba(148,163,184,.12) 331deg) !important;
        }

        .rm-home-hero__ring > div {
          width: 100% !important;
          height: 100% !important;
          display: grid !important;
          place-items: center !important;
          align-content: center !important;
          gap: 4px !important;
          border-radius: 50% !important;
          background: #101827 !important;
        }

        .rm-home-hero__ring strong {
          color: #fff !important;
          font-size: 42px !important;
          line-height: 1 !important;
        }

        .rm-home-hero__ring span {
          color: #94a3b8 !important;
          font-size: 13px !important;
          font-weight: 600 !important;
        }

        .rm-home-hero__stats {
          display: grid !important;
          grid-template-columns: repeat(3, minmax(0, 1fr)) !important;
          gap: 12px !important;
        }

        .rm-home-hero__stat {
          min-height: 92px !important;
          padding: 16px 12px !important;
          box-sizing: border-box !important;
          display: flex !important;
          flex-direction: column !important;
          align-items: center !important;
          justify-content: center !important;
          text-align: center !important;
          border: 1px solid rgba(148, 163, 184, .09) !important;
          border-radius: 16px !important;
          background: rgba(30, 41, 59, .55) !important;
        }

        .rm-home-hero__stat span {
          color: #94a3b8 !important;
          font-size: 12px !important;
          line-height: 1.3 !important;
        }

        .rm-home-hero__stat strong {
          margin-top: 7px !important;
          color: #fff !important;
          font-size: 23px !important;
          line-height: 1 !important;
        }

        .rm-home-hero__skills {
          margin-top: 24px !important;
        }

        .rm-home-hero__skills h3 {
          margin: 0 0 12px !important;
          color: #f8fafc !important;
          font-size: 14px !important;
        }

        .rm-home-hero__skills > div {
          display: flex !important;
          flex-wrap: wrap !important;
          gap: 8px !important;
        }

        .rm-home-hero__skills span {
          display: inline-flex !important;
          align-items: center !important;
          gap: 6px !important;
          padding: 8px 10px !important;
          border: 1px solid rgba(59, 130, 246, .14) !important;
          border-radius: 9px !important;
          background: rgba(59, 130, 246, .07) !important;
          color: #cbd5e1 !important;
          font-size: 11px !important;
        }

        .rm-home-hero__skills :global(svg) {
          width: 13px !important;
          height: 13px !important;
          color: #60a5fa !important;
        }

        .rm-home-hero__completion {
          margin-top: 23px !important;
        }

        .rm-home-hero__completion > div:first-child {
          display: flex !important;
          align-items: center !important;
          justify-content: space-between !important;
          gap: 12px !important;
          margin-bottom: 9px !important;
        }

        .rm-home-hero__completion span {
          color: #94a3b8 !important;
          font-size: 12px !important;
        }

        .rm-home-hero__completion strong {
          color: #e2e8f0 !important;
          font-size: 12px !important;
        }

        .rm-home-hero__progress {
          width: 100% !important;
          height: 7px !important;
          overflow: hidden !important;
          border-radius: 999px !important;
          background: rgba(148, 163, 184, .12) !important;
        }

        .rm-home-hero__progress i {
          display: block !important;
          width: 94% !important;
          height: 100% !important;
          border-radius: inherit !important;
          background: linear-gradient(90deg, #2563eb, #7c3aed) !important;
        }

        @media (max-width: 1080px) {
          .rm-home-hero__container {
            grid-template-columns: minmax(0, 1fr) minmax(380px, .9fr) !important;
            gap: 38px !important;
          }

          .rm-home-hero h1 {
            font-size: clamp(50px, 5.8vw, 70px) !important;
          }
        }

        @media (max-width: 900px) {
          .rm-home-hero {
            padding-top: 130px !important;
          }

          .rm-home-hero__container {
            grid-template-columns: 1fr !important;
            gap: 48px !important;
          }

          .rm-home-hero__visual {
            justify-content: flex-start !important;
          }

          .rm-home-hero__dashboard {
            width: min(100%, 560px) !important;
            margin: 0 !important;
          }
        }

        @media (max-width: 560px) {
          .rm-home-hero {
            padding: 118px 16px 58px !important;
          }

          .rm-home-hero h1 {
            font-size: clamp(44px, 13vw, 62px) !important;
          }

          .rm-home-hero__description {
            font-size: 15px !important;
          }

          .rm-home-hero__dashboard {
            padding: 22px !important;
            border-radius: 22px !important;
          }

          .rm-home-hero__ring {
            width: 155px !important;
            height: 155px !important;
          }

          .rm-home-hero__ring strong {
            font-size: 34px !important;
          }

          .rm-home-hero__stats {
            grid-template-columns: 1fr !important;
          }

          .rm-home-hero__stat {
            min-height: 70px !important;
          }
        }
      `}</style>
    </section>
  )
}
