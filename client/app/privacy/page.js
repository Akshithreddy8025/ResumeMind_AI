import InfoPage from '../../components/InfoPage'

export default function PrivacyPage() {
  return (
    <InfoPage
      eyebrow="Privacy"
      title="Privacy information"
      description="Draft notice — this page is not a published privacy policy."
    >
      <p role="note">
        This draft must be reviewed and replaced with an accurate policy by the
        service owner before being presented as a legal notice. The project
        source alone does not establish the complete data-processing, retention,
        or user-rights practices of a deployed service.
      </p>
    </InfoPage>
  )
}
