import {
  HiChartBar,
  HiSparkles,
  HiBriefcase,
  HiCpuChip,
  HiDocumentText,
  HiCheckCircle,
} from "react-icons/hi2";

export default function Features() {
  return (
    <section className="features-section" id="features">
      <div className="section-header">
        <span className="section-badge">Platform Features</span>

        <h2>
          Everything You Need To Build
          <span> The Perfect Resume</span>
        </h2>

        <p>
          ResumeMind AI combines ATS optimization, AI-powered writing,
          company matching, resume analytics and career guidance into one
          intelligent platform.
        </p>
      </div>

      <div className="features-grid">
        {/* Row 1 — exactly two tiles */}
        <article className="feature-card feature-card-top">
          <div className="feature-icon">
            <HiChartBar />
          </div>

          <div className="feature-content">
            <h3>ATS Resume Analysis</h3>
            <p>
              Analyze formatting, readability, keywords, section hierarchy
              and recruiter compatibility with an enterprise-grade ATS engine.
            </p>

            <ul>
              <li><HiCheckCircle /> ATS Score</li>
              <li><HiCheckCircle /> Keyword Match</li>
              <li><HiCheckCircle /> Resume Formatting</li>
            </ul>
          </div>
        </article>

        <article className="feature-card feature-card-top">
          <div className="feature-icon">
            <HiSparkles />
          </div>

          <div className="feature-content">
            <h3>AI Resume Writer</h3>
            <p>
              Generate professional summaries, achievements and project
              descriptions using AI.
            </p>

            <ul>
              <li><HiCheckCircle /> Tailored Content</li>
              <li><HiCheckCircle /> Role-Specific Suggestions</li>
              <li><HiCheckCircle /> Professional Tone</li>
            </ul>
          </div>
        </article>

        {/* Row 2 — exactly three tiles */}
        <article className="feature-card feature-card-bottom">
          <div className="feature-icon">
            <HiBriefcase />
          </div>

          <div className="feature-content">
            <h3>Company Match</h3>
            <p>
              Compare your resume with job descriptions from Google,
              Microsoft, Amazon and more.
            </p>

            <ul>
              <li><HiCheckCircle /> Job Compatibility</li>
              <li><HiCheckCircle /> Missing Skills</li>
              <li><HiCheckCircle /> Company Insights</li>
            </ul>
          </div>
        </article>

        <article className="feature-card feature-card-bottom">
          <div className="feature-icon">
            <HiCpuChip />
          </div>

          <div className="feature-content">
            <h3>Skill Gap Analysis</h3>
            <p>
              Discover missing technologies, certifications and tools needed
              for your dream role.
            </p>

            <ul>
              <li><HiCheckCircle /> Missing Skills</li>
              <li><HiCheckCircle /> Learning Recommendations</li>
              <li><HiCheckCircle /> Career Growth Insights</li>
            </ul>
          </div>
        </article>

        <article className="feature-card feature-card-bottom">
          <div className="feature-icon">
            <HiDocumentText />
          </div>

          <div className="feature-content">
            <h3>Resume Builder</h3>
            <p>
              Create beautiful ATS-friendly resumes using professionally
              designed templates and AI-powered content suggestions.
            </p>

            <ul>
              <li><HiCheckCircle /> Professional Templates</li>
              <li><HiCheckCircle /> AI Suggestions</li>
              <li><HiCheckCircle /> Instant Download</li>
            </ul>
          </div>
        </article>
      </div>
    </section>
  );
}
