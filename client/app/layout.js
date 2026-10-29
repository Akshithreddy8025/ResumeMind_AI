import './styles/globals.css'
import './styles/variables.css'
import './styles/glassmorphism.css'
import './styles/layout.css'
import './styles/buttons.css'
import './styles/cards.css'
import './styles/forms.css'
import './styles/animations.css'
import './styles/navbar.css'

/* Homepage */
import './styles/home.css'
import './styles/home/hero.css'
import './styles/home/companies.css'
import './styles/home/features.css'
import './styles/home/company-match.css'
import './styles/home/testimonials.css'
import './styles/home/pricing.css'
import './styles/home/cta.css'
import './styles/home/footer.css'

/* Application pages */
import './styles/templates.css'
import './styles/report.css'
import './styles/report-detail.css'
import './styles/resumes.css'
import './styles/resume-builder.css'
import './styles/skills.css'
import './styles/roadmap.css'
import './styles/workspace-routes.css'

import { Toaster } from 'react-hot-toast'

export const metadata = {
  title: 'ResumeMind AI',
  description: 'AI-powered resume analyzer platform',
}

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 3500,
            style: {
              background: '#0B1023',
              color: '#FFFFFF',
              border: '1px solid rgba(59, 130, 246, 0.25)',
              borderRadius: '12px',
              boxShadow: '0 20px 50px rgba(0, 0, 0, 0.35)',
            },
          }}
        />

        {children}
      </body>
    </html>
  )
}