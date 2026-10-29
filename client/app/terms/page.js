import InfoPage from '../../components/InfoPage'

export default function TermsPage() {
  return (
    <InfoPage
      eyebrow="Terms"
      title="Terms of service"
      description="Draft notice — this page is not a published terms-of-service agreement."
    >
      <p role="note">
        This draft must be reviewed and replaced with terms approved by the
        service owner before being presented as a binding agreement. The project
        source does not establish the actual terms governing a deployed service.
      </p>
    </InfoPage>
  )
}
