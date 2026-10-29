import InfoPage from '../../components/InfoPage'

export default function ContactPage() {
  return (
    <InfoPage
      eyebrow="Contact"
      title="Contact information"
      description="No verified support email address or contact URL is currently configured in this project."
    >
      <h2>Support details are not available</h2>
      <p>
        We cannot provide a contact destination until the project owner configures
        and verifies one. This page does not collect or submit messages.
      </p>
    </InfoPage>
  )
}
