import InfoPage from '../../components/InfoPage'

export default function AboutPage() {
  return (
    <InfoPage
      eyebrow="About"
      title="ResumeMind AI"
      description="ResumeMind AI is a resume-focused workspace for reviewing resume content and organizing career preparation."
    >
      <h2>What the workspace provides</h2>
      <p>
        The current application includes resume analysis, resume management,
        job-target selection, reports, and skill-related recommendations. Results
        and availability depend on the configured services and data saved in your
        workspace.
      </p>
    </InfoPage>
  )
}
